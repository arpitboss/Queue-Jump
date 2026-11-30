"use client";

import { useEffect, useState } from "react";
import { Code, Icon, Swap, Window, useReducedMotion, type CodeLine } from "@/stageshow";
import "./how.css";

interface StepSpec {
  id: string;
  num: string;
  file: string;
  title: string;
  desc: string;
  lines: (CodeLine | string)[];
  raw: string;
}

const STEPS: StepSpec[] = [
  {
    id: "campaign",
    num: "01",
    file: "create.ts",
    title: "Create your campaign",
    desc: "Set your waitlist name, spots jumped per verified invite, and milestone rewards.",
    lines: [
      `// POST /api/v1/campaigns`,
      `const campaign = await fetch("/api/v1/campaigns", {`,
      `  method: "POST",`,
      `  body: JSON.stringify({`,
      `    name: "V2 Early Access",`,
      { text: `    referralBonusSec: 3,`, kind: "add" },
      { text: `    requireEmailVerification: true,`, kind: "add" },
      `    milestones: [`,
      `      { count: 3, reward: "early_beta" },`,
      `    ],`,
      `  }),`,
      `});`,
    ],
    raw: `const campaign = await fetch("https://queuejump.arpitverma.me/api/v1/campaigns", {
  method: "POST",
  headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "V2 Early Access",
    referralBonusSec: 3,
    requireEmailVerification: true,
    milestones: [{ count: 3, reward: "early_beta" }],
  }),
});`,
  },
  {
    id: "embed",
    num: "02",
    file: "embed.html",
    title: "Add the embed or call the API",
    desc: "Drop two lines of HTML onto Webflow, Framer, or Next.js—or post directly to our REST API.",
    lines: [
      `<!-- Drop into Framer, Webflow, or Next.js -->`,
      `<main class="waitlist-section">`,
      { text: `  <div`, kind: "add" },
      { text: `    id="queuejump"`, kind: "add" },
      { text: `    data-key="pk_live_9k3mF2x"`, kind: "add" },
      { text: `  ></div>`, kind: "add" },
      { text: `  <script`, kind: "add" },
      { text: `    src="https://queuejump.arpitverma.me/widget.js"`, kind: "add" },
      { text: `    async`, kind: "add" },
      { text: `  ></script>`, kind: "add" },
      `</main>`,
    ],
    raw: `<div id="queuejump" data-key="pk_live_9k3mF2x"></div>
<script src="https://queuejump.arpitverma.me/widget.js" async></script>`,
  },
  {
    id: "share",
    num: "03",
    file: "join.ts",
    title: "Subscribers share and climb",
    desc: "New signups get their live Redis rank and personal invite link; verified referrals credit automatically.",
    lines: [
      `// POST /api/v1/waitlist/join`,
      `const res = await fetch("/api/v1/waitlist/join", {`,
      `  method: "POST",`,
      `  headers: { "X-Campaign-Key": "pk_live_9k3mF2x" },`,
      `  body: JSON.stringify({`,
      `    email: "alex@buildspace.so",`,
      `    referralCode: "nadia-4x",`,
      `  }),`,
      `});`,
      { text: `// -> { position: 142, verifiedReferrals: 1 }`, kind: "add" },
    ],
    raw: `const res = await fetch("https://queuejump.arpitverma.me/api/v1/waitlist/join", {
  method: "POST",
  headers: { "X-Campaign-Key": "pk_live_9k3mF2x", "Content-Type": "application/json" },
  body: JSON.stringify({ email: "alex@buildspace.so", referralCode: "nadia-4x" }),
});`,
  },
];

export function HowItWorks() {
  const reduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [visibleLines, setVisibleLines] = useState<number>(STEPS[0].lines.length);

  const active = STEPS[activeIndex] ?? STEPS[0];

  // Auto-cycle steps 01 -> 02 -> 03 -> 01 unless paused on hover
  useEffect(() => {
    if (reduced || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STEPS.length);
      setCopied(false);
    }, 4400);
    return () => clearInterval(timer);
  }, [reduced, paused]);

  // Stream code lines smoothly when step changes
  useEffect(() => {
    if (reduced) {
      setVisibleLines(active.lines.length);
      return;
    }
    setVisibleLines(3);
    let current = 3;
    const stepTimer = setInterval(() => {
      current += 1;
      setVisibleLines(current);
      if (current >= active.lines.length) {
        clearInterval(stepTimer);
      }
    }, 55);
    return () => clearInterval(stepTimer);
  }, [activeIndex, active.lines.length, reduced]);

  const handleSelect = (i: number) => {
    setActiveIndex(i);
    setCopied(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(active.raw);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="how-it-works"
      className="qj-how py-20 md:py-28 border-t border-black/[0.06] bg-white"
      data-paused={paused || undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Auto-cycling 3-step setup */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#737373] mb-2.5 font-medium">
                Integration
              </p>
              <h2 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-[1.15] text-[#0A0A0A] mb-2.5">
                Up and running in 3 steps
              </h2>
              <p className="text-[14.5px] text-[#737373] leading-relaxed">
                Create your campaign, embed two lines of HTML, and turn every new signup into a referral engine.
              </p>
            </div>

            <div className="space-y-1.5" role="tablist" aria-label="Setup steps">
              {STEPS.map((step, i) => {
                const isActive = i === activeIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-active={isActive || undefined}
                    onClick={() => handleSelect(i)}
                    className="qj-step flex gap-3.5 items-start"
                  >
                    <span className="qj-step-num mt-0.5 shrink-0 w-5">{step.num}</span>
                    <div>
                      <h3 className="text-[14.5px] font-semibold text-[#0A0A0A] leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[13px] text-[#737373] mt-1 leading-relaxed">{step.desc}</p>
                    </div>
                    {isActive && !reduced && <span key={activeIndex} className="qj-step-progress" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Stageshow Dark Code Window */}
          <div className="lg:col-span-7">
            <Window
              className="qj-code-window"
              lead={
                <div className="qj-tabs">
                  {STEPS.map((step, i) => (
                    <button
                      key={step.id}
                      type="button"
                      data-active={i === activeIndex || undefined}
                      onClick={() => handleSelect(i)}
                      className="qj-tab"
                    >
                      {step.file}
                    </button>
                  ))}
                </div>
              }
              toolbar={
                <button
                  type="button"
                  onClick={handleCopy}
                  data-copied={copied || undefined}
                  className="qj-copy-btn"
                  aria-label="Copy code snippet"
                >
                  <Swap id={copied ? "copied" : "copy"}>
                    {copied ? (
                      <span className="qj-inline-label">
                        <Icon name="check" size={13} />
                        <span>Copied</span>
                      </span>
                    ) : (
                      <span className="qj-inline-label">Copy</span>
                    )}
                  </Swap>
                </button>
              }
            >
              <div className="qj-code-body">
                <Code key={active.id} lines={active.lines} count={visibleLines} />
              </div>
            </Window>
          </div>
        </div>
      </div>
    </section>
  );
}
