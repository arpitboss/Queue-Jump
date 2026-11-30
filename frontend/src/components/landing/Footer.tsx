"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { API_URL } from "@/lib/api";

export function Footer() {
  return (
    <footer className="w-full pt-14 pb-0 border-t border-black/[0.06] bg-white relative overflow-hidden">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6 relative z-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-12">
          <BrandLogo />

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-[13px] text-[#737373]">
            <a
              href="https://github.com/arpitboss/Queue-Jump"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              GitHub
            </a>
            <a
              href={`${API_URL}/api/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A0A0A] transition-colors"
            >
              Documentation
            </a>
            <Link href="/dashboard" className="hover:text-[#0A0A0A] transition-colors">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-[#0A0A0A] transition-colors">
              Sign in
            </Link>
            <span className="text-[#A1A1A1] text-[12px]">&copy; 2026 QueueJump</span>
          </nav>
        </div>
      </div>

      <div className="w-full overflow-hidden select-none pointer-events-none text-center" aria-hidden="true">
        <span className="text-[13vw] font-black tracking-[0.16em] uppercase leading-none block whitespace-nowrap bg-gradient-to-b from-black/[0.045] via-black/[0.015] to-transparent bg-clip-text text-transparent translate-y-[15%]">
          QUEUEJUMP
        </span>
      </div>
    </footer>
  );
}
