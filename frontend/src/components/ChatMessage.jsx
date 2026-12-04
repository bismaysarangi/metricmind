import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  User,
  BarChart2,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Terminal,
  FileText,
  AlertCircle,
} from "lucide-react";

export default function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);

  const isUser = message.role === "user";
  const isError = message.isError;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const pdfSources =
    message.pdf_evidence || message.sources || message.rag_sources || [];
  const dataEvidence =
    message.data_evidence ||
    message.pandas_result ||
    message.calculations ||
    message.pandas_code ||
    null;

  const hasEvidence =
    (Array.isArray(pdfSources) && pdfSources.length > 0) ||
    Boolean(dataEvidence);

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-2xl items-start gap-3">
          <div className="rounded-2xl rounded-tr-sm border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)] shadow-2xs">
            {message.content}
          </div>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
            <User className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
          isError
            ? "border-rose-500/30 bg-rose-500/10 text-rose-500"
            : "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
        }`}
      >
        {isError ? (
          <AlertCircle className="h-3.5 w-3.5" />
        ) : (
          <BarChart2 className="h-3.5 w-3.5" />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div
          className={`rounded-2xl rounded-tl-sm border px-5 py-4 shadow-2xs transition-colors duration-200 ${
            isError
              ? "border-rose-500/30 bg-rose-500/5 text-rose-600 dark:text-rose-300"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          }`}
        >
          <div className="markdown-body">
            <ReactMarkdown>
              {typeof message.content === "string"
                ? message.content
                : String(message.content ?? "")}
            </ReactMarkdown>
          </div>

          {/* Evidence & Provenance Toggle */}
          {hasEvidence && (
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
              <button
                onClick={() => setShowEvidence(!showEvidence)}
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {showEvidence ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                <span>Evidence & Provenance</span>
                {Array.isArray(pdfSources) && pdfSources.length > 0 && (
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    {pdfSources.length} PDF{" "}
                    {pdfSources.length === 1 ? "chunk" : "chunks"}
                  </span>
                )}
              </button>

              {showEvidence && (
                <div className="mt-3 space-y-3">
                  {dataEvidence && (
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <Terminal className="h-3.5 w-3.5" />
                        <span>Pandas Data Analysis</span>
                      </div>
                      <pre className="overflow-x-auto font-mono text-xs text-[var(--text-primary)]">
                        {typeof dataEvidence === "string"
                          ? dataEvidence
                          : JSON.stringify(dataEvidence, null, 2)}
                      </pre>
                    </div>
                  )}

                  {Array.isArray(pdfSources) && pdfSources.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        <FileText className="h-3.5 w-3.5" />
                        <span>Retrieved PDF Evidence</span>
                      </div>
                      {pdfSources.map((src, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]"
                        >
                          {typeof src === "string" ? (
                            <p className="leading-relaxed">{src}</p>
                          ) : (
                            <>
                              <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                                <span>
                                  {src.source || src.filename || "Document"}
                                  {src.page !== undefined
                                    ? ` · Page ${src.page}`
                                    : ""}
                                </span>
                                {src.score !== undefined && (
                                  <span>
                                    Score: {Number(src.score).toFixed(2)}
                                  </span>
                                )}
                              </div>
                              <p className="leading-relaxed text-[var(--text-primary)]">
                                {src.content || src.text || JSON.stringify(src)}
                              </p>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer Metadata */}
          {!isError && (
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3 font-mono">
                {message.model_used && <span>{String(message.model_used)}</span>}
                {message.tokens_used != null && (
                  <span>
                    {typeof message.tokens_used === "object"
                      ? message.tokens_used.total_tokens ??
                        JSON.stringify(message.tokens_used)
                      : message.tokens_used}{" "}
                    tokens
                  </span>
                )}
              </div>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                title="Copy response"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    <span className="text-emerald-500">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
