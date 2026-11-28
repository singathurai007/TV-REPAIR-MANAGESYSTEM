"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ThemeSwitcher from "@/component/theme-toggle";
import { getMyLeads, getStatuses, setLeadStatus as saveLeadStatus, FREE_PLAN } from "@/lib/mechanic-plan";
import MobileTopBar from "@/component/MobileTopBar";
import Sidebar from "@/component/Sidebar";
import StatusModal from "@/component/StatusModal";

const Icon = ({ children, size = 18, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {children}
  </svg>
);

const I = {
  users: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  eye: (
    <>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  check: (
    <>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </>
  ),
  user: (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  pin: (
    <>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  doc: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </>
  ),
  cal: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </>
  ),
  tv: (
    <>
      <rect x="2" y="7" width="20" height="13" rx="2" />
      <polyline points="17 2 12 7 7 2" />
    </>
  ),
  wrench: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  ),
  lock: (
    <>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
  crown: <path d="M2 7l5 5 5-8 5 8 5-5-2 12H4L2 7z" />,
  tag: (
    <>
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </>
  ),
  chev: <polyline points="6 9 12 15 18 9" />,
};

const LEAD_TYPES = [
  { key: "all", label: "All Leads" },
  { key: "service", label: "Service Leads" },
  { key: "booking", label: "Booking Leads" },
];

// "booking" = the lead reached the last-ranked status (the completed one)
const getLeadCategory = (l, doneName) => {
  if (l?.leadType === "booking" || l?.type === "booking" || (doneName && l?.status === doneName)) return "booking";
  return "service";
};

const AV = ["#06b6d4", "#ec4899", "#f59e0b", "#10b981", "#6366f1", "#ef4444", "#8b5cf6", "#0ea5e9"];
const initials = (n = "") =>
  n
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "CU";
const avColor = (id) => AV[(parseInt(String(id).replace(/\D/g, ""), 10) || 0) % AV.length];

const PILL = {
  New: "bg-[rgba(220,38,38,0.14)] text-[#ef4444]",
  Viewed: "bg-[rgba(59,130,246,0.14)] text-[#3b82f6]",
  Contacted: "bg-[rgba(234,179,8,0.16)] text-[#ca8a04]",
  "Lead Success": "bg-[rgba(139,92,246,0.16)] text-[#8b5cf6]",
  Booked: "bg-[rgba(22,163,74,0.16)] text-[#16a34a]",
  Pending: "bg-[rgba(245,158,11,0.16)] text-[#d97706]",
};
// statuses the shop creates get a colour from this list (full class names, Tailwind needs them written out)
const PILL_EXTRA = [
  "bg-[rgba(6,182,212,0.16)] text-[#0891b2]",
  "bg-[rgba(236,72,153,0.16)] text-[#db2777]",
  "bg-[rgba(99,102,241,0.16)] text-[#6366f1]",
  "bg-[rgba(20,184,166,0.16)] text-[#0d9488]",
  "bg-[rgba(249,115,22,0.16)] text-[#ea580c]",
];
const pillOf = (name = "") =>
  PILL[name] || PILL_EXTRA[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PILL_EXTRA.length];

const STAT_TONE = {
  red: { c: "text-[#ef4444]", bg: "bg-[rgba(239,68,68,0.14)]", st: "#ef4444" },
  blue: { c: "text-[#3b82f6]", bg: "bg-[rgba(59,130,246,0.14)]", st: "#3b82f6" },
  green: { c: "text-[#16a34a]", bg: "bg-[rgba(22,163,74,0.16)]", st: "#16a34a" },
  violet: { c: "text-[#8b5cf6]", bg: "bg-[rgba(139,92,246,0.16)]", st: "#8b5cf6" },
};

const SPARK = [
  "M0 30 C 20 22, 35 34, 55 26 S 90 14, 110 22 S 150 30, 170 24 S 200 20, 220 26",
  "M0 34 C 25 36, 40 20, 65 24 S 100 34, 125 22 S 165 18, 190 26 S 210 24, 220 24",
  "M0 36 C 20 34, 40 26, 70 28 S 110 20, 140 14 S 190 12, 220 8",
  "M0 32 C 25 30, 45 20, 75 24 S 120 30, 150 20 S 195 14, 220 20",
];

const CARD =
  "rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)]";

export default function MechanicLeadsPage() {
  const [role, setRole] = useState("owner");            // "owner" | "employee" (from the backend)
  const [statuses, setStatuses] = useState([]);          // [{ name, rank, used }] created by the shop owner
  const [modalOpen, setModalOpen] = useState(false);
  const loadSeq = useRef(0);                           // a late (old) refresh must never overwrite a newer status list
  const [saveMsg, setSaveMsg] = useState("");
  const [leads, setLeads] = useState([]);
  const [locked, setLocked] = useState([]);
  const [plan, setPlan] = useState(FREE_PLAN);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [leadType, setLeadType] = useState("all");

  useEffect(() => {
    let live = true;
    const load = () => {
      const mine = ++loadSeq.current;
      return Promise.all([getMyLeads(), getStatuses()])
        .then(([d, st]) => {
          if (!live || mine !== loadSeq.current) return;
          setRole(d.role || "owner");
          setStatuses(st);
          setPlan({ ...d.plan, limit: d.plan.limit == null ? Infinity : d.plan.limit });
          setLeads(d.leads || []);
          setLocked(d.locked || []);
          setSelectedId((cur) => cur ?? d.leads?.[0]?.id ?? null);
          setError("");
        })
        .catch((e) => live && setError(e.message))
        .finally(() => live && setLoading(false));
    };
    load();
    window.addEventListener("focus", load);
    return () => {
      live = false;
      window.removeEventListener("focus", load);
    };
  }, []);

  const isOwner = role === "owner";
  const flow = useMemo(() => [...statuses].sort((a, b) => a.rank - b.rank).map((x) => x.name), [statuses]); // dropdown order = rank
  const doneName = useMemo(() => flow[flow.length - 1] || "", [flow]); // last rank = completed
  const limit = plan.limit;
  const unlimited = !Number.isFinite(limit);
  const unlocked = leads;
  const lockedCount = locked.length;
  const total = leads.length + lockedCount;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unlocked.filter((l) => {
      const matchesType = leadType === "all" || getLeadCategory(l, doneName) === leadType;
      const matchesStatus = status === "All" || l.status === status;
      const matchesQuery =
        !q ||
        (l.name || "").toLowerCase().includes(q) ||
        (l.area || "").toLowerCase().includes(q) ||
        (l.phone || "").replace(/\s/g, "").includes(q.replace(/\s/g, ""));
      return matchesType && matchesStatus && matchesQuery;
    });
  }, [unlocked, query, status, leadType, doneName]);

  const lead =
    shown.find((l) => l.id === selectedId) ||
    unlocked.find((l) => l.id === selectedId) ||
    shown[0] ||
    unlocked[0];

  const patchLead = (id, st) => setLeads((p) => p.map((l) => (l.id === id ? { ...l, status: st } : l)));
  const open = (id) => {
    setSelectedId(id);
    const cur = unlocked.find((l) => l.id === id);
    if (cur?.status === "New") {
      patchLead(id, "Viewed");
      saveLeadStatus(id, "Viewed").catch(() => patchLead(id, "New"));
    }
  };

  // MY status for this lead (saved by the backend for this user only; other team members keep their own)
  const setLeadStatus = (id, next) => {
    const prev = unlocked.find((l) => l.id === id)?.status;
    patchLead(id, next);
    setSaveMsg("");
    saveLeadStatus(id, next)
      .then(() => setSaveMsg(`Status saved: ${next}`))
      .catch((e) => { patchLead(id, prev); setSaveMsg(e.message); });
  };

  const count = (s) => unlocked.filter((l) => l.status === s).length;
  const inProgress = leads.filter((l) => l.status !== "New" && l.status !== "Viewed" && l.status !== doneName).length;
  const stats = [
    { label: "Total Leads", value: unlocked.length, tone: "red", icon: I.users },
    { label: "New / Viewed", value: count("New") + count("Viewed"), tone: "blue", icon: I.eye },
    { label: "In Progress", value: inProgress, tone: "violet", icon: I.clock },
    { label: doneName || "Completed", value: doneName ? count(doneName) : 0, tone: "green", icon: I.check },
  ];

  const pct = unlimited
    ? 100
    : Math.min(100, Math.round((unlocked.length / Math.max(1, total)) * 100));

  return (
    <div className="um-layout">
      <Sidebar active="leads" role={role} planName={plan.name} />
      <MobileTopBar logo="/logo.png" title="TV Repair" />

      <main className="um-main">
        <div className="um-container flex flex-col gap-5">
          <header className={`${CARD} flex items-center gap-4 px-5 py-4`}>
            <span className="flex h-[3.4rem] w-[3.4rem] shrink-0 items-center justify-center rounded-2xl border border-[rgba(239,68,68,0.45)] bg-[rgba(239,68,68,0.1)] text-[#ef4444]">
              <Icon size={26}>{I.users}</Icon>
            </span>
            <div className="min-w-0 flex-auto">
              <h1 className="m-0 text-[1.65rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                Customer <span className="text-[#ef4444]">Leads</span>
              </h1>
              <p className="m-0 mt-0.5 truncate text-[0.85rem] text-[var(--text-muted)]">
                View and manage customer inquiries
              </p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.1)] px-3 py-1.5 text-[0.78rem] font-bold text-[#ef4444] sm:inline-flex">
              <Icon size={14}>{I.crown}</Icon>
              {isOwner ? plan.name : "Team member"}
            </span>
            <ThemeSwitcher />
          </header>

          <section aria-label="Lead summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {stats.map((s, i) => {
              const t = STAT_TONE[s.tone];
              return (
                <div
                  key={s.label}
                  className={`${CARD} relative flex min-h-[7.4rem] items-start gap-3.5 overflow-hidden px-4 py-4 max-sm:flex-col max-sm:gap-2`}
                >
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${t.bg} ${t.c}`}>
                    <Icon size={22}>{s.icon}</Icon>
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-[0.85rem] font-semibold text-[var(--text-secondary)]">
                      {s.label}
                    </p>
                    <strong className="block text-[1.9rem] font-extrabold leading-tight text-[var(--text-primary)]">
                      {s.value}
                    </strong>
                  </div>
                  <svg
                    viewBox="0 0 220 44"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-9 w-full"
                    aria-hidden="true"
                  >
                    <path
                      d={SPARK[i]}
                      fill="none"
                      stroke={t.st}
                      strokeWidth="2"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
              );
            })}
          </section>

          <section className={`${CARD} flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4`} aria-label="Your plan">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(239,68,68,0.12)] text-[#ef4444]">
              <Icon size={22}>{I.crown}</Icon>
            </span>
            <div className="min-w-[12rem] flex-1">
              <p className="m-0 flex flex-wrap items-center gap-x-2 text-[0.95rem] font-extrabold text-[var(--text-primary)]">
                <span>{isOwner ? plan.name : "Shop plan"}</span>
                <span className="font-semibold text-[var(--text-muted)]">
                  · {unlimited ? "All leads unlocked" : `You can open ${limit} leads`}
                </span>
                {isOwner && plan.expiry && plan.expiry !== '-' && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-muted)]">
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-[#ef4444]">
                      <Icon size={14} className="text-[#ef4444]">{I.cal}</Icon>
                      Expires: <strong className="font-bold text-[var(--text-primary)]">{plan.expiry}</strong>
                    </span>
                  </span>
                )}
              </p>
              <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#fb0d0d] to-[#dc2626] transition-[width] duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="m-0 mt-1.5 text-[0.78rem] text-[var(--text-muted)]">
                {unlimited
                  ? `${total} of ${total} leads available`
                  : `${unlocked.length} of ${total} leads unlocked${lockedCount ? ` · ${lockedCount} locked` : ""}`}
              </p>
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="ml-auto inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[rgba(239,68,68,0.45)] bg-[rgba(239,68,68,0.1)] px-4 text-[0.85rem] font-bold text-[#ef4444] transition hover:bg-[rgba(239,68,68,0.18)]"
              >
                <Icon size={16}>{I.tag}</Icon>
                Add Status
              </button>
            )}
          </section>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
            <section className={`${CARD} flex min-w-0 flex-col p-5 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)]`} aria-label="Recent customer leads">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="m-0 text-[1.05rem] font-extrabold text-[var(--text-primary)]">
                  Recent Customer Leads
                </h2>
                <span className="text-[0.82rem] font-bold text-[#ef4444]">
                  {unlocked.length} of {total}
                </span>
              </div>


              <div className="mb-3 flex gap-2.5">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-[var(--text-muted)] focus-within:border-[var(--accent)]">
                  <Icon size={16}>{I.search}</Icon>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, mobile, area"
                    aria-label="Search leads"
                    className="min-w-0 flex-1 border-0 bg-transparent text-[0.85rem] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                  />
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  aria-label="Status flow filter"
                  className="h-11 shrink-0 cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-[0.85rem] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {["All", "New", "Viewed", ...flow].map((s) => (
                    <option key={s} value={s}>
                      {s === "All" ? "All Status" : s}
                    </option>
                  ))}
                </select>
              </div>

              <ul className="m-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-0 pr-1 max-xl:max-h-[28rem]">
                {loading && (
                  <li className="px-4 py-8 text-center text-[0.85rem] text-[var(--text-muted)]">
                    Loading leads...
                  </li>
                )}
                {error && (
                  <li className="px-4 py-8 text-center text-[0.85rem] text-[#ef4444]">
                    {error}
                  </li>
                )}
                {!loading && !error && shown.length === 0 && (
                  <li className="rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-[0.85rem] text-[var(--text-muted)]">
                    No leads match your search.
                  </li>
                )}
                {shown.map((l) => {
                  const on = lead && l.id === lead.id;
                  const categoryLabel = getLeadCategory(l, doneName) === "booking" ? "Booking" : "Service";
                  return (
                    <li key={l.id}>
                      <button
                        type="button"
                        onClick={() => open(l.id)}
                        aria-current={on ? "true" : undefined}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${on
                          ? "border-[#ef4444] bg-[rgba(239,68,68,0.1)]"
                          : "border-transparent bg-transparent hover:bg-[var(--bg-surface)]"
                          }`}
                      >
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[0.85rem] font-extrabold text-white"
                          style={{ background: avColor(l.id) }}
                        >
                          {initials(l.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <strong className="block truncate text-[0.95rem] font-bold text-[var(--text-primary)]">
                            {l.name}
                          </strong>
                          <span className="block truncate text-[0.8rem] text-[var(--text-secondary)]">
                            {l.phone}
                          </span>
                          <span className="block truncate text-[0.78rem] text-[var(--text-muted)]">
                            {l.area} · {categoryLabel}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1.5">
                          <span className="text-[0.72rem] text-[var(--text-muted)]">{l.ago}</span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[0.72rem] font-bold ${pillOf(l.status)
                              }`}
                          >
                            {l.status}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}

                {lockedCount > 0 &&
                  !query &&
                  status === "All" &&
                  leadType === "all" &&
                  locked.map((l) => (
                    <li key={l.id}>
                      <Link
                        href={isOwner ? "/Subscription" : "#"}
                        className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--border)] px-3.5 py-3 no-underline transition hover:border-[#ef4444]"
                        title={isOwner ? "Upgrade your plan to unlock this lead" : "Ask the shop owner to upgrade the plan"}
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface-2)] text-[var(--text-muted)]">
                          <Icon size={18}>{I.lock}</Icon>
                        </span>
                        <span className="min-w-0 flex-1 select-none">
                          <strong className="block truncate text-[0.95rem] font-bold text-[var(--text-primary)] blur-[5px]">
                            Customer Name
                          </strong>
                          <span className="block truncate text-[0.8rem] text-[var(--text-secondary)] blur-[5px]">
                            +91 98765 43210
                          </span>
                          <span className="block truncate text-[0.78rem] text-[var(--text-muted)]">
                            {l.area}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full bg-[rgba(239,68,68,0.12)] px-2.5 py-1 text-[0.72rem] font-bold text-[#ef4444]">
                          Locked
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>

              {lockedCount > 0 && !isOwner && (
                <p className="m-0 mt-3 flex items-center justify-center gap-2 rounded-xl bg-[rgba(239,68,68,0.1)] px-4 py-3 text-[0.82rem] font-bold text-[#ef4444]">
                  <Icon size={15}>{I.lock}</Icon>
                  {lockedCount} more {lockedCount === 1 ? "lead is" : "leads are"} locked on the shop plan
                </p>
              )}
              {lockedCount > 0 && isOwner && (
                <Link
                  href="/Subscription"
                  className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[rgba(239,68,68,0.1)] px-4 py-3 text-[0.82rem] font-bold text-[#ef4444] no-underline transition hover:bg-[rgba(239,68,68,0.18)]"
                >
                  <Icon size={15}>{I.lock}</Icon>
                  Upgrade to unlock {lockedCount} more {lockedCount === 1 ? "lead" : "leads"}
                </Link>
              )}
            </section>

            {lead ? (
              <div className="flex min-w-0 flex-col gap-5">
                <section className={`${CARD} overflow-hidden`} aria-label="Customer">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#d41f1f] to-[#c21414] px-5 py-3.5 text-white">
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon size={24}>{I.user}</Icon>
                      <h2 className="m-0 truncate text-[1.15rem] font-extrabold">{lead.name}</h2>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[0.72rem] font-bold">
                        {lead.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <a
                        href={`tel:${(lead.phone || "").replace(/\s/g, "")}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-[0.82rem] font-bold text-[#c21414] no-underline transition hover:brightness-95"
                      >
                        <Icon size={15}>{I.phone}</Icon>
                        Call Customer
                      </a>
                      <label className="relative inline-flex h-9 items-center">
                        <span className="sr-only">My status for this lead</span>
                        <select
                          key={flow.join("|")}
                          aria-label="Update lead status"
                          value={flow.includes(lead.status) ? lead.status : ""}
                          onChange={(e) => e.target.value && setLeadStatus(lead.id, e.target.value)}
                          className="h-9 min-w-[10.5rem] cursor-pointer appearance-none rounded-lg border border-white/80 bg-white/15 py-0 pl-4 pr-9 text-[0.82rem] font-bold text-white outline-none transition hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70 [&>option]:bg-white [&>option]:text-[#0f172a]"
                        >
                          <option value="" disabled>Update status</option>
                          {flow.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <span className="pointer-events-none absolute right-3 text-white">
                          <Icon size={14}>{I.chev}</Icon>
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="grid gap-6 p-5 md:grid-cols-[minmax(11rem,16rem)_minmax(0,1fr)]">
                    <div className="relative mx-auto flex w-full max-w-[16rem] items-center justify-center rounded-2xl bg-[var(--bg-surface)] py-6">
                      <svg viewBox="0 0 200 170" className="h-auto w-[88%]" aria-hidden="true">
                        <path
                          d="M70 34c18-16 42-16 60 0M82 46c11-9 25-9 36 0"
                          fill="none"
                          stroke="#22c55e"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                        <circle cx="100" cy="58" r="5" fill="#22c55e" />
                        <rect x="14" y="70" width="172" height="88" rx="10" fill="#1d4ed8" />
                        <rect x="22" y="78" width="156" height="68" rx="6" fill="#38bdf8" />
                        <text
                          x="34"
                          y="124"
                          fontSize="40"
                          fontWeight="800"
                          fill="#e0f2fe"
                          fontFamily="system-ui, sans-serif"
                        >
                          TV
                        </text>
                        <rect x="150" y="96" width="14" height="40" rx="5" fill="#1e293b" />
                        <circle cx="157" cy="104" r="2.5" fill="#ef4444" />
                        <rect x="70" y="158" width="60" height="6" rx="3" fill="#1d4ed8" />
                      </svg>
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-1 text-[0.7rem] font-bold text-white">
                        <Icon size={12}>{I.check}</Icon>
                        Verified Lead
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="m-0 mb-2 text-[1.05rem] font-extrabold text-[var(--text-primary)]">
                        Customer Information
                      </h3>
                      <dl className="m-0 grid grid-cols-[6.2rem_minmax(0,1fr)] gap-y-1.5 text-[0.9rem]">
                        <dt className="text-[var(--text-muted)]">Name :</dt>
                        <dd className="m-0 font-bold text-[var(--text-primary)]">{lead.name}</dd>
                        <dt className="text-[var(--text-muted)]">Contact :</dt>
                        <dd className="m-0 font-bold text-[var(--text-primary)]">{lead.phone}</dd>
                        <dt className="text-[var(--text-muted)]">Location :</dt>
                        <dd className="m-0 font-bold text-[var(--text-primary)]">
                          {lead.area}, {lead.city}
                        </dd>
                      </dl>
                      <hr className="my-4 border-0 border-t border-[var(--border)]" />
                      <h3 className="m-0 mb-2.5 text-[1.05rem] font-extrabold text-[var(--text-primary)]">
                        Services Requested
                      </h3>
                      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
                        {(lead.services || []).map((s) => (
                          <li
                            key={s}
                            className="flex items-center gap-2 text-[0.9rem] font-medium text-[var(--text-primary)]"
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16a34a] text-white">
                              <Icon size={12}>
                                <polyline points="20 6 9 17 4 12" />
                              </Icon>
                            </span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>

                <section className={`${CARD} p-5`} aria-label="Customer lead details">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h2 className="m-0 flex items-center gap-2.5 text-[1.05rem] font-extrabold text-[var(--text-primary)]">
                      <span className="text-[#ef4444]">
                        <Icon size={20}>{I.user}</Icon>
                      </span>
                      Customer Lead Details
                    </h2>
                    <span
                      className={`rounded-full px-3 py-1 text-[0.75rem] font-bold ${pillOf(lead.status)
                        }`}
                    >
                      {lead.status}
                    </span>
                  </div>
                  <p role="status" className="m-0 mb-7 text-[0.76rem] text-[var(--text-muted)]">
                    {saveMsg || "Only you see this status. Other team members have their own."}
                  </p>
                  <dl className="m-0 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                    {[
                      [I.user, "Customer Name", lead.name],
                      [I.doc, "Issue Description", lead.issue],
                      [I.phone, "Phone Number", lead.phone],
                      [I.cal, "Preferred Date", lead.date],
                      [I.pin, "Location", `${lead.area}, ${lead.city}`],
                      [I.clock, "Preferred Time", lead.time],
                      [I.tv, "TV Brand", lead.brand],
                      [I.wrench, "Service Type", lead.service],
                    ].map(([ic, k, v]) => (
                      <div key={k} className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 shrink-0 text-[var(--text-muted)]">
                          <Icon size={18}>{ic}</Icon>
                        </span>
                        <div className="min-w-0">
                          <dt className="text-[0.78rem] text-[var(--text-muted)]">{k}</dt>
                          <dd className="m-0 break-words text-[0.95rem] font-bold text-[var(--text-primary)]">
                            {v}
                          </dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            ) : (
              <section className={`${CARD} p-10 text-center text-[var(--text-muted)]`}>
                Select a lead to see its details.
              </section>
            )}
          </div>
        </div>
      </main>

      <StatusModal
        open={modalOpen}
        statuses={statuses}
        onChange={(list) => { loadSeq.current++; setStatuses(list); }}
        onClose={() => { setModalOpen(false); getStatuses().then(setStatuses).catch(() => { }); }}
      />
    </div>
  );
}
