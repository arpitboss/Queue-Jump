"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Icon } from "@/stageshow";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { apiRequest, API_URL, attemptSilentRefresh } from "@/lib/api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      const token = localStorage.getItem("queuejump_token");
      if (!token) {
        const refreshed = await attemptSilentRefresh();
        if (!refreshed) {
          router.push("/login");
        }
      }
    }
    checkAuth();
  }, [router]);

  async function handleLogout() {
    try {
      await apiRequest("/api/v1/tenants/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("queuejump_token");
    localStorage.removeItem("queuejump_refresh_token");
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="h-[58px] border-b border-black/[0.06] bg-white sticky top-0 z-40">
        <div className="max-w-[1080px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span className="text-[#D4D4D4]">/</span>
            <span className="text-[12.5px] font-medium text-[#737373]">
              Campaigns
            </span>
          </div>

          <div className="flex items-center gap-4 text-[12.5px]">
            <a
              href={`${API_URL}/api/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#737373] hover:text-[#0A0A0A] transition-colors inline-flex items-center gap-1 font-medium"
            >
              <span>API Docs</span>
              <Icon name="external" size={11} className="opacity-65" />
            </a>
            <div className="h-3.5 w-px bg-black/[0.08]" />
            <Link
              href="/"
              className="text-[#737373] hover:text-[#0A0A0A] transition-colors inline-flex items-center gap-1.5 font-medium"
            >
              <span>Back to site</span>
            </Link>
            <div className="h-3.5 w-px bg-black/[0.08]" />
            <button
              type="button"
              onClick={handleLogout}
              className="text-[#737373] hover:text-rose-600 transition-colors inline-flex items-center gap-1.5 font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area — always render {children} so Next.js 16 partial prefetching validates /dashboard cleanly */}
      <main className="flex-1 py-6 sm:py-8 px-4 sm:px-6 max-w-[1080px] mx-auto w-full">
        {children}
      </main>

      {/* Subtle Bottom Footer */}
      <footer className="py-5 border-t border-black/[0.05] text-center text-[11.5px] text-[#8C8C8C]">
        QueueJump Console · All operations verified with Redis ZSET rank scoring
      </footer>
    </div>
  );
}
