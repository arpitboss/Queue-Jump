"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Badge, Icon, Meter, States, Swap } from "@/stageshow";
import { OdometerNumber } from "@/components/widget/OdometerNumber";
import { apiRequest } from "@/lib/api";
import { JoinWaitlistResponse } from "@/lib/types";

function EmbedContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const publicKey = (params.publicKey as string) || "";
  const referralCodeParam = searchParams.get("ref");
  const themeParam = searchParams.get("theme") || "dark";
  const isDark = themeParam === "dark";

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [participant, setParticipant] = useState<JoinWaitlistResponse | null>(null);

  // Auto-update page when email is verified in another tab/device
  useEffect(() => {
    if (!participant || participant.status !== "PENDING" || !publicKey) return;

    let active = true;
    const pollInterval = setInterval(async () => {
      try {
        const res = await apiRequest<{ status: string; position: number; totalParticipants: number }>(
          `/api/v1/waitlist/status/${participant.referralCode}`,
          { campaignKey: publicKey }
        );
        if (active && res.status === "VERIFIED") {
          setParticipant((prev) =>
            prev
              ? {
                  ...prev,
                  status: "VERIFIED",
                  position: res.position,
                  totalParticipants: res.totalParticipants ?? prev.totalParticipants,
                }
              : null
          );
        }
      } catch {
        // Silently continue polling
      }
    }, 2500);

    return () => {
      active = false;
      clearInterval(pollInterval);
    };
  }, [participant?.status, participant?.referralCode, publicKey]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !publicKey) return;

    setLoading(true);
    setError(null);

    try {
      const data = await apiRequest<JoinWaitlistResponse>("/api/v1/waitlist/join", {
        method: "POST",
        campaignKey: publicKey,
        body: JSON.stringify({
          email: email.trim(),
          referralCode: referralCodeParam,
          originUrl: typeof window !== "undefined" ? window.location.href.split("?")[0] : undefined,
        }),
      });

      setParticipant(data);
    } catch (err: any) {
      setError(err.message || "Could not reserve spot. Please verify your email.");
    } finally {
      setLoading(false);
    }
  }

  function copyReferral() {
    if (!participant) return;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(participant.referralLink)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          fallbackCopy(participant.referralLink);
        });
    } else {
      fallbackCopy(participant.referralLink);
    }
  }

  function fallbackCopy(text: string) {
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    try {
      document.execCommand("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy your referral link:", text);
    }
    document.body.removeChild(el);
  }

  const aheadCount = participant
    ? Math.max(0, participant.totalParticipants - participant.position)
    : 0;

  return (
    <div
      style={{
        ["--ss-accent" as string]: "#10b981",
        ["--ss-accent-2" as string]: "#10b981",
        ["--ss-accent-soft" as string]: "rgba(16, 185, 129, 0.12)",
        ["--ss-success" as string]: "#10b981",
      }}
      className={`w-full max-w-[420px] rounded-2xl p-6 sm:p-7 space-y-5 transition-colors duration-200 ${
        isDark
          ? "bg-[#121215] border border-white/[0.08] text-[#F4F4F5] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.55)]"
          : "bg-white border border-black/[0.08] text-[#0A0A0A] shadow-[0_20px_44px_-12px_rgba(0,0,0,0.08)]"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold tracking-[-0.02em] leading-snug">
            {participant ? "You're on the waitlist" : "Reserve your spot"}
          </h1>
          <p className={`text-[12.5px] mt-0.5 leading-relaxed ${isDark ? "text-[#A1A1AA]" : "text-[#737373]"}`}>
            {participant
              ? "Share your invite link to move ahead in line."
              : "Enter your email to get your spot and personal invite link."}
          </p>
        </div>

        {participant && (
          <States
            value={participant.status === "PENDING" ? "pending" : "verified"}
            align="end"
            states={{
              pending: <Badge tone="warning">Pending</Badge>,
              verified: (
                <Badge tone="success" icon={<Icon name="check" size={12} />}>
                  Verified
                </Badge>
              ),
            }}
          />
        )}
      </div>

      <AnimatePresence mode="wait">
        {!participant ? (
          <motion.form
            key="embed-form"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            onSubmit={handleJoin}
            className="space-y-3"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              required
              disabled={loading}
              className={`w-full rounded-xl px-3.5 py-2.5 text-[13.5px] outline-none transition ${
                isDark
                  ? "bg-[#18181D] border border-white/[0.1] text-white placeholder-[#71717A] focus:border-white/30"
                  : "bg-[#FAFAFA] border border-black/[0.09] text-[#0A0A0A] placeholder-[#A1A1A1] focus:bg-white focus:border-black/35"
              }`}
            />

            {error && (
              <div
                className={`px-3 py-2.5 text-[12px] rounded-xl border ${
                  isDark
                    ? "text-rose-300 bg-rose-500/10 border-rose-500/20"
                    : "text-rose-700 bg-rose-50 border-rose-200/70"
                }`}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className={`w-full font-medium text-[13px] py-2.5 px-4 rounded-full transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 ${
                isDark
                  ? "bg-white text-[#0A0A0A] hover:bg-zinc-200"
                  : "bg-[#0A0A0A] text-white hover:bg-[#1F1F1F]"
              }`}
            >
              <Swap id={loading ? "loading" : "idle"}>
                {loading ? (
                  <span className="whitespace-nowrap">Reserving spot...</span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span>Reserve spot</span>
                    <Icon name="arrow" size={14} />
                  </span>
                )}
              </Swap>
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="embed-status"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="space-y-4"
          >
            {participant.status === "PENDING" && (
              <div
                className={`p-3.5 rounded-xl border text-left ${
                  isDark
                    ? "bg-amber-500/[0.08] border-amber-500/20 text-amber-200"
                    : "bg-amber-50 border-amber-200/70 text-amber-900"
                }`}
              >
                <p className="text-[12.5px] font-medium">Confirmation email sent</p>
                <p
                  className={`text-[11.5px] mt-0.5 leading-relaxed ${
                    isDark ? "text-amber-200/80" : "text-amber-800/80"
                  }`}
                >
                  Open the link in your inbox to confirm your spot and credit referrals.
                </p>
              </div>
            )}

            {/* Spot Card */}
            <div
              className={`border rounded-xl p-5 text-center ${
                isDark
                  ? "bg-[#18181D] border-white/[0.07]"
                  : "bg-[#FAFAFA] border-black/[0.06]"
              }`}
            >
              <span
                className={`text-[12px] font-medium block mb-1 ${
                  isDark ? "text-[#A1A1AA]" : "text-[#737373]"
                }`}
              >
                Your spot in line
              </span>
              <div className="text-4xl font-semibold tracking-tight flex items-center justify-center">
                <OdometerNumber value={participant.position} prefix="#" />
              </div>
              <p className={`text-[12px] mt-1 ${isDark ? "text-[#A1A1AA]" : "text-[#737373]"}`}>
                Ahead of {aheadCount} {aheadCount === 1 ? "person" : "people"} in line
              </p>
            </div>

            {/* Referral Link */}
            <div className="space-y-1.5">
              <label
                className={`text-[12px] font-medium block ${
                  isDark ? "text-[#A1A1AA]" : "text-[#737373]"
                }`}
              >
                Your invite link
              </label>
              <div
                className={`flex items-center gap-2 p-1.5 border rounded-xl ${
                  isDark
                    ? "bg-[#18181D] border-white/[0.09]"
                    : "bg-[#FAFAFA] border-black/[0.08]"
                }`}
              >
                <input
                  type="text"
                  readOnly
                  value={participant.referralLink}
                  className={`flex-1 bg-transparent px-2 text-[12px] font-mono outline-none truncate ${
                    isDark ? "text-zinc-200" : "text-[#0A0A0A]"
                  }`}
                />
                <button
                  type="button"
                  onClick={copyReferral}
                  className={`text-[12px] font-medium px-3 py-1.5 rounded-lg transition shrink-0 cursor-pointer ${
                    isDark
                      ? "bg-white/10 hover:bg-white/15 text-white border border-white/10"
                      : "bg-white hover:bg-neutral-50 text-[#0A0A0A] border border-black/[0.08]"
                  }`}
                >
                  <Swap id={copied ? "copied" : "copy"}>
                    {copied ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-500 whitespace-nowrap">
                        <Icon name="check" size={13} />
                        <span>Copied</span>
                      </span>
                    ) : (
                      <span className="whitespace-nowrap">Copy</span>
                    )}
                  </Swap>
                </button>
              </div>
            </div>

            {/* Milestone Progress when campaign defines a milestone */}
            {participant.nextMilestone && (
              <div
                className={`border rounded-xl p-3.5 text-[12px] ${
                  isDark
                    ? "bg-[#18181D] border-white/[0.07]"
                    : "bg-[#FAFAFA] border-black/[0.06]"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">
                    Next reward: {participant.nextMilestone.reward}
                  </span>
                  <span
                    className={`font-mono text-[11.5px] tabular-nums ${
                      isDark ? "text-[#A1A1AA]" : "text-[#737373]"
                    }`}
                  >
                    {participant.verifiedReferrals} / {participant.nextMilestone.count}
                  </span>
                </div>
                <Meter
                  value={Math.min(
                    1,
                    participant.verifiedReferrals / Math.max(1, participant.nextMilestone.count)
                  )}
                  tone="success"
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EmbedWrapper() {
  const searchParams = useSearchParams();
  const themeParam = searchParams.get("theme") || "dark";
  const isDark = themeParam === "dark";

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-200 ${
        isDark ? "bg-[#09090B]" : "bg-[#F4F4F5]"
      }`}
    >
      <EmbedContent />
    </div>
  );
}

export default function StandaloneEmbedPage() {
  return (
    <Suspense
      fallback={
        <div className="text-xs font-mono text-[#737373] p-10 text-center">
          Loading waitlist widget...
        </div>
      }
    >
      <EmbedWrapper />
    </Suspense>
  );
}
