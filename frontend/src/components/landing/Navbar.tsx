"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/stageshow";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { API_URL } from "@/lib/api";

const NAV_ITEMS = [
  { id: "demo", label: "Interactive Demo", href: "#demo" },
  { id: "features", label: "Features", href: "#features" },
  { id: "how-it-works", label: "How It Works", href: "#how-it-works" },
  { id: "docs", label: "API Docs", href: `${API_URL}/api/docs`, external: true },
];

export function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("queuejump_token") : null;
    setIsLoggedIn(!!token);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full h-[58px] bg-white/90 backdrop-blur-md border-b border-black/[0.06]">
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center">
          <BrandLogo />
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 py-1">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="px-3 py-1.5 text-[13.5px] font-medium text-[#525252] hover:text-[#0A0A0A] hover:bg-black/[0.03] transition-colors rounded-lg inline-flex items-center gap-1"
            >
              <span>{item.label}</span>
              {item.external && <Icon name="external" size={11} className="opacity-55" />}
            </a>
          ))}
        </nav>

        {/* Auth / CTA Row */}
        <div className="flex items-center gap-2.5">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="btn-vibrant-dark text-[13px] font-medium px-3.5 py-1.5 inline-flex items-center gap-1.5"
            >
              <span>Dashboard</span>
              <Icon name="arrow" size={13} />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-1.5 text-[13px] text-[#525252] hover:text-[#0A0A0A] font-medium transition-colors"
              >
                Log in
              </Link>

              <Link
                href="/dashboard"
                className="btn-vibrant-dark text-[13px] font-medium px-3.5 py-1.5 inline-flex items-center gap-1.5"
              >
                <span>Get Started</span>
                <Icon name="arrow" size={13} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
