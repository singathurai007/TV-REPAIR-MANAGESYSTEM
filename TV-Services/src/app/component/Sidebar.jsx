"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const Icon = ({ children }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const OWNER_NAV = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    requiresPaidPlan: false,
    icon: (
      <>
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </>
    ),
  },
  {
    key: "leads",
    label: "Leads",
    href: "/mechanic-leads",
    requiresPaidPlan: false,
    icon: (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
  },
  {
    key: "users",
    label: "Users",
    href: "/mechanic-users",
    requiresPaidPlan: true, // Hidden on Free plan
    icon: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <line x1="19" y1="8" x2="19" y2="14" />
        <line x1="22" y1="11" x2="16" y2="11" />
      </>
    ),
  },
  {
    key: "subscription",
    label: "Subscription",
    href: "/Subscription",
    requiresPaidPlan: false,
    icon: <path d="M2 7l5 5 5-8 5 8 5-5-2 12H4L2 7z" />,
  },
];

const EMPLOYEE_NAV = [
  {
    key: "leads",
    label: "Leads",
    href: "/mechanic-leads",
    icon: (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
  },
];

export default function Sidebar({
  active = "overall",
  role = "owner", // "owner" | "employee"
  planName = "Professional Plan", // "Free Plan" | "Professional Plan" | "Business Plan"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  const rawPlan =
    typeof planName === "string"
      ? planName
      : planName?.name || planName?.id || "";

  const displayPlan = rawPlan || "Free Plan";
  const normalizedPlan = rawPlan.trim().toLowerCase();
  const isFreePlan =
    !normalizedPlan ||
    normalizedPlan === "free" ||
    normalizedPlan.includes("free");

  const navItems =
    role === "employee"
      ? EMPLOYEE_NAV
      : OWNER_NAV.filter((item) => !(item.requiresPaidPlan && isFreePlan));

  const isActive = (item) =>
    pathname
      ? !!item.href && (pathname === item.href || pathname.startsWith(item.href + "/"))
      : active === item.key;

  return (
    <>
      <button
        type="button"
        className="sb-burger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={isOpen}
      >
        {isOpen ? "✕" : "☰"}
      </button>

      {isOpen && (
        <div
          className="sb-backdrop"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className="sb" data-open={isOpen} data-collapsed={collapsed}>
        <nav className="flex h-full flex-col" aria-label="Mechanic navigation">
          <div className="sb-brand group">
            <button
              type="button"
              className="sb-logo-btn"
              onClick={() => {
                if (collapsed) setCollapsed(false);
              }}
              aria-label={collapsed ? "Open sidebar" : "Shop logo"}
              title={collapsed ? "Open sidebar" : undefined}
              tabIndex={collapsed ? 0 : -1}
            >
              <Image
                src="/TV-logo.jpg"
                alt="Shop Logo"
                width={40}
                height={40}
                className="sb-logo"
              />
              <span className="sb-logo-arrow" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </span>
            </button>
            <div className="sb-label min-w-0">
              <h1 className="sb-title">
                Mechanic <span className="auth-highlight-text">panel</span>
              </h1>
              <p className="sb-sub">
                {role === "employee" ? "Employee" : displayPlan}
              </p>
            </div>
            <button
              type="button"
              className="sb-collapse"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand" : "Collapse"}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          </div>

          <ul className="flex-1 space-y-1.5">
            {navItems.map((item, i) => (
              <li key={item.key} className="sb-slide" style={{ "--i": i }}>
                <Link
                  href={item.href}
                  className="sb-item"
                  data-active={isActive(item)}
                  aria-current={isActive(item) ? "page" : undefined}
                  onClick={() => setIsOpen(false)}
                >
                  <Icon>{item.icon}</Icon>
                  <span className="sb-label">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="sb-footer">
            <Link
              href={role === "employee" ? "/employee-login" : "/auth/login"}
              className="sb-item sb-item-danger sb-slide"
              style={{ "--i": 4 }}
              title="Log Out"
            >
              <Icon>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </Icon>
              <span className="sb-label">Log Out</span>
            </Link>
          </div>
        </nav>
      </aside>
    </>
  );
}
