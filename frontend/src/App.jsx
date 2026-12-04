import React, { useState, useEffect, useRef, useCallback, Component } from "react";
import { Loader2, AlertTriangle, X } from "lucide-react";
import Sidebar from "./components/Sidebar";
import ContextBar from "./components/ContextBar";
import EmptyState from "./components/EmptyState";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import AuthPage from "./components/AuthPage";
import LandingPage from "./components/LandingPage";
import { AuthProvider, useAuth } from "./context/AuthContext";
import {
  uploadFile,
  listFiles,
  sendMessage,
  indexPdf,
  getIndexedDocuments,
  checkHealth,
} from "./api";

class ChatErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-500">
          <p className="font-semibold">Failed to render message:</p>
          <pre className="mt-1 overflow-x-auto font-mono">
            {this.state.error?.message || String(this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function Workspace({ theme, toggleTheme }) {
  const { user, signOut } = useAuth();
  const [files, setFiles] = useState([]);
  const [indexedDocs, setIndexedDocs] = useState([]);
  const [selectedCsv, setSelectedCsv] = useState(null);
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [indexingFile, setIndexingFile] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [bannerError, setBannerError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const refreshWorkspace = useCallback(async () => {
    try {
      await checkHealth();
      setBackendOnline(true);

      const [filesRes, docsRes] = await Promise.all([
        listFiles(),
        getIndexedDocuments().catch(() => ({ documents: [] })),
      ]);

      const fetchedFiles = filesRes?.files || [];
      setFiles(fetchedFiles);

      // Normalize indexed documents list
      const rawDocs = docsRes?.documents || docsRes?.files || [];
      const docNames = rawDocs.map((d) =>
        typeof d === "string" ? d : d.filename || d.source || ""
      );
      setIndexedDocs(docNames.filter(Boolean));

      // Auto-select first available CSV/XLSX and PDF if nothing is selected
      setSelectedCsv((prev) => {
        if (prev && fetchedFiles.some((f) => f.filename === prev)) return prev;
        const firstTab = fetchedFiles.find(
          (f) => f.type === "csv" || f.type === "xlsx"
        );
        return firstTab ? firstTab.filename : null;
      });

      setSelectedPdf((prev) => {
        if (prev && fetchedFiles.some((f) => f.filename === prev)) return prev;
        const firstPdf = fetchedFiles.find((f) => f.type === "pdf");
        return firstPdf ? firstPdf.filename : null;
      });
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    refreshWorkspace();
    const interval = setInterval(async () => {
      try {
        await checkHealth();
        setBackendOnline(true);
      } catch {
        setBackendOnline(false);
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [refreshWorkspace]);

  const handleUpload = async (acceptedFiles) => {
    setIsUploading(true);
    setBannerError(null);
    try {
      for (const file of acceptedFiles) {
        const res = await uploadFile(file);
        const uploadedName = res?.filename || file.name;
        const ext = uploadedName.split(".").pop().toLowerCase();

        if (ext === "pdf") {
          setSelectedPdf(uploadedName);
          setIndexingFile(uploadedName);
          try {
            await indexPdf(uploadedName);
          } catch (err) {
            setBannerError(
              `Uploaded ${uploadedName}, but RAG indexing failed: ${
                err.response?.data?.detail || err.message
              }`
            );
          } finally {
            setIndexingFile(null);
          }
        } else if (ext === "csv" || ext === "xlsx") {
          setSelectedCsv(uploadedName);
        }
      }
      await refreshWorkspace();
    } catch (err) {
      setBannerError(
        err.response?.data?.detail || err.message || "File upload failed."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleIndexPdf = async (filename) => {
    setIndexingFile(filename);
    setBannerError(null);
    try {
      await indexPdf(filename);
      await refreshWorkspace();
    } catch (err) {
      setBannerError(
        `Failed to index ${filename}: ${
          err.response?.data?.detail || err.message
        }`
      );
    } finally {
      setIndexingFile(null);
    }
  };

  const handleSend = async (question) => {
    const userMsg = {
      id: Date.now().toString(),
      role: "user",
      content: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setBannerError(null);

    try {
      const res = await sendMessage(question, selectedCsv, selectedPdf);
      const rawAnswer = res?.answer;
      const formattedAnswer =
        typeof rawAnswer === "string"
          ? rawAnswer
          : rawAnswer != null
          ? JSON.stringify(rawAnswer, null, 2)
          : "No response received from the server.";

      const assistantMsg = {
        id: `${Date.now()}-ai`,
        role: "assistant",
        content: formattedAnswer,
        model_used: res?.model_used,
        tokens_used: res?.tokens_used,
        pdf_evidence: res?.pdf_evidence || res?.sources || res?.rag_sources,
        data_evidence:
          res?.data_evidence ||
          res?.pandas_result ||
          res?.calculations ||
          res?.pandas_code,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMsg = {
        id: `${Date.now()}-err`,
        role: "assistant",
        isError: true,
        content:
          err.response?.data?.detail ||
          err.message ||
          "An error occurred while analyzing your question.",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setBannerError(null);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      <Sidebar
        files={files}
        indexedDocs={indexedDocs}
        selectedCsv={selectedCsv}
        selectedPdf={selectedPdf}
        onSelectCsv={setSelectedCsv}
        onSelectPdf={setSelectedPdf}
        onUpload={handleUpload}
        onIndexPdf={handleIndexPdf}
        isUploading={isUploading}
        indexingFile={indexingFile}
        backendOnline={backendOnline}
        onNewChat={handleNewChat}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        onSignOut={signOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <ContextBar
          selectedCsv={selectedCsv}
          selectedPdf={selectedPdf}
          onClearCsv={() => setSelectedCsv(null)}
          onClearPdf={() => setSelectedPdf(null)}
          onOpenSidebar={() => setSidebarOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {bannerError && (
          <div className="flex items-center justify-between border-b border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{bannerError}</span>
            </div>
            <button
              onClick={() => setBannerError(null)}
              className="rounded p-0.5 hover:bg-rose-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Chat Stream */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.length === 0 ? (
              <EmptyState
                onSelectPrompt={handleSend}
                hasFiles={files.length > 0}
              />
            ) : (
              messages.map((msg) => (
                <ChatErrorBoundary key={msg.id}>
                  <ChatMessage message={msg} />
                </ChatErrorBoundary>
              ))
            )}

            {isLoading && (
              <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                </div>
                <span className="animate-pulse">
                  Analyzing dataset & retrieving PDF evidence...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        <ChatInput onSend={handleSend} isLoading={isLoading} />
      </div>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading, signInDemo } = useAuth();
  const [authView, setAuthView] = useState(null); // null | "signin" | "signup"
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("metricmind-theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("metricmind-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg-app)] text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView) {
      return (
        <AuthPage
          theme={theme}
          onToggleTheme={toggleTheme}
          initialMode={authView}
          onBack={() => setAuthView(null)}
        />
      );
    }
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenAuth={(mode) => setAuthView(mode)}
        onDemoLogin={signInDemo}
      />
    );
  }

  return <Workspace theme={theme} toggleTheme={toggleTheme} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
