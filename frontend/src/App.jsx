import { useState, useRef, useEffect } from "react";
import { BarChart3, GitBranch, Moon, Sun, Zap } from "lucide-react";
import FileUpload from "./components/FileUpload";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import { sendMessage } from "./api";

const SUGGESTIONS = [
  "Which region had the highest revenue?",
  "What caused the revenue decline?",
  "Show me anomalies in the sales data",
  "What are the growth trends over time?",
];

export default function App() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState({ csv: null, pdf: null });
  const [darkMode, setDarkMode] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const hasFiles = uploadedFiles.length > 0;

  const handleSend = async (question) => {
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setLoading(true);

    try {
      const result = await sendMessage(
        question,
        selectedFiles.csv,
        selectedFiles.pdf,
      );
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          evidence: result.evidence,
          tokens: result.tokens_used?.total_tokens,
          model: result.model_used,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Something went wrong: ${err.response?.data?.detail || err.message}`,
        },
      ]);
    }
    setLoading(false);
  };

  return (
    <div
      className={`min-h-screen ${darkMode ? "bg-[#0d1117] text-[#e6edf3]" : "bg-[#ffffff] text-[#1f2328]"}`}
    >
      <header
        className={`sticky top-0 z-50 border-b ${darkMode ? "border-[#21262d] bg-[#0d1117]/95" : "border-[#d0d7de] bg-white/95"} backdrop-blur-sm`}
      >
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-[#2f81f7]/20">
              <BarChart3 size={18} className="text-[#2f81f7]" />
            </div>
            <span className="font-semibold text-base tracking-tight">
              MetricMind
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full border font-mono ${darkMode ? "border-[#30363d] text-[#7d8590]" : "border-[#d0d7de] text-[#656d76]"}`}
            >
              beta
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3fb950]/10 border border-[#3fb950]/20">
              <Zap size={12} className="text-[#3fb950]" />
              <span className="text-xs text-[#3fb950] font-medium">
                Groq powered
              </span>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg transition-colors ${darkMode ? "hover:bg-[#21262d] text-[#7d8590]" : "hover:bg-[#f6f8fa] text-[#656d76]"}`}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <a
              href="https://github.com"
              className={`p-2 rounded-lg transition-colors ${darkMode ? "hover:bg-[#21262d] text-[#7d8590]" : "hover:bg-[#f6f8fa] text-[#656d76]"}`}
            >
              <GitBranch size={16} />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 h-[calc(100vh-56px)] flex gap-6">
        <aside className="w-72 shrink-0 flex flex-col gap-4">
          <div>
            <h2 className="text-xs font-semibold text-[#7d8590] uppercase tracking-wider mb-3">
              Data Sources
            </h2>
            <FileUpload
              uploadedFiles={uploadedFiles}
              setUploadedFiles={setUploadedFiles}
              selectedFiles={selectedFiles}
              setSelectedFiles={setSelectedFiles}
            />
          </div>

          {!hasFiles && (
            <div
              className={`p-4 rounded-xl border ${darkMode ? "border-[#30363d] bg-[#161b22]" : "border-[#d0d7de] bg-[#f6f8fa]"}`}
            >
              <p className="text-xs font-medium text-[#7d8590] uppercase tracking-wider mb-3">
                How it works
              </p>
              <div className="flex flex-col gap-3">
                {[
                  {
                    step: "01",
                    text: "Upload a CSV or Excel file with your business data",
                  },
                  {
                    step: "02",
                    text: "Upload a PDF report for contextual evidence",
                  },
                  { step: "03", text: "Ask questions in plain English" },
                  {
                    step: "04",
                    text: "Get answers backed by calculations and citations",
                  },
                ].map(({ step, text }) => (
                  <div key={step} className="flex items-start gap-3">
                    <span className="text-xs font-mono text-[#2f81f7] shrink-0 mt-0.5">
                      {step}
                    </span>
                    <span className="text-xs text-[#7d8590] leading-relaxed">
                      {text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto flex flex-col">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-8">
                <div className="text-center">
                  <div className="inline-flex p-4 rounded-2xl bg-[#2f81f7]/10 mb-4">
                    <BarChart3 size={32} className="text-[#2f81f7]" />
                  </div>
                  <h1 className="text-2xl font-semibold mb-2">
                    What do you want to analyse?
                  </h1>
                  <p className="text-sm text-[#7d8590] max-w-md">
                    Upload your business data and reports, then ask questions in
                    plain English. MetricMind combines numerical analysis with
                    document retrieval to give evidence-based answers.
                  </p>
                </div>

                {hasFiles && (
                  <div className="grid grid-cols-2 gap-2 w-full max-w-lg">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSend(s)}
                        className={`p-3 rounded-xl text-left text-sm border transition-colors ${
                          darkMode
                            ? "border-[#30363d] bg-[#161b22] hover:border-[#484f58] text-[#7d8590] hover:text-[#e6edf3]"
                            : "border-[#d0d7de] bg-[#f6f8fa] hover:border-[#0969da] text-[#656d76] hover:text-[#1f2328]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-6 py-4">
                {messages.map((msg, i) => (
                  <ChatMessage key={i} message={msg} />
                ))}
                {loading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#3fb950]/20 flex items-center justify-center">
                      <div className="w-4 h-4 rounded-full border-2 border-[#3fb950] border-t-transparent animate-spin" />
                    </div>
                    <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-[#161b22] border border-[#30363d]">
                      <div className="flex gap-1 items-center h-5">
                        <div
                          className="w-1.5 h-1.5 rounded-full bg-[#7d8590] animate-bounce"
                          style={{ animationDelay: "0ms" }}
                        />
                        <div
                          className="w-1.5 h-1.5 rounded-full bg-[#7d8590] animate-bounce"
                          style={{ animationDelay: "150ms" }}
                        />
                        <div
                          className="w-1.5 h-1.5 rounded-full bg-[#7d8590] animate-bounce"
                          style={{ animationDelay: "300ms" }}
                        />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <div className="pt-4">
            <ChatInput
              onSend={handleSend}
              loading={loading}
              disabled={!hasFiles}
            />
            <p className="text-xs text-[#484f58] text-center mt-2">
              MetricMind can make mistakes. Verify important figures
              independently.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
