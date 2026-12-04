import React, { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  FileSpreadsheet,
  FileText,
  UploadCloud,
  CheckCircle2,
  Loader2,
  Database,
  BarChart2,
  Plus,
  X,
  LogOut,
} from "lucide-react";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function Sidebar({
  files,
  indexedDocs,
  selectedCsv,
  selectedPdf,
  onSelectCsv,
  onSelectPdf,
  onUpload,
  onIndexPdf,
  isUploading,
  indexingFile,
  backendOnline,
  onNewChat,
  isOpen,
  onClose,
  user,
  onSignOut,
}) {
  const onDrop = useCallback(
    (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        onUpload(acceptedFiles);
      }
    },
    [onUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/pdf": [".pdf"],
    },
    multiple: true,
    disabled: isUploading,
  });

  const tabularFiles = files.filter(
    (f) => f.type === "csv" || f.type === "xlsx"
  );
  const pdfFiles = files.filter((f) => f.type === "pdf");

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-all duration-200 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/square logo.png"
              alt="MetricMind"
              className="h-7 w-7 rounded-lg object-contain"
            />
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                MetricMind
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                v0.1
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              title={
                backendOnline ? "API Connected" : "API Offline (localhost:8000)"
              }
              className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendOnline
                    ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]"
                    : "bg-rose-500"
                }`}
              />
              <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                {backendOnline ? "Live" : "Offline"}
              </span>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* New Analysis Button */}
        <div className="p-3">
          <button
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            New Analysis
          </button>
        </div>

        {/* Upload Dropzone */}
        <div className="px-3 pb-3">
          <div
            {...getRootProps()}
            className={`group cursor-pointer rounded-xl border border-dashed p-3.5 text-center transition-all duration-150 ${
              isDragActive
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)] hover:bg-[var(--bg-hover)]"
            } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
          >
            <input {...getInputProps()} />
            <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors group-hover:text-[var(--accent)]">
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              ) : (
                <UploadCloud className="h-4 w-4" />
              )}
            </div>
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {isUploading
                ? "Uploading..."
                : isDragActive
                ? "Drop files here"
                : "Upload Data or Report"}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              CSV, XLSX, or PDF up to 50MB
            </p>
          </div>
        </div>

        {/* File Lists */}
        <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {/* Tabular Data Section */}
          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Database className="h-3 w-3" />
                Datasets ({tabularFiles.length})
              </span>
            </div>

            {tabularFiles.length === 0 ? (
              <p className="px-2 py-2 text-xs text-[var(--text-muted)]">
                No CSV or Excel files uploaded.
              </p>
            ) : (
              <div className="space-y-1">
                {tabularFiles.map((file) => {
                  const isSelected = selectedCsv === file.filename;
                  return (
                    <button
                      key={file.filename}
                      onClick={() =>
                        onSelectCsv(isSelected ? null : file.filename)
                      }
                      className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-all duration-150 ${
                        isSelected
                          ? "bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-border)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileSpreadsheet
                          className={`h-4 w-4 shrink-0 ${
                            isSelected
                              ? "text-[var(--accent)]"
                              : "text-emerald-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">
                            {file.filename}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatBytes(file.size_bytes)} ·{" "}
                            {file.type.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* PDF Reports Section */}
          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <FileText className="h-3 w-3" />
                Reports ({pdfFiles.length})
              </span>
            </div>

            {pdfFiles.length === 0 ? (
              <p className="px-2 py-2 text-xs text-[var(--text-muted)]">
                No PDF reports uploaded.
              </p>
            ) : (
              <div className="space-y-1">
                {pdfFiles.map((file) => {
                  const isSelected = selectedPdf === file.filename;
                  const isIndexed = indexedDocs.includes(file.filename);
                  const isIndexing = indexingFile === file.filename;

                  return (
                    <div
                      key={file.filename}
                      className={`rounded-lg px-2.5 py-2 transition-all duration-150 ${
                        isSelected
                          ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent-border)]"
                          : "hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() =>
                            onSelectPdf(isSelected ? null : file.filename)
                          }
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <FileText
                            className={`h-4 w-4 shrink-0 ${
                              isSelected
                                ? "text-[var(--accent)]"
                                : "text-amber-500"
                            }`}
                          />
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-medium ${
                                isSelected
                                  ? "text-[var(--text-primary)]"
                                  : "text-[var(--text-secondary)]"
                              }`}
                            >
                              {file.filename}
                            </p>
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">
                              {formatBytes(file.size_bytes)} · PDF
                            </p>
                          </div>
                        </button>

                        {isIndexing ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--accent)]" />
                        ) : isIndexed ? (
                          <span
                            title="Indexed in Vector DB"
                            className="shrink-0 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400"
                          >
                            RAG
                          </span>
                        ) : (
                          <button
                            onClick={() => onIndexPdf(file.filename)}
                            className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                          >
                            Index
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* User Profile & Sign Out */}
        {user && (
          <div className="border-t border-[var(--border-subtle)] p-3">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-2 border border-[var(--border-subtle)]">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)] border border-[var(--accent-border)]">
                  {user.initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {user.name}
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-muted)]">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-rose-500"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
