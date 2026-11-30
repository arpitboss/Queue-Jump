"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Badge,
  Bar,
  Count,
  Icon,
  Stage,
  States,
  Swap,
  Text,
  Window,
  type Act,
} from "@/stageshow";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { apiRequest } from "@/lib/api";

type PreviewState = { verified: boolean };
const previewBefore: PreviewState = { verified: false };
const previewAfter: PreviewState = { verified: true };

async function previewLoop(a: Act<PreviewState>) {
  await a.wait(900);
  await a.set({ verified: true });
  await a.wait(2800);
  await a.set({ verified: false });
  await a.wait(1000);
}

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const endpoint = isRegister ? "/api/v1/tenants/register" : "/api/v1/tenants/login";
    const body = isRegister ? { name, email, password } : { email, password };

    try {
      const data = await apiRequest<{ accessToken: string; refreshToken?: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });

      localStorage.setItem("queuejump_token", data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem("queuejump_refresh_token", data.refreshToken);
      }
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Authentication failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setDemoLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ accessToken: string; refreshToken?: string }>("/api/v1/tenants/login", {
        method: "POST",
        body: JSON.stringify({ email: "demo@queuejump.dev", password: "demopassword123" }),
      });
      localStorage.setItem("queuejump_token", data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem("queuejump_refresh_token", data.refreshToken);
      }
      router.push("/dashboard");
    } catch {
      try {
        const regData = await apiRequest<{ accessToken: string; refreshToken?: string }>("/api/v1/tenants/register", {
          method: "POST",
          body: JSON.stringify({
            name: "Demo Founder",
            email: `demo_${Date.now()}@queuejump.arpitverma.me`,
            password: "demopassword123",
          }),
        });
        localStorage.setItem("queuejump_token", regData.accessToken);
        if (regData.refreshToken) {
          localStorage.setItem("queuejump_refresh_token", regData.refreshToken);
        }
        router.push("/dashboard");
      } catch (err: any) {
        setError(err.message || "Failed to log in as demo.");
      }
    } finally {
      setDemoLoading(false);
    }
  }

  const busy = loading || demoLoading;

  return (
    <div className="min-h-screen bg-white text-[#0A0A0A] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Column: Clean Auth Form */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <Link
            href="/"
            className="text-[12.5px] font-medium text-[#737373] hover:text-[#0A0A0A] transition-colors inline-flex items-center gap-1"
          >
            <span>Back to site</span>
          </Link>
        </div>

        <div className="w-full max-w-[380px] mx-auto py-12">
          <div className="mb-7">
            <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[#0A0A0A] leading-tight">
              {isRegister ? "Create founder account" : "Sign in to workspace"}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[#737373] leading-relaxed">
              Manage waitlist campaigns, referral rules, and verified leads.
            </p>
          </div>

          <div className="space-y-5">
            {/* Instant Demo Workspace Entry */}
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={busy}
              className="btn-vibrant-white w-full py-2.5 px-4 text-[13px] font-medium gap-2 cursor-pointer disabled:opacity-50"
            >
              <Swap id={demoLoading ? "loading" : "idle"}>
                {demoLoading ? (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span>Opening demo workspace...</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span>Open preloaded demo workspace</span>
                    <Icon name="arrow" size={14} />
                  </span>
                )}
              </Swap>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-black/[0.07] w-full" />
              <span className="bg-white px-3 text-[11.5px] text-[#8C8C8C] shrink-0">
                or continue with email
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-[12.5px] font-medium text-[#0A0A0A] block">
                    Full name
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    required
                    disabled={busy}
                    className="w-full bg-[#FAFAFA] border border-black/[0.09] focus:bg-white focus:border-black/40 focus:outline-none rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#0A0A0A] placeholder-[#A1A1A1] transition"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-[12.5px] font-medium text-[#0A0A0A] block">
                  Work email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@company.com"
                  required
                  disabled={busy}
                  className="w-full bg-[#FAFAFA] border border-black/[0.09] focus:bg-white focus:border-black/40 focus:outline-none rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#0A0A0A] placeholder-[#A1A1A1] transition"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-[12.5px] font-medium text-[#0A0A0A] block">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                  minLength={8}
                  disabled={busy}
                  className="w-full bg-[#FAFAFA] border border-black/[0.09] focus:bg-white focus:border-black/40 focus:outline-none rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#0A0A0A] placeholder-[#A1A1A1] transition"
                />
              </div>

              {error && (
                <div className="text-[12.5px] text-rose-700 bg-rose-50 border border-rose-200/70 px-3.5 py-2.5 rounded-xl">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-vibrant-dark w-full py-2.5 px-4 text-[13.5px] font-medium cursor-pointer disabled:opacity-50"
              >
                <Swap id={loading ? "submitting" : isRegister ? "register" : "login"}>
                  <span className="whitespace-nowrap">
                    {loading ? "Authenticating..." : isRegister ? "Create account" : "Sign in"}
                  </span>
                </Swap>
              </button>
            </form>

            <p className="text-center text-[12.5px] text-[#737373]">
              {isRegister ? "Already have an account?" : "New to QueueJump?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError(null);
                }}
                className="text-[#0A0A0A] hover:underline font-medium cursor-pointer"
              >
                {isRegister ? "Sign in" : "Create an account"}
              </button>
            </p>
          </div>
        </div>

        <div className="text-[12px] text-[#A1A1A1]">
          QueueJump · Double opt-in &amp; Redis ZSET ranking
        </div>
      </div>

      {/* Right Column: Stageshow Product Preview Panel */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#F4F4F5] border-l border-black/[0.06] items-center justify-center p-10 overflow-hidden relative">
        <div className="w-full max-w-[520px]">
          <div className="mb-5">
            <p className="text-[16px] font-semibold tracking-[-0.015em] text-[#0A0A0A]">
              Live campaign control
            </p>
            <p className="text-[13.5px] text-[#737373] mt-0.5">
              Track verified referrals, block disposable domains, and admit early beta cohorts in one place.
            </p>
          </div>

          <div
            className="rounded-2xl overflow-hidden border border-black/[0.06] bg-[#EAEAEB] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.08)]"
            style={{
              ["--ss-accent" as string]: "#10b981",
              ["--ss-accent-soft" as string]: "rgba(16, 185, 129, 0.12)",
              ["--ss-success" as string]: "#10b981",
              ["--ss-well" as string]: "#e9e9ec",
            }}
          >
            <Stage<PreviewState>
              width={520}
              height={308}
              initial={previewBefore}
              poster={previewAfter}
              play="loop"
              script={previewLoop}
            >
              {(s) => (
                <Window
                  url="queuejump.arpitverma.me/dashboard"
                  urlShape="pill"
                  lights="color"
                  style={{
                    position: "absolute",
                    top: 20,
                    left: 20,
                    width: 480,
                    height: 340,
                    boxShadow: "var(--ss-shadow-hero)",
                  }}
                >
                  <div className="p-5 bg-white h-full space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
                      <div>
                        <Text className="text-[13.5px] font-semibold text-[#0A0A0A] block">
                          V2 Early Access
                        </Text>
                        <Text className="text-[11.5px] text-[#737373] block">
                          1,428 verified subscribers
                        </Text>
                      </div>
                      <Bar w={78} h={24} r={7} tone={2} />
                    </div>

                    <div className="divide-y divide-black/[0.04]">
                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name="Nadia Patel" src="/avatars/nadia.jpg" size={26} />
                          <div>
                            <Text className="text-[13px] font-medium text-[#0A0A0A] block">
                              Nadia Patel
                            </Text>
                            <Text className="text-[11px] text-[#737373] block">14 invites</Text>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge tone="success" icon={<Icon name="check" size={12} />}>
                            Admitted
                          </Badge>
                          <span className="font-mono text-[12px] text-[#737373] w-7 text-right">
                            #1
                          </span>
                        </div>
                      </div>

                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name="Alex Rivera" src="/avatars/alex.jpg" size={26} tone="accent" />
                          <div>
                            <Text className="text-[13px] font-medium text-[#0A0A0A] block">
                              Alex Rivera
                            </Text>
                            <Text className="text-[11px] text-[#737373] block">
                              {s.verified ? "3 invites" : "2 invites"}
                            </Text>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <States
                            value={s.verified ? "verified" : "pending"}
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
                          <span className="font-mono text-[12px] font-semibold text-[#0A0A0A] w-7 text-right">
                            <Count
                              value={s.verified ? 2 : 9}
                              format={(n) => `#${Math.round(n)}`}
                              duration={650}
                            />
                          </span>
                        </div>
                      </div>

                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name="Maya Lin" src="/avatars/maya.jpg" size={26} />
                          <div>
                            <Text className="text-[13px] font-medium text-[#525252] block">
                              Maya Lin
                            </Text>
                            <Text className="text-[11px] text-[#8C8C8C] block">2 invites</Text>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Bar w={64} h={20} r={10} tone={1} />
                          <span className="font-mono text-[12px] text-[#737373] w-7 text-right">
                            #3
                          </span>
                        </div>
                      </div>

                      {/* Bottom filler row cropped cleanly by Stage bottom edge */}
                      <div className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Bar w={26} h={26} r={13} tone={2} />
                          <Bar w={94} h={6} tone={2} />
                        </div>
                        <Bar w={56} h={6} tone={2} />
                      </div>
                    </div>
                  </div>
                </Window>
              )}
            </Stage>
          </div>
        </div>
      </div>
    </div>
  );
}
