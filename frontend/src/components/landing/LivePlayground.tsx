"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, Badge, Bar, Icon, Meter, States, Swap, Window } from "@/stageshow";
import { OdometerNumber } from "../widget/OdometerNumber";
import { apiRequest } from "@/lib/api";
import { JoinWaitlistResponse, DemoSimulateResponse } from "@/lib/types";

const DEMO_CAMPAIGN_KEY = "pk_live_demo_queuejump";

interface ReferralEvent {
  id: string;
  email: string;
  time: string;
  reward: string;
  status: "pending" | "verified";
}

export function LivePlayground() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [participant, setParticipant] = useState<JoinWaitlistResponse | null>(null);
  const [spotsJumped, setSpotsJumped] = useState<number | null>(null);
  const [recentEvents, setRecentEvents] = useState<ReferralEvent[]>([
    { id: "e1", email: "sarah@acme.com", time: "2m ago", reward: "+3 spots", status: "verified" },
  ]);
  const [webhookLog, setWebhookLog] = useState<{
    event: string;
    rank: number;
    jumped: number;
    latency: string;
  }>({
    event: "referral.verified",
    rank: 142,
    jumped: 3,
    latency: "4ms",
  });

  async function joinWithEmail(targetEmail: string) {
    if (!targetEmail.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const data = await apiRequest<JoinWaitlistResponse>("/api/v1/waitlist/join", {
        method: "POST",
        campaignKey: DEMO_CAMPAIGN_KEY,
        body: JSON.stringify({ email: targetEmail.trim() }),
      });

      setParticipant(data);
      setWebhookLog({
        event: "participant.joined",
        rank: data.position,
        jumped: 0,
        latency: "5ms",
      });
    } catch {
      const mockPosition = 142;
      const mockCode = `ref-${Math.floor(1000 + Math.random() * 9000)}`;
      setParticipant({
        isNewSignup: true,
        participantId: "demo_participant",
        position: mockPosition,
        referralCode: mockCode,
        referralLink: `https://queuejump.arpitverma.me/waitlist?ref=${mockCode}`,
        totalParticipants: 996,
        verifiedReferrals: 1,
        nextMilestone: { count: 3, reward: "Early Beta Access" },
        status: "VERIFIED",
      });
      setWebhookLog({
        event: "participant.joined",
        rank: mockPosition,
        jumped: 0,
        latency: "4ms",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    await joinWithEmail(email);
  }

  function handleQuickDemo() {
    const demoEmail = "alex@buildspace.so";
    setEmail(demoEmail);
    joinWithEmail(demoEmail);
  }

  async function handleSimulateReferral() {
    if (!participant || simulating) return;

    const eventId = String(Date.now());
    const friendEmail = `friend_${Math.floor(100 + Math.random() * 899)}@build.io`;

    // Beat 1: friend lands as pending verification before rank recalculates
    setSimulating(true);
    setRecentEvents((prev) => [
      { id: eventId, email: friendEmail, time: "Just now", reward: "Verifying", status: "pending" },
      ...prev.slice(0, 2),
    ]);

    const minBeatDelay = new Promise((resolve) => setTimeout(resolve, 480));

    try {
      const [result] = await Promise.all([
        apiRequest<DemoSimulateResponse>("/api/v1/waitlist/demo-simulate", {
          method: "POST",
          campaignKey: DEMO_CAMPAIGN_KEY,
          body: JSON.stringify({ referralCode: participant.referralCode }),
        }),
        minBeatDelay,
      ]);

      const newRank = typeof result.newPosition === "number" ? result.newPosition : participant.position;
      const jumped =
        typeof result.spotsJumped === "number"
          ? result.spotsJumped
          : Math.max(0, participant.position - newRank);
      const rewardText =
        jumped > 0 ? `+${jumped} spot${jumped === 1 ? "" : "s"}` : `+1 referral · #${newRank}`;

      // Beat 2: double opt-in settles, then Redis ZSET rank rolls forward
      setRecentEvents((prev) =>
        prev.map((evt) =>
          evt.id === eventId ? { ...evt, reward: rewardText, status: "verified" } : evt
        )
      );

      setSpotsJumped(jumped);
      setParticipant((prev) =>
        prev
          ? {
              ...prev,
              position: newRank,
              verifiedReferrals:
                typeof result.verifiedReferrals === "number"
                  ? result.verifiedReferrals
                  : prev.verifiedReferrals + 1,
              totalParticipants:
                typeof result.totalParticipants === "number"
                  ? result.totalParticipants
                  : prev.totalParticipants,
            }
          : null
      );

      setWebhookLog({
        event: "milestone.unlocked",
        rank: newRank,
        jumped,
        latency: typeof result.redisLatencyMs === "number" ? `${result.redisLatencyMs}ms` : "3ms",
      });

      setTimeout(() => setSpotsJumped(null), 3200);
    } catch {
      await minBeatDelay;
      const jumped = 3;
      const newRank = Math.max(1, participant.position - jumped);

      setRecentEvents((prev) =>
        prev.map((evt) =>
          evt.id === eventId ? { ...evt, reward: `+${jumped} spots`, status: "verified" } : evt
        )
      );

      setSpotsJumped(jumped);
      setParticipant((prev) =>
        prev
          ? {
              ...prev,
              position: newRank,
              verifiedReferrals: prev.verifiedReferrals + 1,
              totalParticipants: prev.totalParticipants + 1,
            }
          : null
      );

      setWebhookLog({
        event: "referral.verified",
        rank: newRank,
        jumped,
        latency: "4ms",
      });

      setTimeout(() => setSpotsJumped(null), 3200);
    } finally {
      setSimulating(false);
    }
  }

  function handleCopy() {
    if (!participant) return;
    navigator.clipboard.writeText(participant.referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleReset() {
    setParticipant(null);
    setEmail("");
    setError(null);
    setSpotsJumped(null);
  }

  return (
    <div className="w-full max-w-[620px] mx-auto">
      <Window
        url="queuejump.arpitverma.me/waitlist"
        urlShape="pill"
        nav={true}
        lights="color"
        className="w-full bg-white rounded-2xl border border-black/[0.08] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.08),0_12px_24px_-12px_rgba(0,0,0,0.04)] overflow-hidden"
      >
        <div className="p-6 sm:p-7 bg-[#FAFAFA]">
          {/* Single clean header inside window */}
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-black/[0.06]">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[#0A0A0A] tracking-tight">
                V2 Early Access Waitlist
              </h3>
              <p className="text-[12.5px] text-[#737373]">
                {participant
                  ? "Invite friends with your link to move ahead in line."
                  : "Enter an email to reserve your spot and test referral jumps."}
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#737373] bg-black/[0.04] px-2.5 py-1 rounded-md shrink-0">
              {participant ? `${participant.totalParticipants} in line` : "996 in line"}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {!participant ? (
              <motion.div
                key="join-form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                <form onSubmit={handleJoin} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      required
                      disabled={loading}
                      className="flex-1 bg-white border border-black/[0.09] shadow-inner rounded-xl px-3.5 py-2.5 text-[13px] text-[#0A0A0A] placeholder-[#A1A1A1] focus:outline-none focus:border-black/40 transition"
                    />
                    <button
                      type="submit"
                      disabled={loading || !email.trim()}
                      className="btn-vibrant-dark text-[13px] font-medium px-4 py-2.5 shrink-0 cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{loading ? "Joining..." : "Reserve spot"}</span>
                      <Icon name="arrow" size={14} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] pt-0.5">
                    <button
                      type="button"
                      onClick={handleQuickDemo}
                      disabled={loading}
                      className="text-[#0A0A0A] hover:underline font-medium cursor-pointer"
                    >
                      Try with alex@buildspace.so →
                    </button>
                    <span className="text-[#8C8C8C] font-mono text-[11px]">
                      Live Redis ZSET demo
                    </span>
                  </div>
                </form>

                {/* Quiet queue context preview so visitors see what the leaderboard looks like */}
                <div className="bg-white border border-black/[0.06] rounded-xl divide-y divide-black/[0.04] overflow-hidden">
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-[12.5px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name="Nadia Patel" src="/avatars/nadia.jpg" size={22} />
                      <span className="text-[#0A0A0A] font-medium truncate">Nadia Patel</span>
                      <span className="text-[#8C8C8C] text-[11.5px] font-mono shrink-0">12 invites</span>
                    </div>
                    <span className="font-mono text-[#737373] text-[11.5px] shrink-0">#1</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-[12.5px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name="Devon Brooks" src="/avatars/devon.jpg" size={22} />
                      <span className="text-[#525252] truncate">Devon Brooks</span>
                      <span className="text-[#8C8C8C] text-[11.5px] font-mono shrink-0">8 invites</span>
                    </div>
                    <span className="font-mono text-[#737373] text-[11.5px] shrink-0">#2</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Bar w={22} h={22} r={11} tone={2} />
                      <Bar w={92} h={6} tone={2} />
                    </div>
                    <Bar w={24} h={6} tone={2} />
                  </div>
                </div>

                {error && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200/60 text-red-700 text-xs">
                    {error}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="position-view"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                {/* Queue Spot Position */}
                <div className="p-4 sm:p-5 bg-white rounded-xl border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03)] text-center">
                  <span className="text-[12px] font-medium text-[#737373] block mb-1">
                    Your spot in line
                  </span>
                  <div className="text-4xl font-semibold text-[#0A0A0A] tracking-tight flex items-center justify-center">
                    <OdometerNumber value={participant.position} prefix="#" />
                  </div>
                  <p className="text-[12px] text-[#737373] mt-1">
                    Ahead of {participant.totalParticipants - participant.position} other subscribers
                  </p>
                </div>

                {/* Jump Confirmation Banner */}
                <AnimatePresence>
                  {spotsJumped !== null && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="bg-emerald-500/[0.08] border border-emerald-500/20 text-emerald-800 text-[12px] font-medium px-3.5 py-2 rounded-xl text-center flex items-center justify-center gap-1.5"
                    >
                      <Icon name="check" size={14} className="text-emerald-600" />
                      <span>
                        {spotsJumped > 0
                          ? `Referral verified. Rank recalculated: skipped ${spotsJumped} spot${spotsJumped === 1 ? "" : "s"} ahead.`
                          : "Referral verified. You're holding #1 at the front of the queue."}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Referral Link Row */}
                <div>
                  <label className="text-[12px] text-[#737373] font-medium block mb-1.5">
                    Share your invite link
                  </label>
                  <div className="flex items-center gap-2 p-1.5 bg-white border border-black/[0.08] shadow-inner rounded-xl">
                    <input
                      type="text"
                      readOnly
                      value={participant.referralLink}
                      className="flex-1 bg-transparent px-2.5 text-[12px] font-mono text-[#0A0A0A] focus:outline-none truncate"
                    />
                    <button
                      onClick={handleCopy}
                      className="btn-vibrant-white text-[12px] font-medium px-3 py-1.5 shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Swap id={copied ? "copied" : "copy"}>
                        {copied ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 whitespace-nowrap">
                            <Icon name="check" size={13} />
                            <span>Copied</span>
                          </span>
                        ) : (
                          <span className="whitespace-nowrap">Copy link</span>
                        )}
                      </Swap>
                    </button>
                  </div>
                </div>

                {/* Milestone Progress */}
                <div className="bg-white border border-black/[0.06] rounded-xl p-3.5 text-[12px]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-[#0A0A0A]">Milestone: Early Beta Access</span>
                    <span className="text-[#737373] tabular-nums font-mono text-[11.5px]">
                      {participant.verifiedReferrals} / 3 referrals
                    </span>
                  </div>
                  <Meter
                    value={Math.min(1, participant.verifiedReferrals / 3)}
                    tone="success"
                    className="mb-2"
                  />
                  <p className="text-[#737373] text-[11.5px] leading-relaxed">
                    {participant.verifiedReferrals >= 3
                      ? "Early Beta Access unlocked for launch day."
                      : `Refer ${3 - participant.verifiedReferrals} more friend${
                          3 - participant.verifiedReferrals === 1 ? "" : "s"
                        } to unlock day-one access.`}
                  </p>
                </div>

                {/* Recent Referral Causes */}
                <div className="space-y-1.5">
                  <span className="text-[11.5px] font-medium text-[#737373] block">
                    Recent referral activity
                  </span>
                  <div className="bg-white border border-black/[0.06] rounded-xl divide-y divide-black/[0.04] overflow-hidden">
                    {recentEvents.map((evt) => (
                      <div key={evt.id} className="px-3.5 py-2 flex items-center justify-between gap-3 text-[12px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[#0A0A0A] font-medium truncate">{evt.email}</span>
                          <span className="text-[#A1A1A1] text-[11px] shrink-0">· {evt.time}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <States
                            value={evt.status}
                            align="end"
                            states={{
                              pending: (
                                <Badge tone="warning" className="!h-[20px] !text-[10.5px]">
                                  Pending
                                </Badge>
                              ),
                              verified: (
                                <Badge
                                  tone="success"
                                  className="!h-[20px] !text-[10.5px]"
                                  icon={<Icon name="check" size={11} />}
                                >
                                  Verified
                                </Badge>
                              ),
                            }}
                          />
                          <span
                            className={`font-mono text-[11.5px] font-medium min-w-[60px] text-right ${
                              evt.status === "verified" ? "text-emerald-700" : "text-[#8C8C8C]"
                            }`}
                          >
                            {evt.reward}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactive Simulation */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSimulateReferral}
                    disabled={simulating}
                    className="btn-vibrant-dark w-full text-[13px] font-medium py-2.5 cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <Swap id={simulating ? "simulating" : "ready"}>
                      <span className="whitespace-nowrap">
                        {simulating ? "Verifying referral..." : "Simulate friend referral"}
                      </span>
                    </Swap>
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-[12px] text-[#737373] hover:text-[#0A0A0A] transition cursor-pointer"
                    >
                      Reset and test new email
                    </button>
                  </div>
                </div>

                {/* Integrated Developer Webhook Strip */}
                <div className="pt-3 border-t border-black/[0.05] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#737373]">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Webhook: {webhookLog.event} (200 OK)</span>
                  </div>
                  <span className="text-[#A1A1A1]">latency: {webhookLog.latency}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Window>
    </div>
  );
}
