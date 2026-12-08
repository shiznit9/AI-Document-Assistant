import { useRef, useState } from "react";
import { Check, Plus, Search, Trash2, Upload } from "lucide-react";

const SUPPORTED_FORMATS = [
  "PDF",
  "DOCX",
  "TXT",
  "MD",
  "HTML",
  "CSV",
  "XLSX",
  "XLS",
  "PPTX",
  "JSON",
  "XML",
  "EML",
];

const ACCEPT_ATTR =
  ".pdf,.docx,.txt,.md,.html,.csv,.xlsx,.xls,.pptx,.json,.xml,.eml";

function formatShortHash(hash) {
  if (!hash) return "pending";
  if (hash.length <= 14) return hash;
  return `${hash.slice(0, 8)}...${hash.slice(-4)}`;
}

export default function DocumentsVaultWorkspace({
  documents,
  selectedDocuments,
  isIndexing,
  vaultNotice,
  isBackendLive,
  onUploadFiles,
  onDeleteDocument,
  onToggleSelectDocument,
  onClearSelection,
  onAskSelectedDocuments,
  onAskAboutDocument,
  onBackHome,
}) {
  const [filterText, setFilterText] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [confirmDeleteName, setConfirmDeleteName] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length > 0) {
      onUploadFiles(files);
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onUploadFiles(files);
    }
    e.target.value = "";
  };

  const filteredDocs = documents.filter((doc) =>
    doc.document_name.toLowerCase().includes(filterText.trim().toLowerCase())
  );

  const totalChunks = documents.reduce(
    (sum, doc) => sum + (Number(doc.chunk_count) || 0),
    0
  );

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
          <span className="font-mono text-[11px]">
            {isBackendLive
              ? "CHROMA VAULT · LIVE"
              : "PREVIEW MODE · START FASTAPI FOR LIVE SYNC"}
          </span>
        </div>

        {/* Editorial Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-black/12 pb-4">
          <div>
            <div className="text-[11px] font-mono text-black/45 mb-1">
              02 // KNOWLEDGE VAULT
            </div>
            <h1 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111113]">
              Indexed Volumes.
            </h1>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono">
            <span className="px-3 py-1 rounded-md border border-[#111113] bg-white">
              <strong>{documents.length}</strong>{" "}
              {documents.length === 1 ? "volume" : "volumes"}
            </span>
            <span className="px-3 py-1 rounded-md border border-[#111113] bg-[#111113] text-white">
              <strong>{totalChunks}</strong> chunks
            </span>
          </div>
        </div>

        {/* Main Vault Grid: Left Slipcase Upload Tray | Right Stacked Folio Shelf */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
          {/* Left Column: Slipcase Dropzone + 12 Supported Formats */}
          <div className="md:col-span-5 space-y-3.5">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`upload-tray rounded-2xl p-5 space-y-4 ${
                isDragOver ? "drag-over" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-mono uppercase tracking-wider text-black/50">
                  Ingest New Volume
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    isIndexing ? "bg-[#0d74ff] animate-ping" : "bg-[#0d74ff]"
                  }`}
                />
              </div>

              <div className="rounded-xl border border-dashed border-[#111113]/45 bg-white/85 p-5 text-center space-y-2.5">
                <div className="mx-auto w-9 h-9 rounded-full border border-[#111113] bg-white flex items-center justify-center">
                  {isIndexing ? (
                    <Upload className="w-4 h-4 text-[#0d74ff] animate-bounce" />
                  ) : (
                    <Plus className="w-4 h-4 text-[#111113]" />
                  )}
                </div>

                <div className="text-xs font-medium text-[#111113]">
                  Drop documents here or browse disk
                </div>

                <p className="text-[11px] text-black/50 leading-relaxed">
                  Automatic SHA-256 duplicate check, recursive chunking, and
                  BGE-Large vector indexing.
                </p>

                <div className="pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPT_ATTR}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isIndexing}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-1.5 rounded-full bg-[#111113] hover:bg-[#0d74ff] disabled:opacity-45 text-white text-xs font-medium transition cursor-pointer"
                  >
                    {isIndexing ? "Indexing..." : "Select Files"}
                  </button>
                </div>
              </div>

              {/* Live Ingestion / Action Toast */}
              {vaultNotice && (
                <div className="rounded-xl border border-[#111113] bg-white p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 font-medium">
                    <span className="text-[#111113] truncate">
                      {vaultNotice.title}
                    </span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0d74ff]/12 text-[#0d74ff] shrink-0">
                      {vaultNotice.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-black/60 leading-snug select-text">
                    {vaultNotice.description}
                  </p>
                </div>
              )}
            </div>

            {/* Supported 12 Formats Matrix */}
            <div className="rounded-xl border border-black/15 bg-[#f8f8fa] p-3.5 space-y-2">
              <div className="text-[10.5px] font-mono text-black/50">
                12 SUPPORTED FORMATS
              </div>
              <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                {SUPPORTED_FORMATS.map((fmt) => (
                  <span
                    key={fmt}
                    className="px-1.5 py-0.5 rounded border border-black/20 bg-white text-[#111113]"
                  >
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Physical Stacked-Paper Folio Cards */}
          <div className="md:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-black/50">
                ChromaDB Folio Shelf
              </span>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-black/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter volumes..."
                  className="pl-8 pr-3 py-1 rounded-full border border-[#111113] bg-white text-xs text-[#111113] placeholder-black/40 focus:outline-none focus:border-[#0d74ff] w-48 select-text"
                />
              </div>
            </div>

            {/* Multi-Document Selection Bar */}
            {selectedDocuments.length > 0 && (
              <div className="rounded-xl border-[1.5px] border-[#111113] bg-[#f8f9fc] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#111113]">
                  {selectedDocuments.length}{" "}
                  {selectedDocuments.length === 1 ? "volume" : "volumes"}{" "}
                  selected for Q&amp;A
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearSelection}
                    className="px-2.5 py-1 rounded-md border border-black/20 bg-white hover:border-[#111113] text-[11px] transition cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={onAskSelectedDocuments}
                    className="px-3 py-1 rounded-md border border-[#111113] bg-[#0d74ff] hover:bg-[#005ce6] text-white text-[11px] font-medium transition cursor-pointer"
                  >
                    Ask Selected ({selectedDocuments.length}) →
                  </button>
                </div>
              </div>
            )}

            {filteredDocs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/25 p-10 text-center space-y-1">
                <div className="text-xs font-medium text-[#111113]">
                  {documents.length === 0
                    ? "Your ChromaDB vault is empty"
                    : "No matching volumes"}
                </div>
                <p className="text-[11px] text-black/50">
                  {documents.length === 0
                    ? "Drop a PDF, DOCX, TXT, or Markdown file on the left to build your vector index."
                    : "Try clearing the filter search above."}
                </p>
              </div>
            ) : (
              <div className="space-y-5 pr-3 pb-3">
                {filteredDocs.map((doc, idx) => {
                  const isChecked = selectedDocuments.includes(
                    doc.document_name
                  );
                  return (
                    <div key={doc.document_name} className="relative">
                      {/* Stepped Stacked White Paper Layers Behind Each Folio */}
                      <div className="folio-layer-2" />
                      <div className="folio-layer-1" />

                      <div className="folio-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Multi-Select Checkbox */}
                          <button
                            type="button"
                            onClick={() =>
                              onToggleSelectDocument(doc.document_name)
                            }
                            aria-label={`Select ${doc.document_name}`}
                            className={`w-5 h-5 rounded border-[1.5px] border-[#111113] flex items-center justify-center shrink-0 transition cursor-pointer ${
                              isChecked
                                ? "bg-[#0d74ff] text-white"
                                : "bg-white hover:bg-black/5"
                            }`}
                          >
                            {isChecked && (
                              <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                            )}
                          </button>

                          {/* Spine Format Badge */}
                          <div
                            className={`w-10 h-12 rounded-lg border-[1.5px] border-[#111113] ${
                              idx === 0
                                ? "bg-[#0d74ff] text-white"
                                : "bg-[#111113] text-white"
                            } flex flex-col items-center justify-center shrink-0`}
                          >
                            <span className="text-[9px] font-mono uppercase tracking-wider font-semibold">
                              {doc.file_type || "doc"}
                            </span>
                            <span className="w-4 h-[1px] bg-white/40 my-0.5" />
                            <span className="text-[8px] font-mono opacity-80">
                              VOL
                            </span>
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div
                              className="text-xs sm:text-sm font-medium text-[#111113] truncate select-text"
                              title={doc.document_name}
                            >
                              {doc.document_name}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-black/50">
                              <span className="px-1.5 py-0.5 rounded bg-black/[0.05] text-[#111113]">
                                {doc.chunk_count} chunks
                              </span>
                              <span>
                                sha256:{formatShortHash(doc.file_hash)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() =>
                              onAskAboutDocument(doc.document_name)
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#111113] bg-white hover:bg-[#0d74ff] hover:text-white text-xs font-medium transition cursor-pointer"
                          >
                            Ask →
                          </button>
                          {confirmDeleteName === doc.document_name ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isIndexing}
                                onClick={() => {
                                  setConfirmDeleteName(null);
                                  onDeleteDocument(doc.document_name);
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-[#111113] bg-[#111113] text-white text-xs font-medium hover:bg-red-600 hover:border-red-600 transition cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteName(null)}
                                className="px-2 py-1.5 rounded-lg border border-black/25 bg-white text-xs text-black/70 hover:border-[#111113] transition cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isIndexing}
                              onClick={() =>
                                setConfirmDeleteName(doc.document_name)
                              }
                              title="Delete volume and vector chunks"
                              className="px-2.5 py-1.5 rounded-lg border border-[#111113] bg-white hover:bg-[#111113] hover:text-white disabled:opacity-45 text-xs text-black/80 inline-flex items-center gap-1 transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
