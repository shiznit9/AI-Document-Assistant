export default function EditorialSections({ onFocusAsk }) {
  return (
    <>
      {/* SECTION 2: EDITORIAL WHITE STATEMENT */}
      <section
        id="sec-overview"
        className="bg-[#f6f6f8] px-7 sm:px-14 lg:px-20 py-24 sm:py-32 border-t border-black/5"
      >
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-12 gap-8 items-start">
          <div className="sm:col-span-4 text-xs sm:text-[13px] leading-relaxed">
            <div className="text-black/40">Overview</div>
            <div className="text-[#111113] font-medium">Breakthrough</div>
          </div>

          <div className="sm:col-span-8 space-y-7">
            <p className="text-2xl sm:text-[32px] font-normal tracking-[-0.025em] leading-[1.22] text-[#111113]">
              DocMind is engineered for modular semantic retrieval designed{" "}
              <span className="text-[#0d74ff]">
                to ground every answer in verified source documents.
              </span>
            </p>
            <button
              type="button"
              onClick={onFocusAsk}
              className="inline-flex items-center gap-2.5 text-xs sm:text-[13px] text-[#0d74ff] hover:underline cursor-pointer"
            >
              <span className="inline-flex items-center justify-center w-5 h-3.5 rounded-full border border-[#0d74ff]/40 text-[10px]">
                →
              </span>
              <span>Query Knowledge Base</span>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: DEEP MATTE OBSIDIAN PIPELINE */}
      <section
        id="sec-engine"
        className="bg-[#0e0e10] text-white px-7 sm:px-14 lg:px-20 py-24 sm:py-32"
      >
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-14">
            <span className="inline-flex items-center justify-center px-3 py-1.5 rounded bg-[#0d74ff] text-white text-xs font-mono">
              01
            </span>
            <div className="text-xs sm:text-[13px] text-right sm:text-left">
              <span className="text-white/90 block">RAG Engine v1.0</span>
              <span className="text-[#0d74ff]">
                BGE-Large · ChromaDB · Mistral
              </span>
            </div>
          </div>

          <div className="divide-y divide-white/10 border-t border-b border-white/10">
            <div className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline">
              <div className="sm:col-span-4 text-xs text-white/50">
                <span className="block text-white/25 font-mono mb-0.5">01</span>
                Ingestion
              </div>
              <div className="sm:col-span-8 text-lg sm:text-2xl font-light tracking-tight text-white/95">
                12 document formats with SHA-256 deduplication
              </div>
            </div>

            <div className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline">
              <div className="sm:col-span-4 text-xs text-white/50">
                <span className="block text-white/25 font-mono mb-0.5">02</span>
                Retrieval
              </div>
              <div className="sm:col-span-8 text-lg sm:text-2xl font-light tracking-tight text-white/75">
                High-dimensional semantic vector similarity &amp; MMR
              </div>
            </div>

            <div className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline">
              <div className="sm:col-span-4 text-xs text-white/50">
                <span className="block text-white/25 font-mono mb-0.5">03</span>
                Grounding
              </div>
              <div className="sm:col-span-8 text-lg sm:text-2xl font-light tracking-tight text-white/75">
                Zero outside fabrication with page-level citations
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: AUGEN ELECTRIC BLUE BAND */}
      <section
        id="sec-vault"
        className="bg-[#0d74ff] text-white px-7 sm:px-14 lg:px-20 py-20 sm:py-24"
      >
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-8">
          <div className="space-y-4">
            <div className="flex items-baseline gap-5">
              <span className="text-xs font-mono text-white/70">1.0</span>
              <h2 className="text-2xl sm:text-4xl font-normal tracking-tight">
                Verified Evidence
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-white/85 pl-0 sm:pl-10 max-w-md leading-relaxed">
              Persistent local ChromaDB knowledge vault ready for multi-format
              semantic ingestion and cited Q&amp;A.
            </p>
          </div>

          <button
            type="button"
            onClick={onFocusAsk}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#0d74ff] text-xs sm:text-[13px] font-medium hover:bg-white/90 transition cursor-pointer"
          >
            <span>Start Asking ↑</span>
          </button>
        </div>
      </section>

      {/* MINIMAL AUGEN DARK FOOTER */}
      <footer className="bg-[#0b0b0d] text-white px-7 sm:px-14 lg:px-20 py-14 border-t border-white/5">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-end justify-between gap-8">
          <div className="space-y-8">
            <div className="text-sm font-medium tracking-tight">docmind</div>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              className="text-white/40"
            >
              <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
            </svg>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-white/45">
            <span>LangChain</span>
            <span>ChromaDB</span>
            <span>BGE-Large-EN-v1.5</span>
            <span>Mistral AI</span>
          </div>
        </div>
      </footer>
    </>
  );
}
