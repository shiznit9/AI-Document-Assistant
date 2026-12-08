import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import MobiusRibbonCanvas from "./MobiusRibbonCanvas";

export default function HeroCyclorama({ inputRef, onSubmitQuery }) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const mouseTargetRef = useRef({ x: 0, y: 0 });
  const pulseTimerRef = useRef(null);

  const triggerPulse = () => {
    setIsPulsing(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setIsPulsing(false), 2400);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseTargetRef.current = {
      x: ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2,
      y: -((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2,
    };
  };

  const handleMouseLeave = () => {
    mouseTargetRef.current = { x: 0, y: 0 };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    triggerPulse();
    if (query.trim() && onSubmitQuery) {
      onSubmitQuery(query.trim());
    }
  };

  const handleQuickExplore = (sampleQuestion) => {
    setQuery(sampleQuestion);
    triggerPulse();
    inputRef?.current?.focus();
  };

  const isRibbonActive = isFocused || isPulsing || query.trim().length > 0;

  return (
    <section
      id="sec-hero"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-svh flex items-center bg-white overflow-hidden select-none pt-24 pb-10 px-7 sm:px-12 lg:px-16"
    >
      {/* Photographic Studio White Exposure Fade-In Overlay */}
      <div className="exposure-veil pointer-events-none absolute inset-0 bg-white z-30" />

      {/* 2-Column Split: Left Editorial & Prompt | Right Dedicated 3D Stage (Zero Overlap) */}
      <div className="relative z-20 max-w-6xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 items-center gap-8">
        {/* Left Column: Typography, Prompt Bar, Quick Prompts */}
        <div className="md:col-span-6 flex flex-col justify-center space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs sm:text-[13px] font-medium tracking-tight text-[#111113]">
              docmind
            </div>
            <h1 className="text-3xl sm:text-[44px] font-normal tracking-[-0.032em] text-[#111113] leading-[1.08]">
              Beyond Static Docs.
            </h1>
            <p className="text-xs sm:text-sm text-[#111113]/60 max-w-md pt-1 leading-relaxed">
              Ask questions across your uploaded PDFs, docs, and spreadsheets
              with verified page-level citations.
            </p>
          </div>

          {/* Prompt Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="augen-ask-pill rounded-full pl-4 pr-1.5 py-1.5 flex items-center gap-2 w-full max-w-md"
          >
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Ask across every uploaded document..."
              className="w-full bg-transparent text-xs sm:text-[13px] text-[#111113] placeholder-[#111113]/45 focus:outline-none select-text"
            />
            <button
              type="submit"
              title="Ask Assistant"
              className="w-7 h-7 rounded-full border border-[#0d74ff]/40 text-[#0d74ff] hover:bg-[#0d74ff] hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
            </button>
          </form>

          {/* 2 Clean Sample Prompt Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#111113]/45 mr-0.5">Try</span>
            <button
              type="button"
              onClick={() =>
                handleQuickExplore("Summarize attention-is-all-you-need.pdf")
              }
              className="explore-chip px-3 py-1 rounded-md cursor-pointer"
            >
              Summarize PDF
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickExplore("List key deliverables from Engineering Assignments")
              }
              className="explore-chip px-3 py-1 rounded-md cursor-pointer"
            >
              Key deliverables
            </button>
          </div>

          {/* Subtle Scroll Cue */}
          <div className="pt-2">
            <a
              href="#sec-overview"
              aria-label="Scroll to overview"
              className="inline-flex items-center justify-center w-4 h-6 rounded-full border border-black/15 text-[10px] text-black/45 hover:border-black/40 transition"
            >
              ↓
            </a>
          </div>
        </div>

        {/* Right Column: Dedicated 3D Möbius Strip Stage */}
        <div className="md:col-span-6 relative h-[300px] sm:h-[380px] md:h-[460px] w-full">
          <MobiusRibbonCanvas
            isActive={isRibbonActive}
            mouseTargetRef={mouseTargetRef}
          />
        </div>
      </div>
    </section>
  );
}
