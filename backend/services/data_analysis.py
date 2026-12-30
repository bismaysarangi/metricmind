import ast
import operator
import re
from pathlib import Path
from typing import Optional

import numpy as np
import openpyxl
import pandas as pd

_CELL_REF_RE = re.compile(r"\$?([A-Za-z]{1,3})\$?(\d+)")
_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
}
_UNARY_OPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}


def _normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df.columns = df.columns.astype(str).str.strip().str.lower().str.replace(" ", "_")
    return df


def _eval_ast_node(node: ast.AST) -> float:
    if isinstance(node, ast.Expression):
        return _eval_ast_node(node.body)
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return float(node.value)
    if isinstance(node, ast.UnaryOp) and type(node.op) in _UNARY_OPS:
        return _UNARY_OPS[type(node.op)](_eval_ast_node(node.operand))
    if isinstance(node, ast.BinOp) and type(node.op) in _BIN_OPS:
        left = _eval_ast_node(node.left)
        right = _eval_ast_node(node.right)
        if isinstance(node.op, ast.Div) and right == 0:
            raise ZeroDivisionError("Division by zero in Excel formula")
        return _BIN_OPS[type(node.op)](left, right)
    raise ValueError("Unsupported formula expression")


def _evaluate_cell_formula(
    coord: str,
    ws_values,
    ws_formulas,
    cache: dict[str, Optional[float]],
    visiting: set[str],
) -> Optional[float]:
    """Safely evaluate basic arithmetic cell-reference formulas when cached values are missing."""
    coord = coord.upper().replace("$", "")
    if coord in cache:
        return cache[coord]
    if coord in visiting:
        return None

    cached_val = ws_values[coord].value
    if cached_val is not None:
        if isinstance(cached_val, (int, float)) and not isinstance(cached_val, bool):
            cache[coord] = float(cached_val)
            return cache[coord]
        return None

    raw = ws_formulas[coord].value
    if not isinstance(raw, str) or not raw.startswith("="):
        return None

    expr = raw[1:].strip()
    visiting.add(coord)
    try:
        def _replace_ref(match: re.Match) -> str:
            ref = f"{match.group(1).upper()}{match.group(2)}"
            val = _evaluate_cell_formula(ref, ws_values, ws_formulas, cache, visiting)
            if val is None:
                raise ValueError(f"Missing referenced value at {ref}")
            return repr(val)

        resolved_expr = _CELL_REF_RE.sub(_replace_ref, expr)
        tree = ast.parse(resolved_expr, mode="eval")
        result = _eval_ast_node(tree)
        cache[coord] = result
        return result
    except Exception:
        cache[coord] = None
        return None
    finally:
        visiting.discard(coord)


def _hydrate_excel_formulas(file_path: str, sheet_name: str, df: pd.DataFrame) -> pd.DataFrame:
    """Fill NaN cells in a DataFrame when an .xlsx sheet has uncached arithmetic formulas."""
    if df.empty or not df.isna().any().any():
        return df

    wb_values = None
    wb_formulas = None
    try:
        wb_values = openpyxl.load_workbook(file_path, data_only=True)
        wb_formulas = openpyxl.load_workbook(file_path, data_only=False)
        if sheet_name not in wb_values.sheetnames or sheet_name not in wb_formulas.sheetnames:
            return df

        ws_values = wb_values[sheet_name]
        ws_formulas = wb_formulas[sheet_name]
        cache: dict[str, Optional[float]] = {}
        df = df.copy()

        for col_idx, col_name in enumerate(df.columns, start=1):
            if not df[col_name].isna().any():
                continue
            col_letter = openpyxl.utils.get_column_letter(col_idx)
            updated = False
            for row_pos in range(len(df)):
                if pd.notna(df.iat[row_pos, col_idx - 1]):
                    continue
                excel_row = row_pos + 2  # row 1 is header
                coord = f"{col_letter}{excel_row}"
                raw_formula = ws_formulas[coord].value
                if isinstance(raw_formula, str) and raw_formula.startswith("="):
                    val = _evaluate_cell_formula(coord, ws_values, ws_formulas, cache, set())
                    if val is not None:
                        df.iat[row_pos, col_idx - 1] = val
                        updated = True
            if updated:
                coerced = pd.to_numeric(df[col_name], errors="coerce")
                if coerced.notna().any():
                    df[col_name] = coerced
        return df
    except Exception:
        return df
    finally:
        if wb_values is not None:
            wb_values.close()
        if wb_formulas is not None:
            wb_formulas.close()


def _score_tabular_sheet(df: pd.DataFrame) -> float:
    """Score a sheet by row count, named-header ratio, and non-null density."""
    if df.empty or len(df.columns) == 0:
        return 0.0

    named_cols = sum(
        1
        for c in df.columns
        if str(c).strip() and not str(c).strip().lower().startswith("unnamed:")
    )
    named_ratio = named_cols / len(df.columns)
    fill_ratio = float(df.notna().sum().sum()) / float(max(df.size, 1))
    # Strongly prefer sheets with real column headers and dense tabular rows
    header_weight = named_ratio if named_cols > 0 else 0.05
    return float(len(df)) * header_weight * fill_ratio


def list_sheets(file_path: str) -> list[str]:
    """Return available sheet names for Excel files, or ['default'] for CSV."""
    path = Path(file_path)
    suffix = path.suffix.lower()
    if suffix == ".csv":
        return ["default"]
    if suffix in {".xlsx", ".xls"}:
        with pd.ExcelFile(file_path) as xls:
            return list(xls.sheet_names)
    raise ValueError(f"Unsupported file type: {path.suffix}")


def select_best_sheet(sheets: dict[str, pd.DataFrame]) -> str:
    """Select the sheet with the highest row count and cleanest tabular structure."""
    if not sheets:
        raise ValueError("No sheets available to select from.")
    return max(sheets.keys(), key=lambda name: _score_tabular_sheet(sheets[name]))


def load_file(file_path: str, sheet_name: Optional[str] = None) -> pd.DataFrame:
    """Load a CSV or Excel file, auto-selecting the cleanest tabular sheet when needed."""
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix == ".csv":
        df = pd.read_csv(file_path)
        return _normalize_columns(df)

    if suffix in {".xlsx", ".xls"}:
        with pd.ExcelFile(file_path) as xls:
            available = list(xls.sheet_names)
            if not available:
                raise ValueError(f"Workbook '{path.name}' contains no sheets.")

            if sheet_name is not None:
                if sheet_name not in available:
                    raise ValueError(
                        f"Sheet '{sheet_name}' not found. Available sheets: {available}"
                    )
                target_sheet = sheet_name
                df = pd.read_excel(xls, sheet_name=target_sheet)
            elif len(available) == 1:
                target_sheet = available[0]
                df = pd.read_excel(xls, sheet_name=target_sheet)
            else:
                raw_sheets = {name: pd.read_excel(xls, sheet_name=name) for name in available}
                target_sheet = select_best_sheet(raw_sheets)
                df = raw_sheets[target_sheet]

        if suffix == ".xlsx":
            df = _hydrate_excel_formulas(file_path, target_sheet, df)
        return _normalize_columns(df)

    raise ValueError(f"Unsupported file type: {path.suffix}")


def load_all_sheets(file_path: str) -> dict[str, pd.DataFrame]:
    """Load all sheets from an Excel workbook (or {'default': df} for CSV)."""
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix == ".csv":
        return {"default": load_file(file_path)}
    if suffix in {".xlsx", ".xls"}:
        with pd.ExcelFile(file_path) as xls:
            sheets = {name: pd.read_excel(xls, sheet_name=name) for name in xls.sheet_names}
        if suffix == ".xlsx":
            sheets = {
                name: _hydrate_excel_formulas(file_path, name, sheet_df)
                for name, sheet_df in sheets.items()
            }
        return {name: _normalize_columns(sheet_df) for name, sheet_df in sheets.items()}

    raise ValueError(f"Unsupported file type: {path.suffix}")


def get_numeric_columns(df: pd.DataFrame) -> list[str]:
    """Return column names that have numeric (non-boolean) dtypes."""
    numeric_df = df.select_dtypes(include="number")
    return [
        str(col)
        for col in numeric_df.columns
        if not pd.api.types.is_bool_dtype(numeric_df[col])
    ]


def _require_numeric_series(df: pd.DataFrame, column: str) -> pd.Series:
    """Coerce a column to numeric and raise a clear error if it has no numeric values."""
    if column not in df.columns:
        raise ValueError(f"Column '{column}' not found. Available: {list(df.columns)}")

    series = df[column]
    if pd.api.types.is_bool_dtype(series):
        raise ValueError(f"Column '{column}' is boolean and cannot be aggregated numerically.")

    numeric_series = (
        series
        if pd.api.types.is_numeric_dtype(series)
        else pd.to_numeric(series, errors="coerce")
    )
    if numeric_series.dropna().empty:
        raise ValueError(
            f"Column '{column}' contains no numeric values and cannot be aggregated."
        )
    return numeric_series


def get_dataframe_summary(df: pd.DataFrame) -> dict:
    summary = {
        "shape": {"rows": df.shape[0], "columns": df.shape[1]},
        "columns": [],
        "numeric_columns": get_numeric_columns(df),
        "missing_values": {str(k): int(v) for k, v in df.isnull().sum().to_dict().items()},
        "sample_data": df.head(5).fillna("").to_dict(orient="records"),
    }

    for col in df.columns:
        col_info = {
            "name": str(col),
            "dtype": str(df[col].dtype),
            "unique_values": int(df[col].nunique()),
            "null_count": int(df[col].isnull().sum()),
        }

        if pd.api.types.is_numeric_dtype(df[col]) and not pd.api.types.is_bool_dtype(df[col]):
            non_null = df[col].dropna()
            if not non_null.empty:
                col_info["stats"] = {
                    "min": float(non_null.min()),
                    "max": float(non_null.max()),
                    "mean": float(non_null.mean()),
                    "median": float(non_null.median()),
                    "std": float(non_null.std()) if len(non_null) > 1 else 0.0,
                    "sum": float(non_null.sum()),
                }

        summary["columns"].append(col_info)

    return summary


def calculate_revenue_metrics(
    df: pd.DataFrame,
    revenue_col: str,
    time_col: Optional[str] = None,
    group_col: Optional[str] = None,
) -> dict:
    numeric_rev = _require_numeric_series(df, revenue_col)
    work_df = df.copy()
    work_df[revenue_col] = numeric_rev

    non_null = numeric_rev.dropna()
    metrics = {
        "column_analyzed": revenue_col,
        "total_revenue": float(non_null.sum()),
        "average_revenue": float(non_null.mean()),
        "max_revenue": float(non_null.max()),
        "min_revenue": float(non_null.min()),
        "revenue_std": float(non_null.std()) if len(non_null) > 1 else 0.0,
    }

    if time_col and time_col in work_df.columns:
        time_series = work_df.groupby(time_col, dropna=True)[revenue_col].sum().reset_index()
        if not time_series.empty:
            time_series["growth_rate"] = time_series[revenue_col].pct_change() * 100
            metrics["time_series"] = time_series.fillna(0).to_dict(orient="records")

            best_period = time_series.loc[time_series[revenue_col].idxmax()]
            worst_period = time_series.loc[time_series[revenue_col].idxmin()]

            metrics["best_period"] = {
                "period": str(best_period[time_col]),
                "revenue": float(best_period[revenue_col]),
            }
            metrics["worst_period"] = {
                "period": str(worst_period[time_col]),
                "revenue": float(worst_period[revenue_col]),
            }

    if group_col and group_col in work_df.columns:
        group_breakdown = (
            work_df.groupby(group_col, dropna=True)[revenue_col]
            .agg(["sum", "mean", "count"])
            .reset_index()
        )
        group_breakdown.columns = [
            group_col,
            "total_revenue",
            "avg_revenue",
            "transaction_count",
        ]
        total_sum = group_breakdown["total_revenue"].sum()
        if total_sum != 0:
            group_breakdown["revenue_share_pct"] = (
                group_breakdown["total_revenue"] / total_sum * 100
            ).round(2)
        else:
            group_breakdown["revenue_share_pct"] = 0.0
        group_breakdown = group_breakdown.sort_values("total_revenue", ascending=False)
        metrics["group_breakdown"] = group_breakdown.fillna(0).to_dict(orient="records")

    return metrics


def detect_anomalies(df: pd.DataFrame, column: str, threshold: float = 2.0) -> dict:
    numeric_series = _require_numeric_series(df, column)
    series = numeric_series.dropna()
    mean = float(series.mean())
    std = float(series.std()) if len(series) > 1 else 0.0

    if std == 0.0 or np.isnan(std):
        return {
            "column_analyzed": column,
            "threshold_used": threshold,
            "mean": mean,
            "std": 0.0,
            "total_anomalies": 0,
            "anomaly_records": [],
        }

    z_scores = ((series - mean) / std).abs()
    anomaly_mask = z_scores > threshold

    anomalies = df.loc[series.index[anomaly_mask]].copy()
    anomalies["z_score"] = z_scores[anomaly_mask]
    anomalies["deviation_from_mean"] = series[anomaly_mask] - mean

    return {
        "column_analyzed": column,
        "threshold_used": threshold,
        "mean": mean,
        "std": std,
        "total_anomalies": int(anomaly_mask.sum()),
        "anomaly_records": anomalies.fillna("").to_dict(orient="records"),
    }


def calculate_growth_trends(df: pd.DataFrame, revenue_col: str, time_col: str) -> dict:
    if time_col not in df.columns:
        raise ValueError(f"Column '{time_col}' not found. Available: {list(df.columns)}")
    numeric_rev = _require_numeric_series(df, revenue_col)

    work_df = df.copy()
    work_df[revenue_col] = numeric_rev

    time_series = work_df.groupby(time_col, dropna=True)[revenue_col].sum().reset_index()
    if time_series.empty:
        raise ValueError("No valid time-series rows available for trend calculation.")

    time_series["growth_rate"] = time_series[revenue_col].pct_change() * 100
    time_series["cumulative_revenue"] = time_series[revenue_col].cumsum()
    time_series["rolling_avg_3"] = (
        time_series[revenue_col].rolling(window=3, min_periods=1).mean()
    )

    first_val = time_series[revenue_col].iloc[0]
    last_val = time_series[revenue_col].iloc[-1]
    overall_growth = (
        ((last_val - first_val) / first_val) * 100 if first_val != 0 else 0.0
    )
    avg_growth_rate = time_series["growth_rate"].dropna().mean()
    if pd.isna(avg_growth_rate):
        avg_growth_rate = 0.0

    positive_periods = int((time_series["growth_rate"] > 0).sum())
    negative_periods = int((time_series["growth_rate"] < 0).sum())

    return {
        "column_analyzed": revenue_col,
        "overall_growth_pct": float(overall_growth),
        "average_period_growth_pct": float(avg_growth_rate),
        "positive_growth_periods": positive_periods,
        "negative_growth_periods": negative_periods,
        "trend_data": time_series.fillna(0).to_dict(orient="records"),
    }
