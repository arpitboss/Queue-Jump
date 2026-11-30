"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Copy,
  RefreshCw,
  Download,
  UserCheck,
  Eye,
  EyeOff,
  Info,
  Activity,
  Globe,
  Server,
  Settings,
  Search,
  Trash2,
} from "lucide-react";
import { Badge, Code, Icon, Meter, Swap, Window, type CodeLine } from "@/stageshow";
import { apiRequest, API_URL, attemptSilentRefresh, getRequestUrl } from "@/lib/api";
import { Campaign, LeaderboardItem, FraudBlockLogItem } from "@/lib/types";

export default function DashboardPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>("");
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [totalParticipants, setTotalParticipants] = useState<number>(0);
  const [fraudLogs, setFraudLogs] = useState<FraudBlockLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"leaderboard" | "fraud" | "embed" | "telemetry">("leaderboard");
  const [telemetry, setTelemetry] = useState<any>(null);
  const [telemetryRefreshing, setTelemetryRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPublicKey, setShowPublicKey] = useState(false);
  const [showCardKey, setShowCardKey] = useState(false);
  const [widgetTheme, setWidgetTheme] = useState<"dark" | "light">("dark");
  const [exporting, setExporting] = useState(false);
  const [admitting, setAdmitting] = useState(false);
  const [admitCount, setAdmitCount] = useState(10);
  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [admitSuccess, setAdmitSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "VERIFIED" | "ADMITTED" | "PENDING">("ALL");
  const [actionBanner, setActionBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Campaign Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState("");
  const [newBonusHours, setNewBonusHours] = useState(24);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [newAllowedDomains, setNewAllowedDomains] = useState("");
  const [newRequireVerification, setNewRequireVerification] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);

  // Campaign Settings Modal State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBonusHours, setEditBonusHours] = useState(24);
  const [editWebhookUrl, setEditWebhookUrl] = useState("");
  const [editAllowedDomains, setEditAllowedDomains] = useState("");
  const [editRequireVerification, setEditRequireVerification] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingCampaign, setDeletingCampaign] = useState(false);

  const selectedCampaign = campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0];

  const loadData = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("queuejump_token") : null;
    if (!token) {
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      setLoading(false);
      return;
    }

    try {
      const campData = await apiRequest<{ campaigns: Campaign[] }>("/api/v1/campaigns", {
        token: token || undefined,
      });
      setCampaigns(campData.campaigns || []);

      if (campData.campaigns && campData.campaigns.length > 0) {
        const activeId = selectedCampaignId || campData.campaigns[0].id;
        setSelectedCampaignId(activeId);

        const activeCamp = campData.campaigns.find((c) => c.id === activeId) || campData.campaigns[0];

        const [lbData, fraudData] = await Promise.all([
          apiRequest<{ leaderboard: LeaderboardItem[]; total: number }>(
            "/api/v1/waitlist/leaderboard?limit=50",
            { campaignKey: activeCamp.publicKey }
          ).catch(() => ({ leaderboard: [], total: 0 })),
          apiRequest<{ logs: FraudBlockLogItem[]; total: number }>(
            `/api/v1/campaigns/${activeCamp.id}/fraud-logs?limit=50`,
            { token: token || undefined }
          ).catch(() => ({ logs: [], total: 0 })),
        ]);

        setLeaderboard(lbData.leaderboard || []);
        setTotalParticipants(lbData.total || 0);
        setFraudLogs(fraudData.logs || []);
      }

      try {
        const telData = await apiRequest<any>("/api/v1/telemetry/stats");
        if (telData) setTelemetry(telData);
      } catch {}
    } catch (err: any) {
      console.error("Dashboard fetch error:", err);
      const refreshed = await attemptSilentRefresh();
      if (!refreshed && typeof window !== "undefined") {
        window.location.href = "/login";
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCampaignId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function notify(type: "success" | "error", text: string) {
    setActionBanner({ type, text });
    setTimeout(() => setActionBanner(null), 4000);
  }

  async function handleExportExcel() {
    if (!selectedCampaign) return;
    setExporting(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("queuejump_token") : null;
      const res = await fetch(getRequestUrl(`/api/v1/campaigns/${selectedCampaign.id}/export`), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Could not generate Excel export.");
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `waitlist_${selectedCampaign.name.toLowerCase().replace(/[^a-z0-9_-]/g, "_")}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      notify("success", "Exported waitlist spreadsheet.");
    } catch (err: any) {
      notify("error", err.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  async function handleAdmitCohortSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCampaign) return;
    setAdmitting(true);
    setAdmitSuccess(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("queuejump_token") : null;
      const res = await apiRequest<{ admittedCount: number }>(`/api/v1/campaigns/${selectedCampaign.id}/admit`, {
        method: "POST",
        token: token || undefined,
        body: JSON.stringify({ count: admitCount }),
      });
      setAdmitSuccess(`Granted access to ${res.admittedCount} participants.`);
      await loadData();
      setTimeout(() => setShowAdmitModal(false), 1400);
    } catch (err: any) {
      notify("error", err.message || "Failed to admit cohort.");
    } finally {
      setAdmitting(false);
    }
  }

  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!newCampaignName.trim()) return;

    setCreatingCampaign(true);
    try {
      const res = await apiRequest<{ campaign: Campaign & { secretKey: string } }>("/api/v1/campaigns", {
        method: "POST",
        body: JSON.stringify({
          name: newCampaignName.trim(),
          referralBonusSec: Math.round(Math.max(0, Number.isFinite(newBonusHours) ? newBonusHours : 24) * 3600),
          webhookUrl: newWebhookUrl.trim() || null,
          allowedDomains: newAllowedDomains.trim() || null,
          requireEmailVerification: newRequireVerification,
          milestones: [
            { count: 3, reward: "Early Beta Access" },
            { count: 10, reward: "Free Pro Account for 1 Year" },
          ],
        }),
      });

      setShowCreateModal(false);
      setNewCampaignName("");
      setNewWebhookUrl("");
      setNewAllowedDomains("");
      setNewRequireVerification(false);
      await loadData();
      setSelectedCampaignId(res.campaign.id);
      notify("success", `Campaign "${res.campaign.name}" created.`);
    } catch (err: any) {
      notify("error", err.message || "Failed to create campaign.");
    } finally {
      setCreatingCampaign(false);
    }
  }

  function openSettingsModal() {
    if (!selectedCampaign) return;
    setEditName(selectedCampaign.name);
    setEditBonusHours(Math.max(1, Math.round((selectedCampaign.referralBonusSec || 86400) / 3600)));
    setEditWebhookUrl(selectedCampaign.webhookUrl || "");
    setEditAllowedDomains(selectedCampaign.allowedDomains || "");
    setEditRequireVerification(Boolean(selectedCampaign.requireEmailVerification));
    setShowWebhookSecret(false);
    setConfirmDelete(false);
    setShowSettingsModal(true);
  }

  async function handleUpdateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCampaign || !editName.trim()) return;
    setSavingSettings(true);
    setActionBanner(null);
    try {
      await apiRequest(`/api/v1/campaigns/${selectedCampaign.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editName.trim(),
          referralBonusSec: Math.round(
            Math.max(0, Number.isFinite(editBonusHours) ? editBonusHours : 0) * 3600
          ),
          webhookUrl: editWebhookUrl.trim() || null,
          allowedDomains: editAllowedDomains.trim() || null,
          requireEmailVerification: editRequireVerification,
        }),
      });
      setShowSettingsModal(false);
      await loadData();
      notify("success", "Campaign settings saved.");
    } catch (err: any) {
      notify("error", err.message || "Could not update campaign.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleDeleteCampaign() {
    if (!selectedCampaign || selectedCampaign.isDemo) return;
    setDeletingCampaign(true);
    try {
      await apiRequest(`/api/v1/campaigns/${selectedCampaign.id}`, { method: "DELETE" });
      setShowSettingsModal(false);
      setSelectedCampaignId("");
      await loadData();
      notify("success", "Campaign deleted.");
    } catch (err: any) {
      notify("error", err.message || "Failed to delete campaign.");
    } finally {
      setDeletingCampaign(false);
    }
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const totalReferrals = leaderboard.reduce((acc, curr) => acc + (curr.verifiedReferrals || 0), 0);
  const viralKFactor = totalParticipants > 0 ? (totalReferrals / totalParticipants).toFixed(2) : "0.00";

  if (loading) {
    return (
      <div className="py-24 text-center font-mono text-[12.5px] text-[#737373]">
        Loading campaign statistics...
      </div>
    );
  }

  const embedLines: (CodeLine | string)[] = selectedCampaign
    ? [
        `<div`,
        `  id="queuejump"`,
        { text: `  data-key="${selectedCampaign.publicKey}"`, kind: "add" },
        { text: `  data-theme="${widgetTheme}"`, kind: "add" },
        `></div>`,
        `<script`,
        `  src="${API_URL}/widget.js"`,
        `  async`,
        `></script>`,
      ]
    : [];

  const curlLines: (CodeLine | string)[] = selectedCampaign
    ? [
        `curl -X POST "${API_URL}/api/v1/waitlist/join" \\`,
        `  -H "Content-Type: application/json" \\`,
        { text: `  -H "X-Campaign-Key: ${selectedCampaign.publicKey}" \\`, kind: "add" },
        `  -d '{"email":"founder@startup.com"}'`,
      ]
    : [];

  return (
    <div
      className="space-y-6"
      style={{
        ["--ss-accent" as string]: "#10b981",
        ["--ss-accent-2" as string]: "#10b981",
        ["--ss-accent-soft" as string]: "rgba(16, 185, 129, 0.12)",
        ["--ss-success" as string]: "#10b981",
      }}
    >
      {/* Top Bar: Campaign Switcher & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-black/[0.06]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[20px] font-semibold text-[#0A0A0A] tracking-[-0.02em]">
              {selectedCampaign ? selectedCampaign.name : "Campaigns"}
            </h1>
            {selectedCampaign?.isDemo && <Badge tone="neutral">Demo</Badge>}
          </div>

          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[12px] text-[#737373]">Public key:</span>
            <div className="inline-flex items-center gap-1.5 bg-white border border-black/[0.08] rounded-lg px-2.5 py-1 font-mono text-[11.5px] text-[#0A0A0A]">
              <span className="select-all">
                {showPublicKey
                  ? selectedCampaign?.publicKey
                  : selectedCampaign?.publicKey
                  ? `pk_live_••••••••${selectedCampaign.publicKey.slice(-6)}`
                  : "None"}
              </span>
              <div className="h-3 w-px bg-black/[0.08]" />
              <button
                type="button"
                onClick={() => setShowPublicKey(!showPublicKey)}
                className="text-[#737373] hover:text-[#0A0A0A] transition-colors cursor-pointer p-0.5"
                title={showPublicKey ? "Hide key" : "Reveal key"}
              >
                {showPublicKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard(selectedCampaign?.publicKey || "", "header_pk")}
                className="text-[#737373] hover:text-[#0A0A0A] transition-colors cursor-pointer p-0.5"
                title="Copy key"
              >
                {copiedKey === "header_pk" ? (
                  <Icon name="check" size={13} className="text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {campaigns.length > 1 && (
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="bg-white border border-black/[0.08] rounded-xl px-3 py-2 text-[12.5px] text-[#0A0A0A] outline-none cursor-pointer"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              loadData();
            }}
            className="p-2 bg-white hover:bg-[#F7F7F8] border border-black/[0.08] rounded-xl text-[#737373] hover:text-[#0A0A0A] transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#0A0A0A]" : ""}`} />
          </button>

          {selectedCampaign && (
            <button
              type="button"
              onClick={openSettingsModal}
              className="p-2 bg-white hover:bg-[#F7F7F8] border border-black/[0.08] rounded-xl text-[#737373] hover:text-[#0A0A0A] transition cursor-pointer"
              title="Campaign settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-vibrant-dark text-[12.5px] font-medium px-4 py-2 gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New campaign</span>
          </button>
        </div>
      </div>

      {actionBanner && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-[12.5px] font-medium flex items-center justify-between ${
            actionBanner.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <span>{actionBanner.text}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-current opacity-60 hover:opacity-100 cursor-pointer ml-4"
          >
            <Icon name="close" size={13} />
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-black/[0.07] rounded-2xl p-4 sm:p-5">
          <span className="text-[12px] font-medium text-[#737373] block mb-1.5">
            Total subscribers
          </span>
          <div className="text-[26px] font-semibold text-[#0A0A0A] font-mono tabular-nums leading-none">
            {totalParticipants}
          </div>
          <span className="text-[11.5px] text-[#8C8C8C] mt-2 block">Active on waitlist</span>
        </div>

        <div className="bg-white border border-black/[0.07] rounded-2xl p-4 sm:p-5">
          <span className="text-[12px] font-medium text-[#737373] block mb-1.5">
            Viral factor (K)
          </span>
          <div className="text-[26px] font-semibold text-emerald-700 font-mono tabular-nums leading-none">
            {viralKFactor}x
          </div>
          <span className="text-[11.5px] text-[#8C8C8C] mt-2 block">
            {totalReferrals} verified referrals
          </span>
        </div>

        <div className="bg-white border border-black/[0.07] rounded-2xl p-4 sm:p-5">
          <span className="text-[12px] font-medium text-[#737373] block mb-1.5">
            Blocked entries
          </span>
          <div className="text-[26px] font-semibold text-[#0A0A0A] font-mono tabular-nums leading-none">
            {fraudLogs.length}
          </div>
          <span className="text-[11.5px] text-[#8C8C8C] mt-2 block">Disposable &amp; bot IPs</span>
        </div>

        <div className="bg-white border border-black/[0.07] rounded-2xl p-4 sm:p-5">
          <span className="text-[12px] font-medium text-[#737373] block mb-1.5">
            Queue engine
          </span>
          <div className="text-[15px] font-semibold text-[#0A0A0A] flex items-center gap-2 pt-1">
            <span
              className={`w-2 h-2 rounded-full ${
                telemetry?.backendStatus?.redis === "up"
                  ? "bg-emerald-500"
                  : telemetry?.backendStatus
                  ? "bg-amber-500"
                  : "bg-zinc-300"
              }`}
            />
            <span>
              {telemetry?.backendStatus?.redis === "up"
                ? "Operational"
                : telemetry?.backendStatus
                ? "Degraded"
                : "Unavailable"}
            </span>
          </div>
          <span className="text-[11.5px] text-[#8C8C8C] mt-2.5 block font-mono">
            {typeof telemetry?.backendStatus?.redisLatencyMs === "number"
              ? `Redis ZSET · ${telemetry.backendStatus.redisLatencyMs}ms`
              : "Redis ZSET ranking"}
          </span>
        </div>
      </div>

      {/* Segmented Control Tabs & Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap bg-[#EFEFEF] p-1 rounded-xl w-max max-w-full border border-black/[0.04] gap-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("leaderboard")}
            className={`text-[12.5px] font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              activeTab === "leaderboard"
                ? "bg-white text-[#0A0A0A] shadow-xs"
                : "text-[#737373] hover:text-[#0A0A0A]"
            }`}
          >
            Leaderboard ({totalParticipants})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("fraud")}
            className={`text-[12.5px] font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              activeTab === "fraud"
                ? "bg-white text-[#0A0A0A] shadow-xs"
                : "text-[#737373] hover:text-[#0A0A0A]"
            }`}
          >
            Fraud log ({fraudLogs.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("embed")}
            className={`text-[12.5px] font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              activeTab === "embed"
                ? "bg-white text-[#0A0A0A] shadow-xs"
                : "text-[#737373] hover:text-[#0A0A0A]"
            }`}
          >
            Embed &amp; API
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("telemetry")}
            className={`text-[12.5px] font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === "telemetry"
                ? "bg-white text-[#0A0A0A] shadow-xs"
                : "text-[#737373] hover:text-[#0A0A0A]"
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Telemetry</span>
          </button>
        </div>

        {activeTab === "leaderboard" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting}
              className="btn-vibrant-white text-[12.5px] font-medium px-3.5 py-1.5 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#737373]" />
              <span>{exporting ? "Exporting..." : "Export .xlsx"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAdmitSuccess(null);
                setShowAdmitModal(true);
              }}
              className="btn-vibrant-dark text-[12.5px] font-medium px-3.5 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Admit cohort</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Leaderboard Table */}
      {activeTab === "leaderboard" && (() => {
        const q = searchQuery.trim().toLowerCase();
        const filteredLeaderboard = leaderboard.filter((item) => {
          const st = item.status || "VERIFIED";
          if (statusFilter !== "ALL" && st !== statusFilter) return false;
          if (!q) return true;
          return (
            item.email.toLowerCase().includes(q) ||
            item.referralCode.toLowerCase().includes(q)
          );
        });

        return (
          <div className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
            <div className="p-3.5 sm:px-4 border-b border-black/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAFAFA]/60">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by email or code..."
                  className="w-full bg-white border border-black/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-[12px] text-[#0A0A0A] placeholder-[#A1A1A1] focus:outline-none focus:border-black/30"
                />
              </div>

              <div className="flex items-center gap-1 bg-[#EFEFEF] p-0.5 rounded-lg border border-black/[0.04] w-max">
                {(["ALL", "VERIFIED", "ADMITTED", "PENDING"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                      statusFilter === status
                        ? "bg-white text-[#0A0A0A] shadow-2xs"
                        : "text-[#737373] hover:text-[#0A0A0A]"
                    }`}
                  >
                    {status === "ALL"
                      ? "All"
                      : status.charAt(0) + status.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#FAFAFA] text-[#737373] text-[12px] font-medium border-b border-black/[0.06]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Rank</th>
                    <th className="py-3 px-4 font-medium">Subscriber</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Invite code</th>
                    <th className="py-3 px-4 font-medium">Referrals</th>
                    <th className="py-3 px-4 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04] text-[#0A0A0A] font-mono">
                  {filteredLeaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#737373] font-sans text-[13px]">
                        {leaderboard.length === 0
                          ? "No signups yet on this campaign. Test joining from the live demo on the landing page."
                          : "No subscribers match your current search or filter."}
                      </td>
                    </tr>
                  ) : (
                    filteredLeaderboard.map((item) => {
                      const st = item.status || "VERIFIED";
                      const codeCopied = copiedKey === `code_${item.referralCode}`;
                      return (
                        <tr key={item.referralCode} className="hover:bg-[#FAFAFA] transition-colors">
                          <td className="py-3 px-4 font-semibold text-[#0A0A0A]">#{item.rank}</td>
                          <td className="py-3 px-4 text-[#0A0A0A]">{item.email}</td>
                          <td className="py-3 px-4 font-sans">
                            {st === "ADMITTED" ? (
                              <Badge tone="success" icon={<Icon name="check" size={11} />}>
                                Admitted
                              </Badge>
                            ) : st === "PENDING" ? (
                              <Badge tone="warning">Pending</Badge>
                            ) : (
                              <Badge tone="neutral">Verified</Badge>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(item.referralCode, `code_${item.referralCode}`)}
                              className="inline-flex items-center gap-1.5 bg-[#F4F4F5] hover:bg-[#EAEAEA] border border-black/[0.06] px-2 py-0.5 rounded text-[11.5px] text-[#525252] transition cursor-pointer"
                              title="Copy invite code"
                            >
                              <span>{item.referralCode}</span>
                              {codeCopied && <Icon name="check" size={11} className="text-emerald-600" />}
                            </button>
                          </td>
                          <td className="py-3 px-4 font-semibold text-emerald-700">
                            {item.verifiedReferrals}
                          </td>
                          <td className="py-3 px-4 text-[#737373]">
                            {new Date(item.joinedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: Fraud Shield Logs */}
      {activeTab === "fraud" && (
        <div className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-black/[0.06]">
            <h2 className="text-[14.5px] font-semibold text-[#0A0A0A]">
              Filtered abuse &amp; disposable domains
            </h2>
            <p className="text-[12.5px] text-[#737373] mt-0.5">
              Entries rejected automatically by disposable MX checks, alias deduplication, and IP rate limits.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#FAFAFA] text-[#737373] text-[12px] font-medium border-b border-black/[0.06]">
                <tr>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Attempted email</th>
                  <th className="py-3 px-4 font-medium">IP address</th>
                  <th className="py-3 px-4 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] text-[#0A0A0A] font-mono">
                {fraudLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-[#737373] font-sans text-[13px]">
                      No blocked signups recorded. All current entries verified cleanly.
                    </td>
                  </tr>
                ) : (
                  fraudLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="py-3 px-4 text-[#737373]">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </td>
                      <td className="py-3 px-4">{log.rawEmail}</td>
                      <td className="py-3 px-4 text-[#737373]">{log.ipAddress}</td>
                      <td className="py-3 px-4 font-sans">
                        <Badge tone="danger">{log.reason}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Embed & API */}
      {activeTab === "embed" && selectedCampaign && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Key & HTML Snippet */}
            <div className="bg-white border border-black/[0.07] rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-[14.5px] font-semibold text-[#0A0A0A]">Public campaign key</h2>
                <p className="text-[12.5px] text-[#737373] mt-0.5">
                  Safe to use in client-side embed tags and browser requests.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-[#FAFAFA] border border-black/[0.08] rounded-xl p-2 font-mono text-[12px]">
                <span className="flex-1 text-[#0A0A0A] truncate px-1.5 select-all">
                  {showCardKey
                    ? selectedCampaign.publicKey
                    : `pk_live_••••••••••••${selectedCampaign.publicKey.slice(-6)}`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowCardKey(!showCardKey)}
                  className="p-1 text-[#737373] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                  title={showCardKey ? "Hide key" : "Reveal key"}
                >
                  {showCardKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => copyToClipboard(selectedCampaign.publicKey, "pk")}
                  className="p-1 text-[#737373] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                  title="Copy key"
                >
                  {copiedKey === "pk" ? (
                    <Icon name="check" size={14} className="text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-medium text-[#0A0A0A]">HTML embed snippet</span>
                  <div className="flex items-center gap-1 bg-[#F4F4F5] p-0.5 rounded-lg border border-black/[0.05]">
                    {(["dark", "light"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setWidgetTheme(t)}
                        className={`px-2.5 py-0.5 rounded-md text-[11.5px] font-medium transition cursor-pointer capitalize ${
                          widgetTheme === t
                            ? "bg-white text-[#0A0A0A] shadow-2xs"
                            : "text-[#737373] hover:text-[#0A0A0A]"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    ["--ss-canvas" as string]: "#121215",
                    ["--ss-chrome" as string]: "#18181C",
                    ["--ss-line" as string]: "rgba(255,255,255,0.08)",
                    ["--ss-text-strong" as string]: "#f4f4f5",
                    ["--ss-text-faint" as string]: "#63636b",
                    ["--ss-success-soft" as string]: "rgba(16, 185, 129, 0.13)",
                    ["--ss-success-text" as string]: "#34d399",
                  }}
                >
                  <Window
                    title="embed.html"
                    className="rounded-xl overflow-hidden border border-black/[0.12]"
                    toolbar={
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(
                            `<div id="queuejump" data-key="${selectedCampaign.publicKey}" data-theme="${widgetTheme}"></div>\n<script src="${API_URL}/widget.js" async></script>`,
                            "embed_code"
                          )
                        }
                        className="px-2.5 py-1 rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 text-[11.5px] font-medium cursor-pointer"
                      >
                        <Swap id={copiedKey === "embed_code" ? "copied" : "copy"}>
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            {copiedKey === "embed_code" && <Icon name="check" size={12} />}
                            <span>{copiedKey === "embed_code" ? "Copied" : "Copy"}</span>
                          </span>
                        </Swap>
                      </button>
                    }
                  >
                    <div
                      className="py-3.5 overflow-x-auto"
                      style={{
                        ["--ss-code-key" as string]: "#93c5fd",
                        ["--ss-code-str" as string]: "#6ee7b7",
                        ["--ss-code-num" as string]: "#fcd34d",
                        ["--ss-code-fn" as string]: "#e4e4e7",
                      }}
                    >
                      <Code lines={embedLines} />
                    </div>
                  </Window>
                </div>
              </div>
            </div>

            {/* Hosted Embed Page & Live Preview */}
            <div className="bg-white border border-black/[0.07] rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[14.5px] font-semibold text-[#0A0A0A]">Hosted widget preview</h2>
                    <p className="text-[12.5px] text-[#737373] mt-0.5">
                      Standalone responsive waitlist page for this campaign.
                    </p>
                  </div>
                  <a
                    href={`/embed/${selectedCampaign.publicKey}?theme=${widgetTheme}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-vibrant-white text-[12px] font-medium px-3 py-1.5 gap-1.5 shrink-0"
                  >
                    <span>Open preview</span>
                    <Icon name="external" size={13} />
                  </a>
                </div>

                <div className="bg-[#FAFAFA] border border-black/[0.08] rounded-xl px-3 py-2 text-[11.5px] font-mono text-[#737373] truncate">
                  /embed/{selectedCampaign.publicKey}?theme={widgetTheme}
                </div>
              </div>

              {/* Clean Live Preview matching /embed/[publicKey] */}
              <div
                className={`p-6 rounded-xl border flex items-center justify-center transition-colors ${
                  widgetTheme === "dark"
                    ? "bg-[#09090B] border-zinc-800"
                    : "bg-[#F4F4F5] border-black/[0.06]"
                }`}
              >
                <div
                  className={`w-full max-w-[330px] rounded-2xl p-5 space-y-3.5 border transition-colors ${
                    widgetTheme === "dark"
                      ? "bg-[#121215] border-white/[0.08] text-[#F4F4F5]"
                      : "bg-white border-black/[0.08] text-[#0A0A0A]"
                  }`}
                >
                  <div>
                    <h3 className="text-[14.5px] font-semibold tracking-tight">
                      Join {selectedCampaign.name}
                    </h3>
                    <p className={`text-[11.5px] mt-0.5 ${widgetTheme === "dark" ? "text-[#A1A1AA]" : "text-[#737373]"}`}>
                      Reserve your spot and share your link to move up.
                    </p>
                  </div>
                  <input
                    type="email"
                    readOnly
                    placeholder="name@company.com"
                    className={`w-full px-3 py-2 rounded-xl text-[12px] outline-none border ${
                      widgetTheme === "dark"
                        ? "bg-[#18181D] border-white/[0.1] text-white placeholder-[#71717A]"
                        : "bg-[#FAFAFA] border-black/[0.09] text-[#0A0A0A] placeholder-[#A1A1A1]"
                    }`}
                  />
                  <button
                    type="button"
                    className={`w-full font-medium text-[12px] py-2 rounded-full transition cursor-default inline-flex items-center justify-center gap-1.5 ${
                      widgetTheme === "dark"
                        ? "bg-white text-[#0A0A0A]"
                        : "bg-[#0A0A0A] text-white"
                    }`}
                  >
                    <span>Reserve spot</span>
                    <Icon name="arrow" size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Architecture Capabilities (Clean, zero AI-slop orbits or glowing dots) */}
          <div className="bg-white border border-black/[0.07] rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0A0A0A]">
                Integration options
              </h2>
              <p className="text-[12.5px] text-[#737373] mt-0.5">
                Use the Shadow DOM script on static sites, call the REST endpoints from your backend, or subscribe to signed webhooks.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-[#FAFAFA] border border-black/[0.06] rounded-xl p-4 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="text-[13.5px] font-semibold text-[#0A0A0A]">Drop-in widget</h3>
                  <p className="text-[12.5px] text-[#737373] mt-1 leading-relaxed">
                    Runs inside Shadow DOM for complete CSS isolation on Framer, Webflow, or Next.js.
                  </p>
                </div>
                <div className="font-mono text-[11px] text-[#525252] bg-white border border-black/[0.06] rounded-lg px-2.5 py-1.5 truncate">
                  data-theme=&quot;dark | light&quot;
                </div>
              </div>

              <div className="bg-[#FAFAFA] border border-black/[0.06] rounded-xl p-4 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="text-[13.5px] font-semibold text-[#0A0A0A]">Headless REST API</h3>
                  <p className="text-[12.5px] text-[#737373] mt-1 leading-relaxed">
                    Submit directly from custom React forms or mobile apps with Redis-backed ranking.
                  </p>
                </div>
                <div className="font-mono text-[11px] text-[#525252] bg-white border border-black/[0.06] rounded-lg px-2.5 py-1.5 truncate">
                  POST /api/v1/waitlist/join
                </div>
              </div>

              <div
                id="webhook-guide-card"
                className="bg-[#FAFAFA] border border-black/[0.06] rounded-xl p-4 flex flex-col justify-between space-y-3 scroll-mt-20"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-[#0A0A0A]">HMAC-signed webhooks</h3>
                    <button
                      type="button"
                      onClick={openSettingsModal}
                      className="text-[11px] font-medium text-[#525252] hover:text-[#0A0A0A] underline cursor-pointer"
                    >
                      Configure
                    </button>
                  </div>
                  <p className="text-[12.5px] text-[#737373] mt-1 leading-relaxed">
                    Verify payloads with HMAC-SHA256 (<code>X-QueueJump-Signature</code>) to sync Loops or Slack.
                  </p>
                </div>
                <div className="font-mono text-[11px] text-[#525252] bg-white border border-black/[0.06] rounded-lg px-2.5 py-1.5 truncate">
                  {selectedCampaign.webhookUrl || "No webhook endpoint configured"}
                </div>
              </div>
            </div>

            {/* Clean Stageshow cURL Window */}
            <div className="pt-2 space-y-2.5">
              <span className="text-[12.5px] font-medium text-[#0A0A0A] block">
                Headless API request example
              </span>
              <div
                style={{
                  ["--ss-canvas" as string]: "#121215",
                  ["--ss-chrome" as string]: "#18181C",
                  ["--ss-line" as string]: "rgba(255,255,255,0.08)",
                  ["--ss-text-strong" as string]: "#f4f4f5",
                  ["--ss-text-faint" as string]: "#63636b",
                  ["--ss-success-soft" as string]: "rgba(16, 185, 129, 0.13)",
                  ["--ss-success-text" as string]: "#34d399",
                }}
              >
                <Window
                  title="join_waitlist.sh"
                  className="rounded-xl overflow-hidden border border-black/[0.12]"
                  toolbar={
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          `curl -X POST "${API_URL}/api/v1/waitlist/join" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Campaign-Key: ${selectedCampaign.publicKey}" \\\n  -d '{"email":"founder@startup.com"}'`,
                          "curl_code"
                        )
                      }
                      className="px-2.5 py-1 rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 text-[11.5px] font-medium cursor-pointer"
                    >
                      <Swap id={copiedKey === "curl_code" ? "copied" : "copy"}>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          {copiedKey === "curl_code" && <Icon name="check" size={12} />}
                          <span>{copiedKey === "curl_code" ? "Copied" : "Copy cURL"}</span>
                        </span>
                      </Swap>
                    </button>
                  }
                >
                  <div
                    className="py-3.5 overflow-x-auto"
                    style={{
                      ["--ss-code-key" as string]: "#93c5fd",
                      ["--ss-code-str" as string]: "#6ee7b7",
                      ["--ss-code-num" as string]: "#fcd34d",
                      ["--ss-code-fn" as string]: "#e4e4e7",
                    }}
                  >
                    <Code lines={curlLines} />
                  </div>
                </Window>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Traffic & Telemetry */}
      {activeTab === "telemetry" && (() => {
        const status = telemetry?.backendStatus;
        const statusTone =
          status?.status === "healthy" ? "success" : status?.status === "degraded" ? "warning" : "neutral";
        const statusLabel =
          status?.status === "healthy"
            ? "Healthy"
            : status?.status === "degraded"
            ? "Degraded"
            : "Unreachable";

        const formatUptime = (sec?: number | null) => {
          if (typeof sec !== "number" || sec < 0) return "—";
          if (sec < 60) return `${sec}s`;
          const mins = Math.floor(sec / 60);
          if (mins < 60) return `${mins}m`;
          const hrs = Math.floor(mins / 60);
          return `${hrs}h ${mins % 60}m`;
        };

        const handleRefreshTelemetry = async () => {
          if (telemetryRefreshing) return;
          setTelemetryRefreshing(true);
          try {
            const telData = await apiRequest<any>("/api/v1/telemetry/stats");
            if (telData) setTelemetry(telData);
          } catch {
            // Preserve existing snapshot on transient error
          } finally {
            setTelemetryRefreshing(false);
          }
        };

        return (
          <div className="space-y-5">
            <div className="bg-white border border-black/[0.07] rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0">
                    <Server className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[14.5px] font-semibold text-[#0A0A0A]">
                        Infrastructure &amp; origin telemetry
                      </h2>
                      <Badge tone={statusTone} dot>
                        {statusLabel}
                      </Badge>
                    </div>
                    <p className="text-[12.5px] text-[#737373] mt-0.5">
                      Live PostgreSQL &amp; Redis round-trip probes and deployment access attribution.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRefreshTelemetry}
                  disabled={telemetryRefreshing}
                  className="btn-vibrant-white text-[12px] font-medium px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#737373] ${telemetryRefreshing ? "animate-spin" : ""}`} />
                  <Swap id={telemetryRefreshing ? "probing" : "idle"}>
                    <span className="whitespace-nowrap">
                      {telemetryRefreshing ? "Probing..." : "Probe telemetry"}
                    </span>
                  </Swap>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[12px] font-mono">
                <div className="bg-[#FAFAFA] border border-black/[0.06] px-3 py-2.5 rounded-xl">
                  <span className="text-[11px] font-sans text-[#737373] block mb-0.5">API uptime</span>
                  <span className="font-semibold text-[#0A0A0A]">{formatUptime(status?.uptimeSeconds)}</span>
                </div>
                <div className="bg-[#FAFAFA] border border-black/[0.06] px-3 py-2.5 rounded-xl">
                  <span className="text-[11px] font-sans text-[#737373] block mb-0.5">Process RSS</span>
                  <span className="font-semibold text-[#0A0A0A]">
                    {typeof status?.memoryMb === "number" ? `${status.memoryMb} MB` : "—"}
                  </span>
                </div>
                <div className="bg-[#FAFAFA] border border-black/[0.06] px-3 py-2.5 rounded-xl">
                  <span className="text-[11px] font-sans text-[#737373] block mb-0.5">PostgreSQL</span>
                  <span className={`font-semibold ${status?.postgres === "up" ? "text-emerald-700" : "text-[#0A0A0A]"}`}>
                    {status?.postgres === "up" && typeof status?.postgresLatencyMs === "number"
                      ? `up · ${status.postgresLatencyMs}ms`
                      : status?.postgres || "—"}
                  </span>
                </div>
                <div className="bg-[#FAFAFA] border border-black/[0.06] px-3 py-2.5 rounded-xl">
                  <span className="text-[11px] font-sans text-[#737373] block mb-0.5">Redis ZSET</span>
                  <span className={`font-semibold ${status?.redis === "up" ? "text-emerald-700" : "text-[#0A0A0A]"}`}>
                    {status?.redis === "up" && typeof status?.redisLatencyMs === "number"
                      ? `up · ${status.redisLatencyMs}ms`
                      : status?.redis || "—"}
                  </span>
                </div>
                <div className="bg-[#FAFAFA] border border-black/[0.06] px-3 py-2.5 rounded-xl col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-sans text-[#737373] block mb-0.5">Total hits</span>
                  <span className="font-semibold text-[#0A0A0A]">
                    {typeof telemetry?.totalVisits === "number" ? telemetry.totalVisits.toLocaleString() : "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Referrer Sources */}
              <div className="bg-white border border-black/[0.07] rounded-2xl p-5">
                <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
                  <h3 className="text-[13.5px] font-semibold text-[#0A0A0A] flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-[#737373]" />
                    <span>Traffic sources</span>
                  </h3>
                  <span className="text-[11.5px] text-[#737373] font-mono">
                    {telemetry?.topReferrers?.length ?? 0} channels
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {!telemetry?.topReferrers || telemetry.topReferrers.length === 0 ? (
                    <div className="py-8 text-center text-[12.5px] text-[#737373]">
                      No traffic origins logged yet.
                    </div>
                  ) : (
                    telemetry.topReferrers.map((refItem: any) => {
                      const total = Math.max(1, telemetry.totalVisits || 1);
                      const ratio = Math.min(1, refItem.count / total);
                      const pct = Math.round(ratio * 100);
                      return (
                        <div key={refItem.source} className="space-y-1.5">
                          <div className="flex items-center justify-between text-[12px] font-mono">
                            <span className="text-[#0A0A0A] font-medium truncate pr-2">
                              {refItem.source.includes("peerlist") ? "Peerlist Project" : refItem.source}
                            </span>
                            <span className="text-[#737373] shrink-0">
                              {refItem.count} ({pct}%)
                            </span>
                          </div>
                          <Meter value={Math.max(ratio, 0.04)} tone="ink" />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Routes & Regions */}
              <div className="bg-white border border-black/[0.07] rounded-2xl p-5">
                <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
                  <h3 className="text-[13.5px] font-semibold text-[#0A0A0A] flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-[#737373]" />
                    <span>Top routes &amp; regions</span>
                  </h3>
                  <span className="text-[11.5px] text-[#737373] font-mono">
                    {telemetry?.topCountries?.length ?? 0} regions
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {(!telemetry?.topPaths || telemetry.topPaths.length === 0) &&
                  (!telemetry?.topCountries || telemetry.topCountries.length === 0) ? (
                    <div className="py-8 text-center text-[12.5px] text-[#737373]">
                      No route or region hits logged yet.
                    </div>
                  ) : (
                    <>
                      {telemetry?.topPaths?.slice(0, 4).map((pItem: any) => {
                        const total = Math.max(1, telemetry.totalVisits || 1);
                        const ratio = Math.min(1, pItem.count / total);
                        const pct = Math.round(ratio * 100);
                        return (
                          <div key={pItem.path} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[12px] font-mono">
                              <span className="text-[#0A0A0A] font-medium truncate pr-2">{pItem.path}</span>
                              <span className="text-[#737373] shrink-0">
                                {pItem.count} ({pct}%)
                              </span>
                            </div>
                            <Meter value={Math.max(ratio, 0.04)} tone="success" />
                          </div>
                        );
                      })}
                      {telemetry?.topCountries?.length > 0 && (
                        <div className="pt-2 border-t border-black/[0.05] flex flex-wrap gap-1.5">
                          {telemetry.topCountries.slice(0, 6).map((cItem: any) => (
                            <span
                              key={cItem.country}
                              className="text-[11px] font-mono bg-[#FAFAFA] border border-black/[0.07] text-[#525252] px-2 py-0.5 rounded-md"
                            >
                              {cItem.country === "IN"
                                ? "India (IN)"
                                : cItem.country === "US"
                                ? "United States (US)"
                                : cItem.country}
                              {" · "}
                              {cItem.count}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Recent Live Access Stream */}
            <div className="bg-white border border-black/[0.07] rounded-2xl p-5">
              <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
                <h3 className="text-[13.5px] font-semibold text-[#0A0A0A]">Recent access stream</h3>
                <span className="text-[11.5px] text-[#737373] font-mono">Last 20 hits</span>
              </div>

              <div className="mt-2 divide-y divide-black/[0.04]">
                {!telemetry?.recentVisits || telemetry.recentVisits.length === 0 ? (
                  <div className="py-8 text-center text-[12.5px] text-[#737373]">
                    No recent visits logged yet.
                  </div>
                ) : (
                  telemetry.recentVisits.map((v: any, idx: number) => {
                    const dateStr = v.timestamp ? new Date(v.timestamp).toLocaleTimeString() : "";
                    return (
                      <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-[12px] font-mono">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          <span className="text-[#0A0A0A] font-medium truncate">{v.path}</span>
                          <span className="text-[#A1A1A1] text-[11px] shrink-0">via</span>
                          <span className="text-[#737373] bg-[#FAFAFA] px-1.5 py-0.5 rounded border border-black/[0.06] text-[11px] truncate">
                            {v.referrer}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[#737373] shrink-0">
                          <span>{v.country || "Local / Direct"}</span>
                          <span>{dateStr}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Admit Cohort Modal */}
      {showAdmitModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-black/[0.08] rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#0A0A0A]">Admit cohort to beta</h2>
              <p className="text-[12.5px] text-[#737373] mt-1">
                Grant access to the top-ranked verified participants on this waitlist.
              </p>
            </div>

            <form onSubmit={handleAdmitCohortSubmit} className="space-y-4 text-[12.5px]">
              <div>
                <label className="text-[#0A0A0A] font-medium block mb-1.5">
                  Participants to admit
                </label>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[10, 25, 50].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setAdmitCount(num)}
                      className={`py-2 px-3 rounded-xl border text-[12px] font-medium transition cursor-pointer ${
                        admitCount === num
                          ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                          : "bg-[#FAFAFA] border-black/[0.08] text-[#737373] hover:text-[#0A0A0A]"
                      }`}
                    >
                      Top {num}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  value={admitCount}
                  onChange={(e) => setAdmitCount(Number(e.target.value))}
                  min={1}
                  max={500}
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-black/40 focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              {admitSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-medium">
                  {admitSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.06]">
                <button
                  type="button"
                  onClick={() => setShowAdmitModal(false)}
                  className="btn-vibrant-white px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={admitting}
                  className="btn-vibrant-dark px-4 py-1.5 text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
                >
                  <Swap id={admitting ? "admitting" : "ready"}>
                    <span className="whitespace-nowrap">
                      {admitting ? "Admitting..." : `Admit top ${admitCount}`}
                    </span>
                  </Swap>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Campaign Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-black/[0.08] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h2 className="text-[16px] font-semibold text-[#0A0A0A]">Create launch campaign</h2>
            <form onSubmit={handleCreateCampaign} className="space-y-3.5 text-[12.5px]">
              <div>
                <label className="text-[#0A0A0A] font-medium block mb-1">Campaign name</label>
                <input
                  type="text"
                  value={newCampaignName}
                  onChange={(e) => setNewCampaignName(e.target.value)}
                  placeholder="Beta Launch Waitlist"
                  required
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-black/40 focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#0A0A0A] font-medium flex items-center gap-1.5">
                    <span>Referral skip value (hours)</span>
                    <span className="relative group cursor-help inline-flex items-center">
                      <Info className="w-3.5 h-3.5 text-[#737373] hover:text-[#0A0A0A]" />
                      <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 hidden group-hover:block w-64 p-2.5 bg-[#09090B] text-zinc-200 text-[11px] rounded-lg shadow-xl z-50 leading-relaxed font-sans pointer-events-none">
                        Each verified referral subtracts this number of hours from the user&apos;s signup timestamp, moving them ahead in line.
                      </span>
                    </span>
                  </label>
                  <span className="text-[11px] text-[#737373] font-mono">Default: 24h</span>
                </div>
                <input
                  type="number"
                  value={newBonusHours}
                  onChange={(e) => setNewBonusHours(Number(e.target.value))}
                  min={1}
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              <div className="bg-[#FAFAFA] border border-black/[0.08] rounded-xl p-3 flex items-start gap-3 select-none">
                <input
                  type="checkbox"
                  id="require-email-verification"
                  checked={newRequireVerification}
                  onChange={(e) => setNewRequireVerification(e.target.checked)}
                  className="mt-0.5 rounded border-black/20 text-[#0A0A0A] cursor-pointer"
                />
                <label htmlFor="require-email-verification" className="cursor-pointer">
                  <span className="font-semibold text-[#0A0A0A] block text-[12.5px]">
                    Require email verification (double opt-in)
                  </span>
                  <span className="text-[#737373] text-[11.5px] block leading-relaxed mt-0.5">
                    Referrers only jump the queue once the referred subscriber confirms their email.
                  </span>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#0A0A0A] font-medium">Allowed domains (optional)</label>
                  <span className="text-[11px] text-[#737373] font-mono">Comma-separated</span>
                </div>
                <input
                  type="text"
                  value={newAllowedDomains}
                  onChange={(e) => setNewAllowedDomains(e.target.value)}
                  placeholder="https://acme.dev, https://app.acme.dev"
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#0A0A0A] font-medium">Webhook URL (optional)</label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setActiveTab("embed");
                      setTimeout(() => {
                        const el = document.getElementById("webhook-guide-card");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }, 150);
                    }}
                    className="text-[11.5px] text-[#0A0A0A] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Specs &amp; payloads →</span>
                  </button>
                </div>
                <input
                  type="url"
                  value={newWebhookUrl}
                  onChange={(e) => setNewWebhookUrl(e.target.value)}
                  placeholder="https://api.yourdomain.com/webhooks/queuejump"
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.06]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-vibrant-white px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCampaign}
                  className="btn-vibrant-dark px-4 py-1.5 text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
                >
                  <Swap id={creatingCampaign ? "creating" : "ready"}>
                    <span className="whitespace-nowrap">
                      {creatingCampaign ? "Creating..." : "Create campaign"}
                    </span>
                  </Swap>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Campaign Settings Modal */}
      {showSettingsModal && selectedCampaign && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-black/[0.08] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0A0A0A]">Campaign settings</h2>
                <p className="text-[12px] text-[#737373] mt-0.5">
                  Update rank scoring, domain restrictions, and webhook delivery.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-lg text-[#737373] hover:text-[#0A0A0A] hover:bg-black/[0.04] cursor-pointer"
              >
                <Icon name="close" size={14} />
              </button>
            </div>

            <form onSubmit={handleUpdateCampaign} className="space-y-3.5 text-[12.5px]">
              <div>
                <label className="text-[#0A0A0A] font-medium block mb-1">Campaign name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#0A0A0A] font-medium">Referral skip value (hours)</label>
                  <span className="text-[11px] text-[#737373] font-mono">
                    {(editBonusHours * 3600).toLocaleString()}s bonus
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={editBonusHours}
                  onChange={(e) => setEditBonusHours(Number(e.target.value))}
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none"
                />
              </div>

              <div>
                <label className="text-[#0A0A0A] font-medium block mb-1">
                  Allowed embed origins (optional)
                </label>
                <input
                  type="text"
                  value={editAllowedDomains}
                  onChange={(e) => setEditAllowedDomains(e.target.value)}
                  placeholder="https://acme.dev, https://app.acme.dev"
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none font-mono text-[12px]"
                />
              </div>

              <div>
                <label className="text-[#0A0A0A] font-medium block mb-1">Webhook endpoint URL</label>
                <input
                  type="url"
                  value={editWebhookUrl}
                  onChange={(e) => setEditWebhookUrl(e.target.value)}
                  placeholder="https://api.yourdomain.com/webhooks/queuejump"
                  className="w-full bg-[#FAFAFA] border border-black/[0.08] focus:border-[#0A0A0A] focus:bg-white rounded-xl px-3 py-2 text-[#0A0A0A] outline-none font-mono text-[12px]"
                />
              </div>

              {selectedCampaign.webhookSecret && (
                <div>
                  <label className="text-[#0A0A0A] font-medium block mb-1">Webhook signing secret</label>
                  <div className="flex items-center gap-1.5 bg-[#FAFAFA] border border-black/[0.08] rounded-xl px-3 py-1.5 font-mono text-[11.5px]">
                    <span className="flex-1 truncate text-[#0A0A0A] select-all">
                      {showWebhookSecret
                        ? selectedCampaign.webhookSecret
                        : `whsec_••••••••••••${selectedCampaign.webhookSecret.slice(-6)}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                      className="p-1 text-[#737373] hover:text-[#0A0A0A] cursor-pointer"
                    >
                      {showWebhookSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(selectedCampaign.webhookSecret || "", "whsec")}
                      className="p-1 text-[#737373] hover:text-[#0A0A0A] cursor-pointer"
                    >
                      {copiedKey === "whsec" ? (
                        <Icon name="check" size={13} className="text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-[#FAFAFA] border border-black/[0.08] rounded-xl p-3 flex items-start gap-3 select-none">
                <input
                  type="checkbox"
                  id="edit-require-verification"
                  checked={editRequireVerification}
                  onChange={(e) => setEditRequireVerification(e.target.checked)}
                  className="mt-0.5 rounded border-black/20 text-[#0A0A0A] cursor-pointer"
                />
                <label htmlFor="edit-require-verification" className="cursor-pointer">
                  <span className="font-semibold text-[#0A0A0A] block text-[12.5px]">
                    Require email verification (double opt-in)
                  </span>
                  <span className="text-[#737373] text-[11.5px] block leading-relaxed mt-0.5">
                    Referrals count only after subscribers click their confirmation link.
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-black/[0.06]">
                {!selectedCampaign.isDemo ? (
                  confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDeleteCampaign}
                        disabled={deletingCampaign}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[12px] font-medium hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                      >
                        {deletingCampaign ? "Deleting..." : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-[12px] text-[#737373] hover:text-[#0A0A0A] cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="text-[12px] text-rose-600 hover:text-rose-700 font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete campaign</span>
                    </button>
                  )
                ) : (
                  <span className="text-[11.5px] text-[#8C8C8C]">Demo campaign locked</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="btn-vibrant-white px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="btn-vibrant-dark px-4 py-1.5 text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Swap id={savingSettings ? "saving" : "save"}>
                      <span className="whitespace-nowrap">
                        {savingSettings ? "Saving..." : "Save changes"}
                      </span>
                    </Swap>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
