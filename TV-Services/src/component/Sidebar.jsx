"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
// Mechanic portal sidebar. Uses the same `sb-*` classes as your admin Sidebar (app/globals.css).
// Put in: app/component/MechanicSidebar.jsx

const Icon = ({ children }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
    </svg>
);

// Change the hrefs to your real routes.
const NAV = [
    {
        key: "leads", label: "Customer Leads", href: "/leads", badge: 3,
        icon: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>
    },
    // {
    //     key: "bookings", label: "Bookings", href: "",
    //     icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>
    // },
    // {
    //     key: "shop", label: "My Shop", href: "",
    //     icon: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>
    // },
    // {
    //     key: "services", label: "Services", href: "",
    //     icon: <><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></>
    // },
    {
        key: "profile", label: "Profile", href: "",
        icon: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>
    },
    {
        key: "settings", label: "Settings", href: "",
        icon: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>
    },
];

export default function MechanicSidebar({ active = "leads", newLeads = 3 }) {
    const [isOpen, setIsOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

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

            {isOpen && <div className="sb-backdrop" onClick={() => setIsOpen(false)} aria-hidden="true" />}

            <aside className="sb" data-open={isOpen} data-collapsed={collapsed}>
                <nav className="flex h-full flex-col" aria-label="Mechanic navigation">
                    <div className="sb-brand group">
                        <Image src="/TV-logo.jpg" alt="TV Repair Services" width={40} height={40} className="sb-logo" />
                        <div className="sb-label">
                            <h1 className="sb-title">TV Repair <span className="auth-highlight-text">Services</span></h1>
                            <p className="sb-sub">Mechanic Portal</p>
                        </div>
                        <button
                            type="button"
                            className="sb-collapse"
                            onClick={() => setCollapsed(!collapsed)}
                            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                            title={collapsed ? "Expand" : "Collapse"}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="15 18 9 12 15 6" />
                            </svg>
                        </button>
                    </div>

                    <ul className="space-y-1.5">
                        {NAV.map((item, i) => (
                            <li key={item.key} className="sb-slide" style={{ "--i": i }}>
                                <Link
                                    href={item.href}
                                    className="sb-item"
                                    data-active={active === item.key}
                                    aria-current={active === item.key ? "page" : undefined}
                                    onClick={() => setIsOpen(false)}
                                >
                                    <Icon>{item.icon}</Icon>
                                    <span className="sb-label">{item.label}</span>
                                    {item.key === "leads" && newLeads > 0 && (
                                        <span className="sb-badge">{newLeads}</span>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>

                    {/* Promo card (hidden when the sidebar is collapsed) */}
                    

                    <div className="sb-footer mt-auto">
                        <Link href="/auth/login" className="sb-item sb-slide" style={{ "--i": 8 }} title="Logout">
                            <Icon><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></Icon>
                            <span className="sb-label">Logout</span>
                        </Link>
                    </div>
                </nav>
            </aside>
        </>
    );
}