"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Avatar,
  Badge,
  Bar,
  Connector,
  Count,
  Icon,
  Meter,
  Stage,
  States,
  Swap,
  Text,
  Window,
  useReducedMotion,
  type Act,
  type Layout,
  type Rect,
} from "@/stageshow";
import "./bento.css";

type Beat = { on: boolean };
const before: Beat = { on: false };
const after: Beat = { on: true };

// Continuous calm loop: arrive -> hold payoff for ~2.6s -> clean reset -> breathe
function loopScript(leadMs: number, holdMs = 2600, restMs = 950) {
  return async (a: Act<Beat>) => {
    await a.wait(leadMs);
    await a.set({ on: true });
    await a.wait(holdMs);
    await a.set({ on: false });
    await a.wait(restMs);
  };
}

function usePictureWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(1, node.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function Tile({
  area,
  title,
  children,
  picture,
}: {
  area: string;
  title: ReactNode;
  children?: ReactNode;
  picture?: ReactNode;
}) {
  return (
    <section className={`qj-tile qj-tile--${area}`} data-crop="">
      {title ? (
        <p className="qj-copy">
          {title} {children}
        </p>
      ) : (
        children
      )}
      {picture}
    </section>
  );
}

/* ---------------- Tile 1: Hero Leaderboard Window ---------------- */

function InviteSlip() {
  return (
    <span className="qj-slip" aria-hidden="true">
      <Bar w={12} h={3} r={1.5} tone={4} />
      <Bar w={14} h={2} r={1} tone={3} />
      <Bar w={10} h={2} r={1} tone={3} />
      <Bar w={13} h={2} r={1} tone={3} />
    </span>
  );
}

function LeaderboardScene({ on, layout }: { on: boolean; layout: Layout }) {
  const wide = layout === "wide";

  const list = (
    <div className="qj-ledger">
      {/* Row 0: Fixed #1 leader */}
      <div className="qj-row">
        <Avatar name="Nadia Patel" src="/avatars/nadia.jpg" size={26} />
        <Text className="qj-row-name qj-row-name--muted">Nadia Patel</Text>
        <span className="qj-slot">
          <span className="qj-pill" data-tone="neutral">
            Verified
          </span>
        </span>
        <span className="qj-row-rank qj-row-rank--muted">#1</span>
        <span className="qj-row-rest">
          <Avatar plain size={20} />
          <Bar w={58} h={6} tone={2} />
        </span>
      </div>

      {/* Row 1: Devon starts #2, shifts to #3 when Alex jumps past */}
      <div className="qj-row qj-row--demote" data-on={on || undefined}>
        <Avatar name="Devon Brooks" src="/avatars/devon.jpg" size={26} />
        <Text className="qj-row-name qj-row-name--muted">Devon Brooks</Text>
        <span className="qj-slot">
          <span className="qj-pill" data-tone="neutral">
            Verified
          </span>
        </span>
        <span className="qj-row-rank qj-row-rank--muted">
          <Count value={on ? 3 : 2} format={(n) => `#${Math.round(n)}`} duration={650} />
        </span>
        <span className="qj-row-rest">
          <Avatar plain size={20} />
          <Bar w={52} h={6} tone={2} />
        </span>
      </div>

      {/* Row 2: Alex starts #14 Pending, verifies and physically leaps to #2 */}
      <div className="qj-row qj-row--promote" data-on={on || undefined}>
        <Avatar name="Alex Rivera" src="/avatars/alex.jpg" size={26} tone="accent" />
        <Text className="qj-row-name">Alex Rivera</Text>
        <span className="qj-slot" data-on={on || undefined}>
          <States
            value={on ? "verified" : "pending"}
            align={wide ? "start" : "end"}
            states={{
              pending: (
                <Badge tone="warning" className="qj-pill">
                  Pending
                </Badge>
              ),
              verified: (
                <Badge tone="success" className="qj-pill" icon={<Icon name="check" size={12} />}>
                  Verified
                </Badge>
              ),
            }}
          />
          <InviteSlip />
        </span>
        <span className="qj-row-rank">
          <Count value={on ? 2 : 14} format={(n) => `#${Math.round(n)}`} duration={750} />
        </span>
        <span className="qj-row-rest">
          <Avatar plain size={20} />
          <Bar w={64} h={6} tone={2} />
        </span>
      </div>

      {/* Rows 3 & 4: Filler rows below for context */}
      {[
        { nameBar: 84, rankBar: 26, restBar: 58 },
        { nameBar: 68, rankBar: 24, restBar: 46 },
      ].map((row, i) => (
        <div key={i} className="qj-row">
          <Bar w={26} h={26} r={13} tone={2} />
          <Bar w={row.nameBar} h={6} tone={3} />
          <span className="qj-slot">
            <Bar w={66} h={22} r={11} tone={1} />
          </span>
          <Bar w={row.rankBar} h={6} tone={3} className="justify-self-end" />
          <span className="qj-row-rest">
            <Bar w={20} h={20} r={10} tone={2} />
            <Bar w={row.restBar} h={6} tone={2} />
          </span>
        </div>
      ))}
    </div>
  );

  const toolbar = (
    <span className="qj-tools">
      <Bar w={54} h={24} r={7} tone={2} />
      <Bar w={24} h={24} r={7} tone={2} />
    </span>
  );

  if (!wide) {
    return (
      <Window title="Leaderboard" className="qj-window qj-window--compact" body={{ "data-crop": "" }}>
        {list}
      </Window>
    );
  }

  return (
    <Window
      className="qj-window"
      body={{ "data-crop": "" }}
      title="Leaderboard"
      toolbar={toolbar}
      sidebarWidth={154}
      sidebar={
        <nav className="qj-side">
          <span className="qj-logo" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="12" height="12" fill="none">
              <path
                d="M4 8.5C4 5.5 6.5 3 9.5 3C13.5 3 17 6.5 17 10.5C17 14 14.5 16.5 11 16.5C6.5 16.5 4 12.5 4 8.5Z"
                fill="currentColor"
              />
            </svg>
          </span>
          {[52, 72, 46, 60].map((w, i) => (
            <span key={i} className="qj-nav" data-active={i === 1 || undefined}>
              <Bar w={12} h={12} r={3} tone={i === 1 ? 4 : 2} />
              <Bar w={w} h={6} tone={i === 1 ? 4 : 2} />
            </span>
          ))}
        </nav>
      }
    >
      {list}
    </Window>
  );
}

function HeroLeaderboardTile() {
  const [picture, width] = usePictureWidth();
  return (
    <Tile
      area="hero"
      title={<b>Live rank recalculation.</b>}
      picture={
        <div ref={picture} className="qj-picture qj-picture--hero">
          <Stage<Beat>
            width={width}
            height={width < 600 ? 292 : 284}
            initial={before}
            poster={after}
            play="loop"
            script={loopScript(750, 2800, 1000)}
            className="qj-stage"
          >
            {(s) => <LeaderboardScene on={s.on} layout={width < 600 ? "compact" : "wide"} />}
          </Stage>
        </div>
      }
    >
      Every verified invite moves your supporter up the line automatically.
    </Tile>
  );
}

/* ---------------- Tile 2: Dark Stat Tile (Caused SQL -> Redis comparison loop) ---------------- */

function SpeedStatTile() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [fast, setFast] = useState(true);

  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!timer) {
            timer = setInterval(() => setFast((v) => !v), 3200);
          }
        } else if (timer) {
          clearInterval(timer);
          timer = null;
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [reduced]);

  const showFast = reduced || fast;

  return (
    <Tile area="stat" title={null}>
      <div ref={ref} className="qj-stat">
        <span className="qj-stat-lead">
          <span>Rank lookup</span>
          <span className="qj-stat-badge" data-fast={showFast || undefined}>
            {showFast ? "Redis ZRANK" : "SQL COUNT(*)"}
          </span>
        </span>
        <span className="qj-stat-number">
          <Count
            value={showFast ? 4 : 48}
            format={(n) => `${Math.round(n)} ms`}
            duration={900}
          />
        </span>
        <span className="qj-stat-label">
          O(log N) sorted-set ranking instead of expensive SQL table scans.
        </span>
      </div>
    </Tile>
  );
}

/* ---------------- Tile 3: Drop-in Embed Object ---------------- */

function EmbedObjectTile() {
  return (
    <Tile
      area="card"
      title={<b>Two lines to embed.</b>}
      picture={
        <div className="qj-picture qj-picture--small">
          <Stage<Beat>
            width={360}
            height={214}
            initial={before}
            poster={after}
            play="loop"
            script={loopScript(950, 2600, 1000)}
            className="qj-stage"
          >
            {(s) => (
              <div className="qj-embed-card" data-on={s.on || undefined}>
                <div className="qj-embed-head">
                  <span className="qj-embed-brand">
                    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path
                        d="M4 8.5C4 5.5 6.5 3 9.5 3C13.5 3 17 6.5 17 10.5C17 14 14.5 16.5 11 16.5C6.5 16.5 4 12.5 4 8.5Z"
                        fill="#10B981"
                        fillOpacity="0.25"
                      />
                      <path d="M3.5 8C3.5 5.5 5.5 3.5 8 3.5" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                    <span>Early Access</span>
                  </span>
                  <Bar w={42} h={16} r={8} tone={2} />
                </div>

                <div className="qj-embed-spot">
                  <span className="qj-embed-rank">#142</span>
                  <span className="qj-embed-sub">in line · 1 invite</span>
                </div>

                <Meter value={s.on ? 0.68 : 0.36} tone="success" />

                <div className="qj-embed-field">
                  <Bar w={118} h={6} tone={3} />
                  <span className="qj-embed-copy" data-on={s.on || undefined}>
                    <Swap id={s.on ? "copied" : "copy"}>
                      {s.on ? (
                        <span className="qj-embed-copy-inner">
                          <Icon name="check" size={10} />
                          <span>Copied</span>
                        </span>
                      ) : (
                        <span>Copy</span>
                      )}
                    </Swap>
                  </span>
                </div>

                <div className="qj-embed-foot">
                  <Bar w={78} h={5} tone={2} />
                  <Bar w={42} h={5} tone={1} />
                </div>
              </div>
            )}
          </Stage>
        </div>
      }
    >
      Drop the hosted waitlist widget onto Framer, Webflow, or Next.js.
    </Tile>
  );
}

/* ---------------- Tile 4: Milestone Component Close-up ---------------- */

function MilestonesTile() {
  const [picture, width] = usePictureWidth();
  return (
    <Tile
      area="approve"
      title={<b>Automated milestones.</b>}
      picture={
        <div ref={picture} className="qj-picture qj-picture--aligned">
          <Stage<Beat>
            width={width}
            height={206}
            initial={before}
            poster={after}
            play="loop"
            script={loopScript(1150, 2600, 1000)}
            className="qj-stage"
          >
            {(s) => (
              <div className="qj-milestone">
                <div className="qj-milestone-who">
                  <Avatar name="Maya Lin" src="/avatars/maya.jpg" size={36} tone="accent" />
                  <span className="qj-milestone-text">
                    <Text className="qj-milestone-name">Maya Lin</Text>
                    <Text className="qj-milestone-what">Priority Beta · #2</Text>
                  </span>
                  <span className="qj-milestone-count">
                    <Count value={s.on ? 3 : 2} format={(n) => `${Math.round(n)}/3`} duration={600} />
                  </span>
                </div>

                <div className="qj-milestone-actions">
                  <span className="qj-btn">Profile</span>
                  <span className="qj-btn qj-btn--primary" data-on={s.on || undefined}>
                    <Swap id={s.on ? "admitted" : "admit"}>
                      {s.on ? (
                        <span className="qj-inline-label">
                          <Icon name="check" size={14} />
                          <span>Admitted</span>
                        </span>
                      ) : (
                        <span className="qj-inline-label">Admit</span>
                      )}
                    </Swap>
                  </span>
                </div>

                <div className="qj-milestone-progress">
                  <Bar w={92} h={6} tone={3} />
                  <Meter value={s.on ? 1 : 0.66} tone="success" className="qj-meter" />
                </div>
              </div>
            )}
          </Stage>
        </div>
      }
    >
      Unlock beta waves, secret codes, or roles when invite goals land.
    </Tile>
  );
}

/* ---------------- Tile 5: Signed Webhooks Connector Diagram ---------------- */

const WEBHOOK_EVENTS = [
  { id: "join", label: "Joined", icon: "user" as const },
  { id: "verify", label: "Verified", icon: "check" as const },
  { id: "unlock", label: "Unlocked", icon: "send" as const },
];

function WebhooksTile() {
  const [picture, width] = usePictureWidth();
  return (
    <Tile
      area="code"
      title={<b>Signed webhooks.</b>}
      picture={
        <div ref={picture} className="qj-picture qj-picture--aligned">
          <Stage<Beat>
            width={width}
            height={206}
            initial={before}
            poster={after}
            play="loop"
            script={loopScript(1350, 2600, 1000)}
            className="qj-stage"
          >
            {(s, rect) => {
              const right = (r: Rect) => ({ x: r.x + r.width, y: r.y + r.height / 2 });
              const left = (r: Rect) => ({ x: r.x, y: r.y + r.height / 2 });
              const to = rect("endpoint");
              return (
                <>
                  <div className="qj-events">
                    {WEBHOOK_EVENTS.map((ev) => (
                      <span key={ev.id} className="qj-event" data-target={`ev-${ev.id}`}>
                        <Icon name={ev.icon} size={14} className="qj-event-icon" />
                        <Text>{ev.label}</Text>
                      </span>
                    ))}
                  </div>

                  <span className="qj-endpoint" data-target="endpoint" data-on={s.on || undefined}>
                    <span className="qj-endpoint-method">POST /hook</span>
                    <Text>200 OK</Text>
                  </span>

                  {to &&
                    WEBHOOK_EVENTS.map((ev, i) => {
                      const from = rect(`ev-${ev.id}`);
                      return from ? (
                        <Connector
                          key={ev.id}
                          from={right(from)}
                          to={left(to)}
                          route="step"
                          show={s.on}
                          className={`qj-line qj-line--${i}`}
                        />
                      ) : null;
                    })}
                </>
              );
            }}
          </Stage>
        </div>
      }
    >
      HMAC-verified events stream straight to your backend or Resend.
    </Tile>
  );
}

/* ---------------- Section Export ---------------- */

export function BentoGrid() {
  return (
    <section id="features" className="py-20 md:py-28 bg-white border-t border-black/[0.06]">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6">
        <div className="mb-12">
          <p className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#737373] mb-2.5 font-medium">
            Platform Capabilities
          </p>
          <h2 className="text-[28px] sm:text-[34px] font-semibold text-[#0A0A0A] tracking-[-0.03em] leading-[1.15]">
            Everything needed to run referral waitlists
          </h2>
          <p className="text-[14.5px] text-[#737373] mt-2 max-w-xl leading-relaxed">
            Real-time queue jumping, automated milestone tiers, and signed webhooks built for product launches.
          </p>
        </div>

        <div className="qj-bento">
          <div className="qj-grid">
            <HeroLeaderboardTile />
            <SpeedStatTile />
            <EmbedObjectTile />
            <MilestonesTile />
            <WebhooksTile />
          </div>
        </div>
      </div>
    </section>
  );
}
