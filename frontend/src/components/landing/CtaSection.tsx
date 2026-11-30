"use client";

import Link from "next/link";
import { Icon } from "@/stageshow";
import { API_URL } from "@/lib/api";

export function CtaSection() {
  return (
    <section className="py-16 md:py-24 border-t border-black/[0.06] bg-white">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6">
        <div className="bg-[#F4F4F5] border border-black/[0.05] rounded-[22px] px-6 py-14 sm:px-12 sm:py-16 text-center">
          <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-[1.15] text-[#0A0A0A] mb-3">
            Launch a referral waitlist in 60 seconds.
          </h2>
          <p className="text-[14.5px] text-[#737373] mb-7 max-w-md mx-auto leading-relaxed">
            Free for your first 500 signups. Drop in two lines of HTML or connect directly over REST.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="btn-vibrant-emerald text-[13.5px] font-medium px-5 py-2.5 gap-2"
            >
              <span>Create your waitlist</span>
              <Icon name="arrow" size={14} />
            </Link>
            <a
              href={`${API_URL}/api/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-vibrant-white text-[13.5px] font-medium px-4 py-2.5 gap-1.5"
            >
              <span>API Documentation</span>
              <Icon name="external" size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
