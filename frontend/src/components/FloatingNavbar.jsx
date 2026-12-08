export default function FloatingNavbar({
  activeTab = "home",
  onNavigate,
}) {
  return (
    <header className="fixed top-5 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <nav
        aria-label="Primary"
        className="augen-pill-nav pointer-events-auto rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-xs sm:text-[13px] font-normal text-[#111113]"
      >
        <button
          type="button"
          onClick={() => onNavigate?.("home")}
          aria-label="docmind home"
          title="Return to Landing Page"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#111113] hover:bg-white/60 transition cursor-pointer"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
          </svg>
        </button>

        <div className="h-3.5 w-[1px] bg-black/10" />

        <button
          type="button"
          onClick={() => onNavigate?.("chat")}
          className={`px-3 py-1 rounded-lg transition cursor-pointer ${
            activeTab === "chat"
              ? "bg-white text-[#111113] shadow-sm border border-black/10 font-medium"
              : "text-[#111113]/70 hover:text-[#111113] hover:bg-white/50"
          }`}
        >
          Chat
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.("documents")}
          className={`px-3 py-1 rounded-lg transition cursor-pointer ${
            activeTab === "documents"
              ? "bg-white text-[#111113] shadow-sm border border-black/10 font-medium"
              : "text-[#111113]/70 hover:text-[#111113] hover:bg-white/50"
          }`}
        >
          Documents
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.("status")}
          className={`px-3 py-1 rounded-lg transition cursor-pointer ${
            activeTab === "status"
              ? "bg-white text-[#111113] shadow-sm border border-black/10 font-medium"
              : "text-[#111113]/70 hover:text-[#111113] hover:bg-white/50"
          }`}
        >
          Status
        </button>
      </nav>
    </header>
  );
}
