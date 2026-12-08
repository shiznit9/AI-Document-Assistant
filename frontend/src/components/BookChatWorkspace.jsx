import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Copy, Filter, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";

function normalizeMathDelimiters(text) {
  if (!text) return "";
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `$$${expr}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr}$`);
}

function formatScopeLabel(scope) {
  if (!scope || scope.length === 0) return "ALL VOLUMES";
  if (scope.length === 1) return scope[0];
  return `${scope.length} VOLUMES`;
}

export default function BookChatWorkspace({
  spreads,
  currentIndex,
  isRetrieving,
  documents,
  selectedDocuments,
  chatInputRef,
  onToggleScopeDocument,
  onClearScope,
  onSelectIndex,
  onAskQuestion,
  onBackHome,
}) {
  const [input, setInput] = useState("");
  const [sourceIdxBySpread, setSourceIdxBySpread] = useState({});
  const [copied, setCopied] = useState(false);
  const [flipDir, setFlipDir] = useState(null); // 'next' | 'prev' | null
  const [flipKey, setFlipKey] = useState(0);
  const [scopeOpen, setScopeOpen] = useState(false);
  const scopeContainerRef = useRef(null);

  useEffect(() => {
    chatInputRef?.current?.focus();
  }, [chatInputRef, selectedDocuments]);

  useEffect(() => {
    if (!scopeOpen) return;
    const handlePointerDown = (e) => {
      if (
        scopeContainerRef.current &&
        !scopeContainerRef.current.contains(e.target)
      ) {
        setScopeOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setScopeOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [scopeOpen]);

  const triggerTurn = (direction) => {
    if (spreads.length <= 1) return;
    setFlipDir(direction > 0 ? "next" : "prev");
    setFlipKey((k) => k + 1);
    setTimeout(() => {
      const nextIdx =
        (currentIndex + direction + spreads.length) % spreads.length;
      onSelectIndex(nextIdx);
    }, 250);
  };

  const triggerNewQuestion = (q) => {
    if (spreads.length > 0) {
      setFlipDir("next");
      setFlipKey((k) => k + 1);
    }
    setScopeOpen(false);
    onAskQuestion(q);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || isRetrieving) return;
    setInput("");
    triggerNewQuestion(q);
  };

  const currentSpread = spreads[currentIndex] || null;
  const activeSourceIdx = currentSpread
    ? (sourceIdxBySpread[currentSpread.id] ?? 0)
    : 0;
  const setActiveSourceIdx = (idx) => {
    if (!currentSpread) return;
    setSourceIdxBySpread((prev) => ({ ...prev, [currentSpread.id]: idx }));
  };

  const leftPageNumber = String(currentIndex * 2 + 1).padStart(2, "0");
  const rightPageNumber = String(currentIndex * 2 + 2).padStart(2, "0");

  const sources = currentSpread?.sources || [];
  const selectedSource = sources[activeSourceIdx] || sources[0] || null;

  const handleCopy = () => {
    if (!currentSpread?.answer) return;
    navigator.clipboard?.writeText(currentSpread.answer).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const placeholderText =
    selectedDocuments.length === 1
      ? `Ask a question about ${selectedDocuments[0]}...`
      : selectedDocuments.length > 1
        ? `Ask across ${selectedDocuments.length} selected volumes...`
        : "Ask a question across all documents...";

  return (
    <section className="relative w-full min-h-svh bg-white text-[#111113] flex flex-col items-center justify-between pt-20 pb-6 px-3 sm:px-8 overflow-hidden select-none">

      {/* Subtle Top Sub-Bar */}
      <div className="w-full max-w-[920px] flex items-center justify-between px-2 text-xs text-black/45 mb-1">
        <button
          type="button"
          onClick={onBackHome}
          className="hover:text-[#111113] transition cursor-pointer"
        >
          ← Home
        </button>
        <span className="font-mono text-[11px]">
          {spreads.length > 0
            ? `ARCHIVE · SPREAD ${currentIndex + 1} OF ${spreads.length}`
            : "ARCHIVE · READY"}
        </span>
      </div>

      {/* Realistic Black-Outlined White Glassmorphic Open Hardcover Book */}
      <div className="book-3d-stage animate-book-enter flex-1 w-full flex items-center justify-center my-1 min-h-0">
        <div className="book-3d-tilt relative w-full max-w-[920px] h-[485px] sm:h-[505px]">
          <svg
            viewBox="0 0 920 540"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-0 overflow-visible"
          >
            <defs>
              <filter
                id="bookDropShadow"
                x="-10%"
                y="-10%"
                width="120%"
                height="130%"
              >
                <feDropShadow
                  dx="0"
                  dy="22"
                  stdDeviation="18"
                  floodColor="#111113"
                  floodOpacity="0.14"
                />
                <feDropShadow
                  dx="0"
                  dy="5"
                  stdDeviation="5"
                  floodColor="#111113"
                  floodOpacity="0.08"
                />
              </filter>

              <linearGradient
                id="leftPageCylinder"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#eef0f5" stopOpacity="0.96" />
                <stop offset="8%" stopColor="#ffffff" stopOpacity="0.98" />
                <stop offset="72%" stopColor="#ffffff" stopOpacity="0.99" />
                <stop offset="91%" stopColor="#ecedf2" stopOpacity="0.97" />
                <stop offset="97%" stopColor="#d6d9e3" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#b9bdc9" stopOpacity="0.99" />
              </linearGradient>

              <linearGradient
                id="rightPageCylinder"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#b9bdc9" stopOpacity="0.99" />
                <stop offset="3%" stopColor="#d8dbe5" stopOpacity="0.98" />
                <stop offset="10%" stopColor="#eff1f5" stopOpacity="0.97" />
                <stop offset="28%" stopColor="#ffffff" stopOpacity="0.99" />
                <stop offset="92%" stopColor="#ffffff" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#eef0f5" stopOpacity="0.96" />
              </linearGradient>

              <linearGradient
                id="glassCoverGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
                <stop offset="50%" stopColor="#f3f5f8" stopOpacity="0.80" />
                <stop offset="100%" stopColor="#e5e8f0" stopOpacity="0.88" />
              </linearGradient>

              <linearGradient
                id="stackPaperGrad"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#f8f9fb" />
                <stop offset="50%" stopColor="#eaedf3" />
                <stop offset="100%" stopColor="#e0e4ed" />
              </linearGradient>
            </defs>

            <g filter="url(#bookDropShadow)">
              <path
                d="M 16,32 Q 16,22 26,22 L 438,28 Q 460,33 482,28 L 894,22 Q 904,22 904,32 L 910,498 Q 910,510 898,510 L 486,506 Q 460,516 434,506 L 22,510 Q 10,510 10,498 Z"
                fill="url(#glassCoverGrad)"
                stroke="#111113"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M 442,27 Q 460,34 478,27 L 480,507 Q 460,517 440,507 Z"
                fill="#1b1c20"
                stroke="#111113"
                strokeWidth="1.6"
              />
            </g>

            <path
              d="M 26,34 L 52,26 L 52,468 L 22,494 Z"
              fill="url(#stackPaperGrad)"
              stroke="#111113"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="31" y1="33" x2="28" y2="489" stroke="#111113" strokeWidth="0.7" opacity="0.55" />
            <line x1="36" y1="31" x2="34" y2="484" stroke="#111113" strokeWidth="0.7" opacity="0.5" />
            <line x1="41" y1="29" x2="40" y2="479" stroke="#111113" strokeWidth="0.7" opacity="0.55" />
            <line x1="46" y1="28" x2="46" y2="474" stroke="#111113" strokeWidth="0.7" opacity="0.5" />

            <path
              d="M 868,26 L 894,34 L 898,494 L 868,468 Z"
              fill="url(#stackPaperGrad)"
              stroke="#111113"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="874" y1="28" x2="874" y2="474" stroke="#111113" strokeWidth="0.7" opacity="0.5" />
            <line x1="879" y1="29" x2="880" y2="479" stroke="#111113" strokeWidth="0.7" opacity="0.55" />
            <line x1="884" y1="31" x2="886" y2="484" stroke="#111113" strokeWidth="0.7" opacity="0.5" />
            <line x1="889" y1="33" x2="892" y2="489" stroke="#111113" strokeWidth="0.7" opacity="0.55" />

            <path
              d="M 52,468 C 175,450 375,452 460,480 L 460,502 C 372,476 170,476 22,494 Z"
              fill="#eef0f5"
              stroke="#111113"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M 46,473 C 174,455 374,457 460,485" fill="none" stroke="#111113" strokeWidth="0.65" opacity="0.48" />
            <path d="M 38,479 C 172,461 373,463 460,490" fill="none" stroke="#111113" strokeWidth="0.65" opacity="0.52" />
            <path d="M 30,486 C 171,468 372,469 460,496" fill="none" stroke="#111113" strokeWidth="0.65" opacity="0.48" />

            <path
              d="M 460,480 C 545,452 745,450 868,468 L 898,494 C 750,476 548,476 460,502 Z"
              fill="#e9ecf2"
              stroke="#111113"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M 460,485 C 546,457 746,455 874,473" fill="none" stroke="#111113" strokeWidth="0.65" opacity="0.48" />
            <path d="M 460,490 C 547,463 748,461 882,479" fill="none" stroke="#111113" strokeWidth="0.65" opacity="0.52" />
            <path d="M 460,496 C 548,469 749,468 890,486" fill="none" stroke="#111113" strokeWidth="0.65" opacity="0.48" />

            <path
              d="M 52,26 C 175,8 375,10 460,38 L 460,480 C 375,452 175,450 52,468 Z"
              fill="url(#leftPageCylinder)"
              stroke="#111113"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M 460,38 C 545,10 745,8 868,26 L 868,468 C 745,450 545,452 460,480 Z"
              fill="url(#rightPageCylinder)"
              stroke="#111113"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />

            <line x1="460" y1="38" x2="460" y2="480" stroke="#111113" strokeWidth="1.6" />
            <line x1="460" y1="95" x2="460" y2="112" stroke="#ffffff" strokeWidth="1" opacity="0.6" />
            <line x1="460" y1="245" x2="460" y2="265" stroke="#ffffff" strokeWidth="1" opacity="0.6" />
            <line x1="460" y1="395" x2="460" y2="412" stroke="#ffffff" strokeWidth="1" opacity="0.6" />

            <path
              d="M 454,480 L 466,480 L 471,532 L 461,523 L 451,532 Z"
              fill="#0d74ff"
              stroke="#111113"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>

          {/* 3D Flipping Page Leaf Overlay */}
          {flipDir === "next" && (
            <div
              key={`next-${flipKey}`}
              className="flip-leaf flip-leaf-next animate-turn-next hidden sm:block"
            />
          )}
          {flipDir === "prev" && (
            <div
              key={`prev-${flipKey}`}
              className="flip-leaf flip-leaf-prev animate-turn-prev hidden sm:block"
            />
          )}

          {/* Interactive Two-Page Spread Content */}
          <div className="relative z-10 w-full h-full grid grid-cols-1 sm:grid-cols-2 px-[7%] pt-[5.4%] pb-[11.5%]">
            {!currentSpread ? (
              <>
                <div className="book-page-scroll pr-3 sm:pr-7 pl-1 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-black/15 text-[10.5px] font-mono text-black/55">
                      <span>FOLIO 00 · INDEX</span>
                      <span className="font-semibold text-[#111113]">p. 01</span>
                    </div>
                    <h2 className="text-base sm:text-xl font-medium tracking-tight text-[#111113] leading-snug">
                      {selectedDocuments.length === 1
                        ? `Ask anything about ${selectedDocuments[0]}`
                        : selectedDocuments.length > 1
                          ? `Ask across ${selectedDocuments.length} selected volumes.`
                          : "Begin a new inquiry across your documents."}
                    </h2>
                    <p className="text-xs text-black/60 leading-relaxed select-text">
                      Type your question in the bar beneath this volume. You can
                      search <strong>all volumes</strong>, pin{" "}
                      <strong>a single document</strong>, or select{" "}
                      <strong>multiple documents</strong> using the scope bar
                      below.
                    </p>
                    <div className="pt-2 flex flex-col items-start gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          triggerNewQuestion(
                            selectedDocuments.length === 1
                              ? `Summarize the key concepts in ${selectedDocuments[0]}`
                              : "How does Scaled Dot-Product Attention work?"
                          )
                        }
                        className="px-3 py-1.5 rounded-md border border-[#111113] bg-white hover:bg-[#0d74ff] hover:text-white transition cursor-pointer text-left"
                      >
                        {selectedDocuments.length === 1
                          ? `Summarize ${selectedDocuments[0]} →`
                          : "How does Scaled Dot-Product Attention work? →"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          triggerNewQuestion(
                            "List key deliverables from Engineering Assignments"
                          )
                        }
                        className="px-3 py-1.5 rounded-md border border-[#111113] bg-white hover:bg-[#0d74ff] hover:text-white transition cursor-pointer text-left"
                      >
                        List key deliverables from Engineering Assignments →
                      </button>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-black/10 flex items-center justify-between text-[10.5px] font-mono text-black/45">
                    <span>docmind · Volume I</span>
                    <span>SCOPE: {formatScopeLabel(selectedDocuments)}</span>
                  </div>
                </div>

                <div className="book-page-scroll pl-3 sm:pl-7 pr-1 hidden sm:flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-black/15 text-[10.5px] font-mono">
                      <span className="text-[#0d74ff] font-semibold">
                        FOLIO 00 · VERIFICATION
                      </span>
                      <span className="font-semibold text-[#111113]">p. 02</span>
                    </div>
                    <div className="rounded-lg border border-[#111113]/20 bg-white/80 p-4 space-y-2 text-xs text-black/65 leading-relaxed">
                      <div className="font-medium text-[#111113]">
                        Single &amp; Multi-Document Retrieval
                      </div>
                      <p>
                        • <strong>All Volumes:</strong> Searches every document
                        in ChromaDB and cites across files.
                      </p>
                      <p>
                        • <strong>Scoped Volumes:</strong> Filters retrieval at
                        the ChromaDB metadata level to only your pinned file(s).
                      </p>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-black/10 text-[10.5px] font-mono text-black/45 text-right">
                    Awaiting your question
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* LEFT PAGE: Question + Verified Citations */}
                <div className="book-page-scroll pr-3 sm:pr-7 pl-1 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between pb-2 border-b border-black/15 text-[10.5px] font-mono text-black/55">
                      <span className="truncate max-w-[190px]">
                        SCOPE: {formatScopeLabel(currentSpread.scope)}
                      </span>
                      <span className="font-semibold text-[#111113] shrink-0">
                        p. {leftPageNumber}
                      </span>
                    </div>

                    <h2 className="text-sm sm:text-[17px] font-medium tracking-tight text-[#111113] leading-snug pt-0.5 select-text">
                      {currentSpread.question}
                    </h2>

                    <div className="pt-1.5 space-y-2">
                      <div className="flex items-center justify-between text-[10.5px] font-mono uppercase tracking-wider text-black/50">
                        <span>Verified Evidence</span>
                        <span>
                          {currentSpread.status === "loading"
                            ? "searching..."
                            : `${sources.length} ${
                                sources.length === 1 ? "citation" : "citations"
                              }`}
                        </span>
                      </div>

                      {currentSpread.status === "loading" ? (
                        <div className="space-y-2 animate-pulse pt-1">
                          <div className="flex gap-1.5">
                            <div className="h-5 w-28 bg-black/10 rounded-full" />
                            <div className="h-5 w-24 bg-black/10 rounded-full" />
                          </div>
                          <div className="h-16 bg-black/5 rounded-lg border border-black/10" />
                        </div>
                      ) : sources.length > 0 ? (
                        <>
                          <div className="flex flex-wrap gap-1.5">
                            {sources.map((src, idx) => {
                              const isSelected = idx === activeSourceIdx;
                              const pageInfo =
                                typeof src.page === "number"
                                  ? ` · p.${src.page + 1}`
                                  : "";
                              return (
                                <button
                                  key={`${src.document_name}-${idx}`}
                                  type="button"
                                  onClick={() => setActiveSourceIdx(idx)}
                                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium border border-[#111113] transition cursor-pointer ${
                                    isSelected
                                      ? "bg-[#0d74ff] text-white"
                                      : "bg-white text-[#111113] hover:bg-[#0d74ff] hover:text-white"
                                  }`}
                                >
                                  [{idx + 1}] {src.document_name}
                                  {pageInfo}
                                </button>
                              );
                            })}
                          </div>

                          {selectedSource && (
                            <div className="rounded-lg border border-[#111113] bg-white/92 p-2.5 text-[11px] text-[#111113]/85 leading-relaxed select-text">
                              “{selectedSource.content}”
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-[11px] text-black/45 italic">
                          No source passages matched this scope.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-black/10 flex items-center justify-between text-[10.5px] text-black/45">
                    <button
                      type="button"
                      onClick={() => triggerTurn(-1)}
                      disabled={spreads.length <= 1}
                      className="px-2.5 py-1 rounded-md border border-[#111113] bg-white hover:bg-[#111113] hover:text-white disabled:opacity-35 disabled:pointer-events-none text-[#111113] font-medium transition cursor-pointer"
                    >
                      ← Prev Page
                    </button>
                    <span className="font-mono">
                      Spread {currentIndex + 1} / {spreads.length}
                    </span>
                  </div>
                </div>

                {/* RIGHT PAGE: Grounded Answer */}
                <div className="book-page-scroll pl-3 sm:pl-7 pr-1 flex flex-col justify-between overflow-y-auto mt-3 sm:mt-0">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between pb-2 border-b border-black/15 text-[10.5px] font-mono">
                      <span className="text-[#0d74ff] font-semibold">
                        FOLIO 02 · GROUNDED ANSWER
                      </span>
                      <div className="flex items-center gap-3">
                        {currentSpread.answer && (
                          <button
                            type="button"
                            onClick={handleCopy}
                            className="inline-flex items-center gap-1 text-black/60 hover:text-[#111113] transition cursor-pointer"
                          >
                            {copied ? (
                              <>
                                <Check className="w-3 h-3 text-[#0d74ff]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                        <span className="font-semibold text-[#111113]">
                          p. {rightPageNumber}
                        </span>
                      </div>
                    </div>

                    {currentSpread.status === "loading" ? (
                      <div className="space-y-2.5 pt-2 animate-pulse">
                        <div className="h-2.5 bg-black/15 rounded w-11/12" />
                        <div className="h-2.5 bg-black/12 rounded w-full" />
                        <div className="h-2.5 bg-black/12 rounded w-4/5" />
                        <div className="h-2.5 bg-black/10 rounded w-3/5" />
                      </div>
                    ) : currentSpread.status === "error" ? (
                      <div className="rounded-lg border border-[#111113] bg-red-50/90 p-3.5 text-xs text-red-900 space-y-1 select-text">
                        <div className="font-semibold">
                          Unable to complete query
                        </div>
                        <p className="text-red-800/90 leading-relaxed">
                          {currentSpread.errorText}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {currentSpread.isPreviewFallback && (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-black/15 bg-black/[0.03] text-[10px] font-mono text-black/60">
                            PREVIEW MODE · Start FastAPI backend for live RAG
                          </div>
                        )}
                        <div className="book-markdown select-text">
                          <ReactMarkdown
                            remarkPlugins={[remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                          >
                            {normalizeMathDelimiters(currentSpread.answer)}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-black/10 flex items-center justify-between text-[10.5px] text-black/45">
                    <span className="font-mono">docmind · ChromaDB</span>
                    <button
                      type="button"
                      onClick={() => triggerTurn(1)}
                      disabled={spreads.length <= 1}
                      className="px-2.5 py-1 rounded-md border border-[#111113] bg-white hover:bg-[#111113] hover:text-white disabled:opacity-35 disabled:pointer-events-none text-[#111113] font-medium transition cursor-pointer"
                    >
                      Next Page →
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* DOCUMENT SCOPE BAR + QUESTION BAR UNDERNEATH THE OPEN BOOK         */}
      {/* ================================================================== */}
      <div
        ref={scopeContainerRef}
        className="animate-prompt-dock relative w-full max-w-[600px] pt-1 z-30 space-y-2"
      >
        {/* Scope Picker Popover */}
        {scopeOpen && (
          <div className="absolute bottom-full mb-2 left-0 w-72 rounded-xl border-[1.5px] border-[#111113] bg-white p-3 shadow-xl z-40 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-black/60 pb-1 border-b border-black/10">
              <span>SELECT VOLUMES TO SEARCH</span>
              <button
                type="button"
                onClick={() => setScopeOpen(false)}
                className="hover:text-black cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1">
              <button
                type="button"
                onClick={onClearScope}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                  selectedDocuments.length === 0
                    ? "bg-[#111113] text-white font-medium"
                    : "hover:bg-black/5 text-[#111113]"
                }`}
              >
                <span>All Volumes ({documents.length})</span>
                {selectedDocuments.length === 0 && (
                  <Check className="w-3.5 h-3.5" />
                )}
              </button>
              {documents.map((doc) => {
                const active = selectedDocuments.includes(doc.document_name);
                return (
                  <button
                    key={doc.document_name}
                    type="button"
                    onClick={() => onToggleScopeDocument(doc.document_name)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? "bg-[#0d74ff]/10 text-[#0d74ff] font-medium"
                        : "hover:bg-black/5 text-[#111113]"
                    }`}
                  >
                    <span className="truncate">{doc.document_name}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Scope Chips Row */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setScopeOpen((o) => !o)}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#111113] bg-white hover:bg-black/5 text-[#111113] font-medium transition cursor-pointer"
          >
            <Filter className="w-3 h-3 text-[#0d74ff]" />
            <span>
              {selectedDocuments.length === 0
                ? `Scope: All (${documents.length})`
                : "Scope"}
            </span>
          </button>

          {selectedDocuments.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full border border-[#111113] bg-[#0d74ff] text-white font-medium max-w-[220px]"
            >
              <span className="truncate">{name}</span>
              <button
                type="button"
                onClick={() => onToggleScopeDocument(name)}
                aria-label={`Remove ${name} from scope`}
                className="rounded-full hover:bg-white/20 p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {selectedDocuments.length > 1 && (
            <button
              type="button"
              onClick={onClearScope}
              className="text-[11px] text-black/55 hover:text-[#111113] underline px-1 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Question Bar */}
        <form
          onSubmit={handleSubmit}
          className="rounded-full pl-4 pr-1.5 py-1.5 flex items-center gap-2 w-full bg-white border-[1.5px] border-[#111113] shadow-[0_10px_28px_rgba(17,17,19,0.08)] focus-within:border-[#0d74ff] focus-within:shadow-[0_12px_32px_rgba(13,116,255,0.14)] transition"
        >
          <input
            ref={chatInputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isRetrieving}
            placeholder={placeholderText}
            className="w-full bg-transparent text-xs sm:text-[13px] text-[#111113] placeholder-[#111113]/45 focus:outline-none select-text"
          />
          <button
            type="submit"
            disabled={isRetrieving || !input.trim()}
            title="Ask Assistant"
            className="px-3.5 py-1.5 rounded-full bg-[#0d74ff] hover:bg-[#005ce6] disabled:opacity-45 border border-[#111113] text-white text-xs font-medium inline-flex items-center gap-1 transition shrink-0 cursor-pointer"
          >
            <span>Ask</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
          </button>
        </form>
      </div>
    </section>
  );
}
