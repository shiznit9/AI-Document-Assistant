import { useCallback, useEffect, useRef, useState } from "react";
import FloatingNavbar from "./components/FloatingNavbar";
import HeroCyclorama from "./components/HeroCyclorama";
import EditorialSections from "./components/EditorialSections";
import BookChatWorkspace from "./components/BookChatWorkspace";
import DocumentsVaultWorkspace from "./components/DocumentsVaultWorkspace";
import PipelineStatusWorkspace from "./components/PipelineStatusWorkspace";
import MobiusRibbonCanvas from "./components/MobiusRibbonCanvas";

const INITIAL_PREVIEW_DOCS = [
  {
    document_name: "attention-is-all-you-need.pdf",
    file_type: "pdf",
    chunk_count: 43,
    file_hash: "eab8145286bb0bfef2a2481f31f81ca2a6714a594ffd9b8d390e5008067a2154",
  },
  {
    document_name: "Engineering_Assignments.pdf",
    file_type: "pdf",
    chunk_count: 3,
    file_hash: "cf5f19a0fe3e05251d46848a26bd6260ad1b355031feb4bb66e8c20d20053c6d",
  },
];

function buildPreviewFallback(question) {
  const lower = question.toLowerCase();
  if (lower.includes("deliverable") || lower.includes("assignment")) {
    return {
      answer:
        "Based on Engineering_Assignments.pdf, the core deliverables include a modular RAG pipeline separated into dedicated managers, SHA-256 duplicate document detection, persistent ChromaDB vector storage, and reproducible verification steps.",
      sources: [
        {
          document_name: "Engineering_Assignments.pdf",
          file_type: "pdf",
          page: 0,
          content:
            "Deliverables include modular code organization, reproducible environment setup, and clear end-to-end verification.",
        },
      ],
    };
  }
  return {
    answer:
      "Scaled Dot-Product Attention computes the dot products of the query with all keys, divides each by √d_k to prevent large magnitudes from pushing softmax into regions with tiny gradients, and applies softmax to obtain weights on the values.",
    sources: [
      {
        document_name: "attention-is-all-you-need.pdf",
        file_type: "pdf",
        page: 3,
        content:
          "We compute the dot products of the query with all keys, divide each by sqrt(d_k), and apply a softmax function to obtain the weights on the values.",
      },
      {
        document_name: "attention-is-all-you-need.pdf",
        file_type: "pdf",
        page: 4,
        content:
          "For large values of d_k, the dot products grow large in magnitude, pushing the softmax function into regions where it has extremely small gradients.",
      },
    ],
  };
}

export default function App() {
  const [viewMode, setViewMode] = useState("landing"); // 'landing' | 'book' | 'documents' | 'status'
  const [activeTab, setActiveTab] = useState("home");

  // Book Chat state
  const [spreads, setSpreads] = useState([]);
  const [currentSpreadIdx, setCurrentSpreadIdx] = useState(0);
  const [isRetrieving, setIsRetrieving] = useState(false);

  // Documents Vault, Scope & Pipeline Status state
  const [documents, setDocuments] = useState(INITIAL_PREVIEW_DOCS);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [health, setHealth] = useState(null);
  const [isBackendLive, setIsBackendLive] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [vaultNotice, setVaultNotice] = useState(null);

  const askInputRef = useRef(null);
  const bookInputRef = useRef(null);
  const compactMouseRef = useRef({ x: 0, y: 0 });

  const syncWithBackend = useCallback(async () => {
    try {
      const [healthRes, docsRes] = await Promise.all([
        fetch("/api/health"),
        fetch("/api/documents"),
      ]);

      if (healthRes.ok && docsRes.ok) {
        const healthData = await healthRes.json();
        const docsData = await docsRes.json();
        setHealth(healthData);
        if (Array.isArray(docsData?.documents)) {
          setDocuments(docsData.documents);
          const validNames = new Set(
            docsData.documents.map((d) => d.document_name)
          );
          setSelectedDocuments((prev) =>
            prev.filter((name) => validNames.has(name))
          );
        }
        setIsBackendLive(true);
      } else {
        setIsBackendLive(false);
      }
    } catch {
      setIsBackendLive(false);
    }
  }, []);

  const handleRefreshTelemetry = async () => {
    setIsRefreshingStatus(true);
    await syncWithBackend();
    setIsRefreshingStatus(false);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetch("/api/health"), fetch("/api/documents")])
      .then(async ([healthRes, docsRes]) => {
        if (cancelled) return;
        if (healthRes.ok && docsRes.ok) {
          const healthData = await healthRes.json();
          const docsData = await docsRes.json();
          if (cancelled) return;
          setHealth(healthData);
          if (Array.isArray(docsData?.documents)) {
            setDocuments(docsData.documents);
          }
          setIsBackendLive(true);
        } else {
          setIsBackendLive(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsBackendLive(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFocusAsk = () => {
    setViewMode("landing");
    setActiveTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      askInputRef.current?.focus();
    }, 350);
  };

  const handleNavigate = (tab) => {
    if (tab === "home") {
      setViewMode("landing");
      setActiveTab("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (tab === "chat") {
      setViewMode("book");
      setActiveTab("chat");
      window.scrollTo({ top: 0, behavior: "instant" });
      setTimeout(() => bookInputRef.current?.focus(), 80);
      return;
    }

    if (tab === "documents") {
      setViewMode("documents");
      setActiveTab("documents");
      window.scrollTo({ top: 0, behavior: "instant" });
      syncWithBackend();
      return;
    }

    if (tab === "status") {
      setViewMode("status");
      setActiveTab("status");
      window.scrollTo({ top: 0, behavior: "instant" });
      syncWithBackend();
    }
  };

  const handleAskQuestion = async (question, scopeOverride = null) => {
    const scope =
      Array.isArray(scopeOverride) ? scopeOverride : [...selectedDocuments];
    const newId = `sp-${Date.now()}`;
    const nextIdx = spreads.length;

    setViewMode("book");
    setActiveTab("chat");
    setIsRetrieving(true);

    setSpreads((prev) => [
      ...prev,
      {
        id: newId,
        question,
        scope,
        answer: "",
        sources: [],
        status: "loading",
      },
    ]);
    setCurrentSpreadIdx(nextIdx);

    const startedAt = Date.now();

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          document_names: scope.length > 0 ? scope : null,
        }),
      });

      if (!res.ok) {
        let detail = `Backend returned HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson?.detail) detail = errJson.detail;
        } catch {
          // ignore JSON parse failure
        }

        if (res.status === 502 || res.status === 504) {
          throw new TypeError("Backend offline");
        }

        setSpreads((prev) =>
          prev.map((sp) =>
            sp.id === newId
              ? { ...sp, status: "error", errorText: detail }
              : sp
          )
        );
        return;
      }

      const data = await res.json();
      setIsBackendLive(true);
      setSpreads((prev) =>
        prev.map((sp) =>
          sp.id === newId
            ? {
                ...sp,
                status: "done",
                answer: data.answer || "",
                sources: Array.isArray(data.sources) ? data.sources : [],
                isPreviewFallback: false,
              }
            : sp
        )
      );
    } catch {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1300) {
        await new Promise((r) => setTimeout(r, 1300 - elapsed));
      }
      const fallback = buildPreviewFallback(question);
      setSpreads((prev) =>
        prev.map((sp) =>
          sp.id === newId
            ? {
                ...sp,
                status: "done",
                answer: fallback.answer,
                sources: fallback.sources,
                isPreviewFallback: true,
              }
            : sp
        )
      );
    } finally {
      setIsRetrieving(false);
    }
  };

  const handleUploadFiles = async (files) => {
    if (!files.length || isIndexing) return;
    setIsIndexing(true);
    setVaultNotice({
      title:
        files.length === 1
          ? `Indexing ${files[0].name}`
          : `Indexing ${files.length} files`,
      description:
        "Splitting chunks, checking SHA-256 hash, and computing BGE-Large embeddings...",
      tag: "INDEXING",
    });

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const startedAt = Date.now();

    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      if (res.status === 502 || res.status === 504) {
        throw new TypeError("Backend offline");
      }

      if (!res.ok) {
        let detail = `Upload failed (HTTP ${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson?.detail) detail = errJson.detail;
        } catch {
          // ignore
        }
        setVaultNotice({
          title: "Ingestion error",
          description: detail,
          tag: "ERROR",
        });
        return;
      }

      const data = await res.json();
      await syncWithBackend();

      const results = Array.isArray(data?.results) ? data.results : [];
      const first = results[0];
      if (results.length === 1 && first) {
        const tagMap = {
          ingested: "INDEXED",
          duplicate_skipped: "DUPLICATE",
          empty_skipped: "EMPTY",
          unsupported: "UNSUPPORTED",
          error: "ERROR",
        };
        setVaultNotice({
          title: first.document_name || files[0].name,
          description:
            first.message || `Processed ${first.document_name || files[0].name}.`,
          tag: tagMap[first.status] || "DONE",
        });
      } else {
        setVaultNotice({
          title: `Processed ${files.length} files`,
          description: "Vault index synchronized with ChromaDB.",
          tag: "INDEXED",
        });
      }
    } catch {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1350) {
        await new Promise((r) => setTimeout(r, 1350 - elapsed));
      }

      const existingNames = new Set(documents.map((d) => d.document_name));
      const addedDocs = [];
      let skippedCount = 0;

      for (const file of files) {
        if (existingNames.has(file.name)) {
          skippedCount += 1;
          continue;
        }
        existingNames.add(file.name);
        const ext = (file.name.split(".").pop() || "doc").toLowerCase();
        const simulatedChunks = Math.max(
          8,
          Math.min(120, Math.round((file.size || 24000) / 900))
        );
        const simulatedHash = `${Math.random().toString(16).slice(2, 10)}0000${Math.random()
          .toString(16)
          .slice(2, 6)}`;
        addedDocs.push({
          document_name: file.name,
          file_type: ext,
          chunk_count: simulatedChunks,
          file_hash: simulatedHash,
        });
      }

      if (addedDocs.length > 0) {
        setDocuments((prev) => [...addedDocs, ...prev]);
        setVaultNotice({
          title:
            addedDocs.length === 1
              ? `Preview Indexed ${addedDocs[0].document_name}`
              : `Preview Indexed ${addedDocs.length} volumes`,
          description:
            skippedCount > 0
              ? `Added ${addedDocs.length} file(s) and skipped ${skippedCount} duplicate(s) in preview mode.`
              : `Simulated vector indexing (start FastAPI backend to persist to ChromaDB).`,
          tag: "PREVIEW",
        });
      } else {
        setVaultNotice({
          title: `Skipped ${files[0].name}`,
          description:
            "Matching document(s) already present in preview vault (start FastAPI for live ChromaDB ingestion).",
          tag: "DUPLICATE",
        });
      }
    } finally {
      setIsIndexing(false);
    }
  };

  const handleDeleteDocument = async (documentName) => {
    try {
      const res = await fetch(
        `/api/documents/${encodeURIComponent(documentName)}`,
        { method: "DELETE" }
      );

      if (res.status === 502 || res.status === 504) {
        throw new TypeError("Backend offline");
      }

      if (!res.ok) {
        let detail = `Delete failed (HTTP ${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson?.detail) detail = errJson.detail;
        } catch {
          // ignore
        }
        setVaultNotice({
          title: "Delete failed",
          description: detail,
          tag: "ERROR",
        });
        return;
      }

      await syncWithBackend();
      setSelectedDocuments((prev) => prev.filter((n) => n !== documentName));
      setVaultNotice({
        title: `Removed ${documentName}`,
        description: "Deleted all associated vector chunks from ChromaDB.",
        tag: "DELETED",
      });
    } catch {
      setDocuments((prev) =>
        prev.filter((d) => d.document_name !== documentName)
      );
      setSelectedDocuments((prev) => prev.filter((n) => n !== documentName));
      setVaultNotice({
        title: `Removed ${documentName}`,
        description:
          "Removed from preview shelf (start FastAPI to delete from disk/ChromaDB).",
        tag: "DELETED",
      });
    }
  };

  const handleToggleSelectDocument = (documentName) => {
    setSelectedDocuments((prev) =>
      prev.includes(documentName)
        ? prev.filter((name) => name !== documentName)
        : [...prev, documentName]
    );
  };

  const handleClearSelection = () => {
    setSelectedDocuments([]);
  };

  // Pin single document and open Book Chat so the USER types their own question
  const handleAskAboutDocument = (documentName) => {
    setSelectedDocuments([documentName]);
    setViewMode("book");
    setActiveTab("chat");
    window.scrollTo({ top: 0, behavior: "instant" });
    setTimeout(() => bookInputRef.current?.focus(), 80);
  };

  // Open Book Chat with currently selected multi-document scope
  const handleAskSelectedDocuments = () => {
    setViewMode("book");
    setActiveTab("chat");
    window.scrollTo({ top: 0, behavior: "instant" });
    setTimeout(() => bookInputRef.current?.focus(), 80);
  };

  const totalChunks = documents.reduce(
    (sum, doc) => sum + (Number(doc.chunk_count) || 0),
    0
  );

  const isCompactLoaderActive =
    (viewMode === "book" && isRetrieving) ||
    (viewMode === "documents" && isIndexing) ||
    (viewMode === "status" && isRefreshingStatus);

  const compactLoaderLabel =
    viewMode === "book" && isRetrieving
      ? "RETRIEVING"
      : viewMode === "documents" && isIndexing
        ? "INDEXING"
        : "";

  const handleCompactMouseMove = (e) => {
    if (viewMode === "landing") return;
    const rect = e.currentTarget.getBoundingClientRect();
    compactMouseRef.current = {
      x: ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2,
      y: -((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2,
    };
  };

  const handleCompactMouseLeave = () => {
    compactMouseRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      onMouseMove={handleCompactMouseMove}
      onMouseLeave={handleCompactMouseLeave}
      className="min-h-svh w-full bg-white text-[#111113]"
    >
      <FloatingNavbar activeTab={activeTab} onNavigate={handleNavigate} />

      {/* Mounted once when leaving Landing so switching Chat <-> Documents <-> Status keeps Möbius pinned */}
      {viewMode !== "landing" && (
        <div className="animate-mobius-dock fixed top-2.5 right-4 sm:right-7 z-40 flex flex-col items-center pointer-events-none">
          <div className="w-[76px] h-[76px] sm:w-[88px] sm:h-[88px]">
            <MobiusRibbonCanvas
              isActive={isCompactLoaderActive}
              mouseTargetRef={compactMouseRef}
              compactLoader
            />
          </div>
          <span
            className={`-mt-2 text-[9px] font-mono font-semibold tracking-wider text-[#0d74ff] transition-opacity duration-300 ${
              compactLoaderLabel ? "opacity-100" : "opacity-0"
            }`}
          >
            {compactLoaderLabel}
          </span>
        </div>
      )}

      <main>
        {viewMode === "book" && (
          <BookChatWorkspace
            spreads={spreads}
            currentIndex={currentSpreadIdx}
            isRetrieving={isRetrieving}
            documents={documents}
            selectedDocuments={selectedDocuments}
            chatInputRef={bookInputRef}
            onToggleScopeDocument={handleToggleSelectDocument}
            onClearScope={handleClearSelection}
            onSelectIndex={setCurrentSpreadIdx}
            onAskQuestion={handleAskQuestion}
            onBackHome={() => handleNavigate("home")}
          />
        )}

        {viewMode === "documents" && (
          <DocumentsVaultWorkspace
            documents={documents}
            selectedDocuments={selectedDocuments}
            isIndexing={isIndexing}
            vaultNotice={vaultNotice}
            isBackendLive={isBackendLive}
            onUploadFiles={handleUploadFiles}
            onDeleteDocument={handleDeleteDocument}
            onToggleSelectDocument={handleToggleSelectDocument}
            onClearSelection={handleClearSelection}
            onAskSelectedDocuments={handleAskSelectedDocuments}
            onAskAboutDocument={handleAskAboutDocument}
            onBackHome={() => handleNavigate("home")}
          />
        )}

        {viewMode === "status" && (
          <PipelineStatusWorkspace
            health={health}
            isRefreshing={isRefreshingStatus}
            isBackendLive={isBackendLive}
            documentCount={documents.length}
            chunkCount={totalChunks}
            onRefresh={handleRefreshTelemetry}
            onBackHome={() => handleNavigate("home")}
          />
        )}

        {viewMode === "landing" && (
          <>
            <HeroCyclorama
              inputRef={askInputRef}
              onSubmitQuery={(q) => handleAskQuestion(q, [])}
            />
            <EditorialSections onFocusAsk={handleFocusAsk} />
          </>
        )}
      </main>
    </div>
  );
}
