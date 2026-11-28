"use client";

import React, { useEffect, useMemo, useState } from "react";
import ThemeSwitcher from "@/component/theme-toggle";
import MobileTopBar from "@/component/MobileTopBar";
import Sidebar from "@/component/Sidebar";
import { getMyLeads, getMyPlan } from "@/lib/mechanic-plan";

function formatTimeAgo(dateInput, nowTime = 0) {
  if (!dateInput) return "Recently";
  const date = new Date(dateInput);
  const time = date.getTime();
  if (isNaN(time)) return "Recently";
  if (!nowTime) {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  const diffMs = nowTime - time;
  if (diffMs < 0) return "Just now";
  const diffMins = Math.floor(diffMs / (60 * 1000));
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function computeRangeSeries(leads = [], days = 30, nowTime = 0) {
  const points = days <= 7 ? 7 : 13;
  const red = new Array(points).fill(0);
  const blue = new Array(points).fill(0);
  const labels = [];
  for (let i = 0; i < points; i++) {
    const daysAgo = Math.round(((points - 1 - i) * days) / (points - 1));
    labels.push(daysAgo === 0 ? "Today" : `-${daysAgo}d`);
  }

  if (!nowTime) {
    return { red, blue, labels };
  }

  const bucketMs = (days * 24 * 60 * 60 * 1000) / points;

  for (const l of leads) {
    const dStr = l.createdAt || l.updatedAt;
    if (!dStr) continue;
    const t = new Date(dStr).getTime();
    if (isNaN(t)) continue;
    const diff = nowTime - t;
    if (diff >= 0 && diff < days * 24 * 60 * 60 * 1000) {
      const idx = points - 1 - Math.floor(diff / bucketMs);
      if (idx >= 0 && idx < points) {
        red[idx] += 1;
        if ((l.status || "").toLowerCase() === "booked") {
          blue[idx] += 1;
        }
      }
    }
  }

  return { red, blue, labels };
}

function buildSmoothPath(values, width, height, padX, padY, maxVal) {
  if (!values.length) return "";
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  return values
    .map((v, idx) => {
      const x = padX + (idx / Math.max(1, values.length - 1)) * usableW;
      const ratio = Math.min(1, Math.max(0, v / maxVal));
      const y = padY + usableH - ratio * usableH;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

const SERVICE_COLORS = ["#ef4444", "#f97316", "#eab308", "#3b82f6", "#8b5cf6", "#22c55e"];

export default function MechanicDashboardPage() {
  const [range, setRange] = useState("30d");
  const [activityFilter, setActivityFilter] = useState("All");
  const [activityPage, setActivityPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [leads, setLeads] = useState([]);
  const [lockedCount, setLockedCount] = useState(0);
  const [plan, setPlan] = useState({ name: "Free Plan", limit: 3 });
  const [role, setRole] = useState("owner");
  const [isLoading, setIsLoading] = useState(true);
  const [nowTime, setNowTime] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setNowTime(Date.now());
    async function loadData() {
      try {
        const storedRole =
          typeof window !== "undefined"
            ? localStorage.getItem("auth_user_role") || sessionStorage.getItem("auth_user_role") || "owner"
            : "owner";
        setRole(storedRole);

        const initialPlan = getMyPlan();
        if (initialPlan) setPlan(initialPlan);

        const data = await getMyLeads();
        if (isMounted && data) {
          setLeads(data.leads || []);
          setLockedCount(data.lockedCount || 0);
          if (data.plan) setPlan(data.plan);
        }
      } catch (err) {
        console.error("Dashboard failed to load real leads:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;

  // Real KPI calculations based on actual database leads
  const kpis = useMemo(() => {
    const totalReceived = leads.length + (lockedCount || 0);
    const leadsOpened = leads.length;
    const contacted = leads.filter((l) =>
      ["Contacted", "In Progress", "Lead In Progress", "Follow Up"].includes(l.status)
    ).length;
    const leadSuccess = leads.filter((l) =>
      ["Lead Success", "Success", "Completed"].includes(l.status)
    ).length;
    const booked = leads.filter((l) =>
      ["Booked"].includes(l.status)
    ).length;

    return [
      {
        label: "Leads received",
        value: totalReceived,
        foot: `${totalReceived} customer leads captured`,
        tone: "red",
        link: "View",
      },
      {
        label: "Leads opened",
        value: leadsOpened,
        foot: `Unlocked on ${plan.name || "active plan"}`,
        tone: "blue",
        link: "",
      },
      {
        label: "Contacted",
        value: contacted,
        foot: "Calls & follow-ups active",
        tone: "amber",
        link: "",
      },
      {
        label: "Lead success",
        value: leadSuccess,
        foot: "Qualified repair requests",
        tone: "violet",
        link: "",
      },
      {
        label: "Booked",
        value: booked,
        foot: `${booked} confirmed appointments`,
        tone: "green",
        link: "Leads",
      },
    ];
  }, [leads, lockedCount, plan]);

  // Real trend data for chart
  const { red: seriesRed, blue: seriesBlue, labels } = useMemo(() => {
    return computeRangeSeries(leads, days, nowTime);
  }, [leads, days, nowTime]);

  const chartW = 680;
  const chartH = 220;
  const maxY = Math.max(
    5,
    Math.ceil(Math.max(...seriesRed, ...seriesBlue, 1) / 5) * 5
  );

  const redLine = useMemo(
    () => buildSmoothPath(seriesRed, chartW, chartH, 36, 16, maxY),
    [seriesRed, maxY]
  );
  const blueLine = useMemo(
    () => buildSmoothPath(seriesBlue, chartW, chartH, 36, 16, maxY),
    [seriesBlue, maxY]
  );

  const redArea = redLine
    ? `${redLine} L${chartW - 36},${chartH - 16} L36,${chartH - 16} Z`
    : "";

  // Real popular services computed from leads
  const popularServices = useMemo(() => {
    const map = {};
    for (const l of leads) {
      const name = (l.serviceType || l.service || l.brand || "LED TV Repair").trim();
      map[name] = (map[name] || 0) + 1;
    }
    const list = Object.entries(map).map(([name, count]) => ({ name, count }));
    list.sort((a, b) => b.count - a.count);
    const maxVal = Math.max(...list.map((s) => s.count), 1);
    return list.slice(0, 6).map((item, idx) => ({
      ...item,
      max: maxVal,
      color: SERVICE_COLORS[idx % SERVICE_COLORS.length],
    }));
  }, [leads]);

  // Real recent activities generated dynamically from actual leads
  const realActivities = useMemo(() => {
    return leads
      .map((l, idx) => {
        const isBooked = (l.status || "").toLowerCase() === "booked";
        const dateStr = l.updatedAt || l.createdAt;
        return {
          id: `act-${l.id || idx}`,
          group: isBooked ? "Bookings" : "Team",
          title: `Lead #LD-${l.id} marked ${l.status || "New"}${l.assignedTo ? ` by ${l.assignedTo}` : ""}`,
          sub: `${l.name || "Customer"} · ${l.area || l.city || "Tamil Nadu"} · ${l.serviceType || l.brand || "TV Repair"}`,
          ago: formatTimeAgo(dateStr, nowTime),
          timestamp: dateStr ? new Date(dateStr).getTime() : 0,
        };
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [leads, nowTime]);

  const filteredActivities = useMemo(() => {
    if (activityFilter === "All") return realActivities;
    return realActivities.filter((item) => item.group === activityFilter);
  }, [realActivities, activityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / ITEMS_PER_PAGE));

  const paginatedActivities = useMemo(() => {
    const start = (activityPage - 1) * ITEMS_PER_PAGE;
    return filteredActivities.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredActivities, activityPage]);

  const handleFilterChange = (tab) => {
    setActivityFilter(tab);
    setActivityPage(1);
  };

  return (
    <div className="um-layout">
      <Sidebar active="dashboard" role={role} planName={plan?.name || "Free Plan"} />
      <MobileTopBar logo="/logo.png" title="TV Repair" />

      <main className="um-main">
        <div className="um-container flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] px-5 py-4 text-[var(--text-primary)]">
            <div>
              <h1 className="m-0 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Mechanic Dashboard
              </h1>
              <p className="m-0 mt-0.5 text-xs text-[var(--text-muted)]">
                Shop overview: incoming leads, per-user status updates, and bookings
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center rounded-xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-1 text-xs font-semibold"
                role="group"
                aria-label="Time range"
              >
                {[
                  ["7d", "7 days"],
                  ["30d", "30 days"],
                  ["90d", "90 days"],
                ].map(([key, label]) => {
                  const activeBtn = range === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRange(key)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 transition ${
                        activeBtn
                          ? "bg-[#ef4444] text-white"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <span className="rounded-xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]">
                {role === "employee" ? "Staff Technician" : "Shop Owner"} · {plan?.name || "Free Plan"}
              </span>

              <ThemeSwitcher />
            </div>
          </header>

          {/* Real KPI Cards */}
          <section
            aria-label="Shop KPI summary"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5"
          >
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-4 text-[var(--text-primary)]"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-muted)]">
                  <span>{kpi.label}</span>
                  {kpi.link ? (
                    <span className="text-[11px] font-semibold text-[#ef4444]">
                      {kpi.link}
                    </span>
                  ) : null}
                </div>
                <strong className="mt-2 block text-2xl font-extrabold text-[var(--text-primary)]">
                  {isLoading ? "..." : kpi.value}
                </strong>
                <p className="m-0 mt-2 text-[11px] text-[#22c55e]">{kpi.foot}</p>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Real Trend Chart */}
            <section className="rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
                    Lead &amp; booking analytics
                  </h2>
                  <p className="m-0 mt-0.5 text-xs text-[var(--text-muted)]">
                    Incoming leads vs booked appointments in selected window
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                    Leads ({seriesRed.reduce((a, b) => a + b, 0)})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#6366f1]" />
                    Booked ({seriesBlue.reduce((a, b) => a + b, 0)})
                  </span>
                </div>
              </div>

              <div className="w-full overflow-hidden">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH + 26}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label="Leads and bookings trend chart"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 16 + (chartH - 32) * (1 - t);
                    const val = Math.round(maxY * t);
                    return (
                      <g key={t}>
                        <line
                          x1="36"
                          y1={y}
                          x2={chartW - 16}
                          y2={y}
                          className="stroke-[var(--border)]"
                          strokeDasharray="3 3"
                        />
                        <text
                          x="28"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-[var(--text-hint)]"
                          fontSize="10"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {redArea && <path d={redArea} fill="rgba(239, 68, 68, 0.14)" />}
                  {blueLine && (
                    <path
                      d={blueLine}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  )}
                  {redLine && (
                    <path
                      d={redLine}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  )}

                  {labels.map((lbl, i) => {
                    const x =
                      36 + (i / Math.max(1, labels.length - 1)) * (chartW - 52);
                    return (
                      <text
                        key={`${lbl}-${i}`}
                        x={x}
                        y={chartH + 14}
                        textAnchor="middle"
                        className="fill-[var(--text-hint)]"
                        fontSize="10"
                      >
                        {lbl}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </section>

            {/* Real Popular Services */}
            <section className="rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] lg:col-span-5">
              <div className="mb-4">
                <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">Popular services</h2>
                <p className="m-0 mt-0.5 text-xs text-[var(--text-muted)]">
                  Most requested TV repair categories in your leads
                </p>
              </div>

              {popularServices.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                  No service leads captured yet.
                </div>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                  {popularServices.map((svc, idx) => {
                    const widthPct = Math.min(100, Math.round((svc.count / svc.max) * 100));
                    return (
                      <li key={svc.name}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            <span className="mr-1.5 text-[var(--text-hint)]">{idx + 1}</span>
                            {svc.name}
                          </span>
                          <span className="shrink-0 font-bold text-[var(--text-primary)]">{svc.count}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${widthPct}%`, backgroundColor: svc.color }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Real Recent Activities with Pagination */}
          <section className="rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">Recent activities</h2>
                <p className="m-0 mt-0.5 text-xs text-[var(--text-muted)]">
                  Latest lead updates and bookings across your shop
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-1 text-xs font-semibold">
                {["All", "Bookings", "Team"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleFilterChange(tab)}
                    className={`cursor-pointer rounded-lg px-3 py-1 transition ${
                      activityFilter === tab
                        ? "bg-[#ef4444] text-white"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                {isLoading ? "Loading real activities..." : "No recent activity recorded yet for your shop."}
              </div>
            ) : (
              <ul className="m-0 flex list-none flex-col divide-y divide-[var(--border)] p-0">
                {paginatedActivities.map((act) => (
                  <li
                    key={act.id}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-semibold text-[var(--text-primary)]">
                        {act.title}
                      </p>
                      <p className="m-0 mt-0.5 truncate text-xs text-[var(--text-muted)]">{act.sub}</p>
                    </div>
                    <span className="shrink-0 text-xs text-[var(--text-hint)]">{act.ago}</span>
                  </li>
                ))}
              </ul>
            )}

            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
                <div>
                  Showing <span className="font-semibold text-[var(--text-primary)]">{(activityPage - 1) * ITEMS_PER_PAGE + 1}</span> to{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {Math.min(activityPage * ITEMS_PER_PAGE, filteredActivities.length)}
                  </span>{" "}
                  of <span className="font-semibold text-[var(--text-primary)]">{filteredActivities.length}</span> activities
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activityPage === 1}
                    onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-2)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setActivityPage(pageNum)}
                      className={`cursor-pointer h-7 w-7 rounded-lg text-xs font-bold transition flex items-center justify-center ${
                        activityPage === pageNum
                          ? "bg-[#ef4444] text-white shadow-sm"
                          : "border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={activityPage === totalPages}
                    onClick={() => setActivityPage((p) => Math.min(totalPages, p + 1))}
                    className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-2)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
