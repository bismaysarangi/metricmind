import pandas as pd
import numpy as np
from pathlib import Path
from typing import Optional
import json

def load_file(file_path: str) -> pd.DataFrame:
    path = Path(file_path)
    
    if path.suffix.lower() == ".csv":
        df = pd.read_csv(file_path)
    elif path.suffix.lower() in [".xlsx", ".xls"]:
        df = pd.read_excel(file_path)
    else:
        raise ValueError(f"Unsupported file type: {path.suffix}")
    
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
    
    return df

def get_dataframe_summary(df: pd.DataFrame) -> dict:
    summary = {
        "shape": {"rows": df.shape[0], "columns": df.shape[1]},
        "columns": [],
        "missing_values": df.isnull().sum().to_dict(),
        "sample_data": df.head(3).to_dict(orient="records")
    }
    
    for col in df.columns:
        col_info = {
            "name": col,
            "dtype": str(df[col].dtype),
            "unique_values": int(df[col].nunique()),
            "null_count": int(df[col].isnull().sum())
        }
        
        if pd.api.types.is_numeric_dtype(df[col]):
            col_info["stats"] = {
                "min": float(df[col].min()),
                "max": float(df[col].max()),
                "mean": float(df[col].mean()),
                "median": float(df[col].median()),
                "std": float(df[col].std())
            }
        
        summary["columns"].append(col_info)
    
    return summary

def calculate_revenue_metrics(df: pd.DataFrame, revenue_col: str, time_col: Optional[str] = None, group_col: Optional[str] = None) -> dict:
    if revenue_col not in df.columns:
        raise ValueError(f"Column '{revenue_col}' not found. Available: {list(df.columns)}")
    
    metrics = {
        "total_revenue": float(df[revenue_col].sum()),
        "average_revenue": float(df[revenue_col].mean()),
        "max_revenue": float(df[revenue_col].max()),
        "min_revenue": float(df[revenue_col].min()),
        "revenue_std": float(df[revenue_col].std())
    }
    
    if time_col and time_col in df.columns:
        time_series = df.groupby(time_col)[revenue_col].sum().reset_index()
        time_series["growth_rate"] = time_series[revenue_col].pct_change() * 100
        metrics["time_series"] = time_series.fillna(0).to_dict(orient="records")
        
        best_period = time_series.loc[time_series[revenue_col].idxmax()]
        worst_period = time_series.loc[time_series[revenue_col].idxmin()]
        
        metrics["best_period"] = {
            "period": str(best_period[time_col]),
            "revenue": float(best_period[revenue_col])
        }
        metrics["worst_period"] = {
            "period": str(worst_period[time_col]),
            "revenue": float(worst_period[revenue_col])
        }
    
    if group_col and group_col in df.columns:
        group_breakdown = df.groupby(group_col)[revenue_col].agg(["sum", "mean", "count"]).reset_index()
        group_breakdown.columns = [group_col, "total_revenue", "avg_revenue", "transaction_count"]
        group_breakdown["revenue_share_pct"] = (group_breakdown["total_revenue"] / group_breakdown["total_revenue"].sum() * 100).round(2)
        group_breakdown = group_breakdown.sort_values("total_revenue", ascending=False)
        metrics["group_breakdown"] = group_breakdown.to_dict(orient="records")
    
    return metrics

def detect_anomalies(df: pd.DataFrame, column: str, threshold: float = 2.0) -> dict:
    if column not in df.columns:
        raise ValueError(f"Column '{column}' not found.")
    
    series = df[column].dropna()
    mean = series.mean()
    std = series.std()
    
    z_scores = ((series - mean) / std).abs()
    anomaly_mask = z_scores > threshold
    
    anomalies = df[anomaly_mask].copy()
    anomalies["z_score"] = z_scores[anomaly_mask]
    anomalies["deviation_from_mean"] = series[anomaly_mask] - mean
    
    return {
        "column_analyzed": column,
        "threshold_used": threshold,
        "mean": float(mean),
        "std": float(std),
        "total_anomalies": int(anomaly_mask.sum()),
        "anomaly_records": anomalies.to_dict(orient="records")
    }

def calculate_growth_trends(df: pd.DataFrame, revenue_col: str, time_col: str) -> dict:
    if revenue_col not in df.columns or time_col not in df.columns:
        raise ValueError("Specified columns not found in dataframe.")
    
    time_series = df.groupby(time_col)[revenue_col].sum().reset_index()
    time_series["growth_rate"] = time_series[revenue_col].pct_change() * 100
    time_series["cumulative_revenue"] = time_series[revenue_col].cumsum()
    time_series["rolling_avg_3"] = time_series[revenue_col].rolling(window=3, min_periods=1).mean()
    
    overall_growth = ((time_series[revenue_col].iloc[-1] - time_series[revenue_col].iloc[0]) / time_series[revenue_col].iloc[0]) * 100
    avg_growth_rate = time_series["growth_rate"].dropna().mean()
    
    positive_periods = int((time_series["growth_rate"] > 0).sum())
    negative_periods = int((time_series["growth_rate"] < 0).sum())
    
    return {
        "overall_growth_pct": float(overall_growth),
        "average_period_growth_pct": float(avg_growth_rate),
        "positive_growth_periods": positive_periods,
        "negative_growth_periods": negative_periods,
        "trend_data": time_series.fillna(0).to_dict(orient="records")
    }