import ReactMarkdown from "react-markdown";
import {
  User,
  Bot,
  ChevronDown,
  ChevronUp,
  Database,
  BarChart2,
} from "lucide-react";
import { useState } from "react";

const EvidencePanel = ({ evidence }) => {
  const [open, setOpen] = useState(false);
  const hasChunks = evidence?.retrieved_chunks?.length > 0;
  const hasMetrics = evidence?.calculated_metrics;

  if (!hasChunks && !hasMetrics) return null;

  return (
    <div className="mt-3 border border-[#30363d] rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-[#161b22] text-xs text-[#7d8590] hover:text-[#e6edf3] transition-colors"
      >
        <div className="flex items-center gap-3">
          {hasMetrics && (
            <span className="flex items-center gap-1 text-green-400">
              <BarChart2 size={12} />
              Calculations used
            </span>
          )}
          {hasChunks && (
            <span className="flex items-center gap-1 text-blue-400">
              <Database size={12} />
              {evidence.retrieved_chunks.length} source
              {evidence.retrieved_chunks.length > 1 ? "s" : ""} retrieved
            </span>
          )}
        </div>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="p-4 bg-[#0d1117] flex flex-col gap-4">
          {hasChunks && (
            <div>
              <p className="text-xs font-medium text-[#7d8590] uppercase tracking-wider mb-2">
                Retrieved Evidence
              </p>
              {evidence.retrieved_chunks.map((chunk, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-[#161b22] border border-[#30363d] mb-2"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-blue-400 font-mono">
                      {chunk.metadata?.source}
                    </span>
                    <span className="text-xs text-[#7d8590]">
                      Score: {chunk.similarity_score}
                    </span>
                  </div>
                  <p className="text-xs text-[#7d8590] leading-relaxed line-clamp-3">
                    {chunk.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div
        className={`
        shrink-0 w-8 h-8 rounded-full flex items-center justify-center
        ${isUser ? "bg-[#2f81f7]/20 text-[#2f81f7]" : "bg-[#3fb950]/20 text-[#3fb950]"}
      `}
      >
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>

      <div
        className={`flex flex-col max-w-[85%] ${isUser ? "items-end" : "items-start"}`}
      >
        <div
          className={`
          px-4 py-3 rounded-2xl text-sm leading-relaxed
          ${
            isUser
              ? "bg-[#2f81f7] text-white rounded-tr-sm"
              : "bg-[#161b22] border border-[#30363d] text-[#e6edf3] rounded-tl-sm"
          }
        `}
        >
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown
              components={{
                p: ({ children }) => (
                  <p className="mb-2 last:mb-0">{children}</p>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-white">
                    {children}
                  </strong>
                ),
                table: ({ children }) => (
                  <div className="overflow-x-auto my-2">
                    <table className="text-xs border-collapse w-full">
                      {children}
                    </table>
                  </div>
                ),
                th: ({ children }) => (
                  <th className="border border-[#30363d] px-3 py-1.5 text-left font-medium text-[#7d8590]">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border border-[#30363d] px-3 py-1.5">
                    {children}
                  </td>
                ),
                li: ({ children }) => (
                  <li className="ml-4 mb-1 list-disc">{children}</li>
                ),
                code: ({ children }) => (
                  <code className="bg-[#0d1117] px-1.5 py-0.5 rounded text-xs font-mono text-[#79c0ff]">
                    {children}
                  </code>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {message.tokens && (
          <p className="text-xs text-[#484f58] mt-1 px-1">
            {message.tokens} tokens · {message.model}
          </p>
        )}

        {message.evidence && <EvidencePanel evidence={message.evidence} />}
      </div>
    </div>
  );
}
