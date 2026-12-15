import { RefreshCw } from "lucide-react";

export default function PipelineStatusWorkspace({
  health,
  isRefreshing,
  isBackendLive,
  documentCount,
  chunkCount,
  onRefresh,
  onBackHome,
}) {
  const embeddingModel = health?.embedding_model || "BAAI/bge-large-en-v1.5";
  const llmProvider = (health?.llm_provider || "ollama").toUpperCase();
  const llmModel = health?.llm_model || "qwen2.5:3b";
  const llmTemp = health?.llm_temperature ?? 0.2;
  const apiKeySet = health?.api_key_set ?? true;
  const chunkSize = health?.chunk_size ?? 1000;
  const chunkOverlap = health?.chunk_overlap ?? 200;
  const retrieverK = health?.retriever_k ?? 10;
  const searchType = health?.retriever_search_type || "similarity";
  const pgCollection = health?.pgvector_collection || "docmind_documents";

  return (
    <section className="relative w-full min-h-svh bg-white text-[#111113] pt-20 pb-14 px-5 sm:px-8 overflow-x-hidden select-none">

      <div className="animate-book-enter max-w-5xl mx-auto space-y-6">
        {/* Top Sub-bar */}
        <div className="flex items-center justify-between text-xs text-black/45">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-[#111113] transition cursor-pointer"
          >
            ← Home
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#111113]/25 hover:border-[#111113] text-[#111113] transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3 h-3 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        {/* Editorial Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-black/12 pb-4">
          <div>
            <div className="text-[11px] font-mono text-black/45 mb-1">
              03 // SYSTEM TELEMETRY
            </div>
            <h1 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111113]">
              Pipeline &amp; Health.
            </h1>
          </div>

          <span className="self-start sm:self-auto inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#111113] bg-white text-xs font-medium">
            <span
              className={`w-2 h-2 rounded-full border border-[#111113] ${
                isBackendLive ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            <span>
              {isBackendLive
                ? "FastAPI + Vector Store Live"
                : "Frontend Ready (FastAPI Offline)"}
            </span>
          </span>
        </div>

        {/* 4 Black-Outlined Spec Modules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border-[1.5px] border-[#111113] bg-white p-5 space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-[10.5px] font-mono text-black/45">
              <span>01 · EMBEDDING ENGINE</span>
              <span className="text-[#0d74ff] font-semibold">LOCAL HF</span>
            </div>
            <div className="text-sm sm:text-base font-semibold text-[#111113] select-text">
              {embeddingModel}
            </div>
            <p className="text-xs text-black/60 leading-relaxed">
              1024-dimensional dense semantic vectors loaded once and shared
              across batch ingestion and queries.
            </p>
          </div>

          <div className="rounded-xl border-[1.5px] border-[#111113] bg-white p-5 space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-[10.5px] font-mono text-black/45">
              <span>02 · LANGUAGE MODEL ({llmProvider})</span>
              <span className="px-1.5 py-0.5 rounded bg-[#0d74ff]/10 text-[#0d74ff] font-semibold">
                {llmProvider === "OLLAMA"
                  ? "LOCAL MODEL"
                  : apiKeySet
                    ? "API KEY SET"
                    : "KEY MISSING"}
              </span>
            </div>
            <div className="text-sm sm:text-base font-semibold text-[#111113] select-text">
              {llmModel}
            </div>
            <p className="text-xs text-black/60 leading-relaxed">
              Temperature {llmTemp} · Strict context-only prompt guardrail
              preventing outside fabrication.
            </p>
          </div>

          <div className="rounded-xl border-[1.5px] border-[#111113] bg-white p-5 space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-[10.5px] font-mono text-black/45">
              <span>03 · VECTOR STORE</span>
              <span>
                {documentCount} VOLS · {chunkCount} CHUNKS
              </span>
            </div>
            <div className="text-sm sm:text-base font-semibold text-[#111113] select-text">
              PostgreSQL + pgvector ({pgCollection})
            </div>
            <p className="text-xs text-black/60 leading-relaxed">
              SHA-256 file_hash duplicate prevention with automatic stale-chunk
              cleanup when existing files are updated.
            </p>
          </div>

          <div className="rounded-xl border-[1.5px] border-[#111113] bg-white p-5 space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-[10.5px] font-mono text-black/45">
              <span>04 · CHUNKING &amp; RETRIEVAL</span>
              <span className="uppercase">{searchType}</span>
            </div>
            <div className="text-sm sm:text-base font-semibold text-[#111113] select-text">
              {chunkSize} chars · {chunkOverlap} overlap · Top-K {retrieverK}
            </div>
            <p className="text-xs text-black/60 leading-relaxed">
              RecursiveCharacterTextSplitter paired with configurable similarity
              and Maximal Marginal Relevance (MMR).
            </p>
          </div>
        </div>

        {/* Augen Signature Deep Matte Obsidian FastAPI Bridge Strip */}
        <div className="rounded-2xl bg-[#0e0e10] text-white border border-[#111113] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-[#0d74ff]">
              FASTAPI REST BRIDGE
            </div>
            <div className="text-sm sm:text-base font-normal text-white/95 select-text">
              GET /api/health · GET /api/documents · POST /api/documents/upload
              · DELETE /api/documents/&#123;name&#125; · POST /api/ask
            </div>
          </div>
          <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#0d74ff] text-white text-xs font-mono shrink-0">
            127.0.0.1:8000
          </span>
        </div>
      </div>
    </section>
  );
}
