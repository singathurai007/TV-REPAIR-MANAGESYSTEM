"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ThemeSwitcher from "@/component/theme-toggle";
import MobileTopBar from "@/component/MobileTopBar";
import Sidebar from "@/component/Sidebar";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#";
  let out = "Shop@";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default function MechanicUsersPage() {
  const router = useRouter();
  const [ownerEmail, setOwnerEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [planName, setPlanName] = useState("Pro Plan");
  const [isFree, setIsFree] = useState(false);
  const [maxAllowed, setMaxAllowed] = useState(5);
  const [users, setUsers] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdInfo, setCreatedInfo] = useState(null);

  // 1. Guard check: Staff users CANNOT access Users page
  useEffect(() => {
    if (typeof window !== "undefined") {
      const role =
        sessionStorage.getItem("auth_user_role") ||
        localStorage.getItem("auth_user_role");
      if (role === "employee") {
        router.replace("/mechanic-leads");
        return;
      }
      const emailStored =
        sessionStorage.getItem("auth_user_email") ||
        localStorage.getItem("auth_user_email") ||
        "";
      setOwnerEmail(emailStored);
    }
  }, [router]);

  // 2. Fetch staff users and quota from real backend
  const loadStaff = useCallback(async (emailToFetch) => {
    const targetEmail = emailToFetch || ownerEmail;
    if (!targetEmail) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `${API_BASE}/tenant-users?shopOwnerEmail=${encodeURIComponent(targetEmail)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setIsFree(Boolean(data.isFreePlan));
        setMaxAllowed(Number(data.maxAllowed) || (data.isFreePlan ? 0 : 5));
        setPlanName(
          data.plan ? `${data.plan.toUpperCase()} Plan` : "Pro Plan"
        );
        setUsers(Array.isArray(data.staff) ? data.staff : []);
      } else {
        // Fallback: check subscription request
        const reqRes = await fetch(
          `${API_BASE}/subscriptions/my-request?email=${encodeURIComponent(targetEmail)}`,
          { cache: "no-store" }
        );
        if (reqRes.ok) {
          const reqData = await reqRes.json();
          const p = (reqData?.request?.plan || "free").toLowerCase();
          const free = p === "free";
          setIsFree(free);
          setPlanName(reqData?.request?.plan ? `${reqData.request.plan.toUpperCase()} Plan` : "Free Plan");
          const limit = reqData?.request?.tenantUserLimit !== undefined && reqData?.request?.tenantUserLimit !== null
            ? Number(reqData.request.tenantUserLimit)
            : (free ? 0 : 5);
          setMaxAllowed(limit);
        }
      }
    } catch (err) {
      console.error("Error loading staff users:", err);
    } finally {
      setLoading(false);
    }
  }, [ownerEmail]);

  useEffect(() => {
    if (ownerEmail) {
      loadStaff(ownerEmail);
    }
  }, [ownerEmail, loadStaff]);

  const remainingSlots = Math.max(0, maxAllowed - users.length);
  const canAdd = !isFree && remainingSlots > 0;

  // 3. Add staff user via backend
  const handleAddUser = async (e) => {
    e.preventDefault();
    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanPassword = password.trim();

    if (!cleanName) {
      setError("Please enter employee name.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid employee email ID.");
      return;
    }
    if (cleanPassword.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid mobile number (at least 10 digits).");
      return;
    }
    if (!canAdd) {
      setError(`Staff limit of ${maxAllowed} reached. Upgrade plan to add more.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/tenant-users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopOwnerEmail: ownerEmail,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          password: cleanPassword,
        }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData?.message || "Failed to create staff user.");
      }

      setCreatedInfo({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: cleanPassword,
      });

      setName("");
      setEmail("");
      setPassword("");
      setPhone("");
      setShowAdd(false);
      loadStaff(ownerEmail);
    } catch (err) {
      setError(err.message || "Failed to add employee.");
    } finally {
      setSubmitting(false);
    }
  };

  // 4. Delete staff user via backend
  const removeUser = async (id) => {
    if (!confirm("Are you sure you want to remove this employee?")) return;
    try {
      const res = await fetch(
        `${API_BASE}/tenant-users/${id}?shopOwnerEmail=${encodeURIComponent(ownerEmail)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== id));
        loadStaff(ownerEmail);
      }
    } catch (err) {
      console.error("Failed to delete staff user:", err);
    }
  };

  return (
    <div className="um-layout">
      <Sidebar active="users" role="owner" planName={planName} />
      <MobileTopBar logo="/logo.png" title="TV Repair" />

      <main className="um-main">
        <div className="um-container">
          <header className="um-card um-header">
            <div>
              <h1 className="dash-title">Shop Users & Employee Access</h1>
              <p className="dash-subtitle">
                Add staff members to view customer leads with their own login access
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]">
                {planName} · {isFree ? "0 Users (Disabled)" : `Max ${maxAllowed} Users`}
              </span>

              {!isFree && (
                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => {
                    setError("");
                    setPassword(randomPassword());
                    setShowAdd(true);
                  }}
                  className={`um-btn-primary ${
                    !canAdd ? "cursor-not-allowed opacity-50" : ""
                  }`}
                  title={!canAdd ? `Limit of ${maxAllowed} reached` : "Add new employee"}
                >
                  + Add User {remainingSlots > 0 ? `(${remainingSlots} left)` : "(Full)"}
                </button>
              )}

              <ThemeSwitcher />
            </div>
          </header>

          {loading ? (
            <section className="um-card p-8 text-center text-sm text-[var(--text-muted)]">
              Loading staff users...
            </section>
          ) : isFree ? (
            <section className="um-card p-8 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h2 className="dash-h2">Users feature is disabled on Free Plan</h2>
              <p className="dash-muted mx-auto mt-2 max-w-md">
                You are currently on the Free Plan. Upgrade to Basic (up to 2 users), Starter (up to 3 users), or Pro Plan (up to 5 users) to add and manage employee users.
              </p>
              <Link href="/Subscription" className="um-btn-primary mt-4 inline-block no-underline">
                Upgrade Plan
              </Link>
            </section>
          ) : (
            <>
              <section className="dash-kpis">
                <div className="dash-kpi" data-tone="blue">
                  <span className="dash-kpi-label">Active Plan</span>
                  <strong className="dash-kpi-value">{planName}</strong>
                  <span className="dash-kpi-foot">Max {maxAllowed} employee users allowed</span>
                </div>
                <div className="dash-kpi" data-tone="green">
                  <span className="dash-kpi-label">Users Added</span>
                  <strong className="dash-kpi-value">
                    {users.length} of {maxAllowed}
                  </strong>
                  <span className="dash-kpi-foot">
                    {remainingSlots > 0
                      ? `${remainingSlots} slots remaining`
                      : "Limit reached (Extra creation disabled)"}
                  </span>
                </div>
              </section>

              {createdInfo && (
                <section className="um-card border border-emerald-500/40 bg-emerald-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      ✅ Employee created successfully — share these login credentials:
                    </p>
                    <button
                      type="button"
                      onClick={() => setCreatedInfo(null)}
                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      ✕ Close
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Name: <strong>{createdInfo.name}</strong> · Email:{" "}
                    <strong>{createdInfo.email}</strong> · Number:{" "}
                    <strong>{createdInfo.phone}</strong> · Password:{" "}
                    <strong className="rounded bg-black/10 px-1.5 py-0.5 text-[#ef4444] dark:bg-white/10">
                      {createdInfo.password}
                    </strong>
                  </p>
                </section>
              )}

              {showAdd && (
                <section className="um-card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="dash-h2">Add Employee User</h2>
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      Slot {users.length + 1} of {maxAllowed}
                    </span>
                  </div>
                  <form onSubmit={handleAddUser} className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="um-label" htmlFor="emp-name">
                        Name *
                      </label>
                      <input
                        id="emp-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Karthik Raja"
                        className="um-input"
                      />
                    </div>

                    <div>
                      <label className="um-label" htmlFor="emp-email">
                        Email ID *
                      </label>
                      <input
                        id="emp-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="karthik@shop.in"
                        className="um-input"
                      />
                    </div>

                    <div>
                      <label className="um-label" htmlFor="emp-phone">
                        Number *
                      </label>
                      <input
                        id="emp-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43212"
                        className="um-input"
                      />
                    </div>

                    <div>
                      <label className="um-label" htmlFor="emp-pass">
                        Password *
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="emp-pass"
                          type="text"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter password"
                          className="um-input"
                        />
                        <button
                          type="button"
                          onClick={() => setPassword(randomPassword())}
                          className="um-btn-ghost shrink-0 border border-[var(--border)] text-xs font-bold"
                        >
                          Generate
                        </button>
                      </div>
                    </div>

                    {error && (
                      <p className="text-xs font-semibold text-[#ef4444] sm:col-span-2">
                        {error}
                      </p>
                    )}

                    <div className="flex justify-end gap-2 sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => setShowAdd(false)}
                        className="um-btn-ghost"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="um-btn-primary"
                      >
                        {submitting ? "Saving..." : "Save User"}
                      </button>
                    </div>
                  </form>
                </section>
              )}

              <section className="um-card overflow-x-auto p-4">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--text-muted)]">
                      <th className="py-3 pr-4">Name</th>
                      <th className="px-4 py-3">Email ID</th>
                      <th className="px-4 py-3">Number</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="py-3 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-[var(--text-muted)]">
                          No employees added yet. Click &quot;+ Add User&quot; above to add your team members.
                        </td>
                      </tr>
                    ) : (
                      users.map((u) => (
                        <tr key={u.id} className="border-b border-[var(--border)] last:border-b-0">
                          <td className="py-3 pr-4 font-semibold">{u.name}</td>
                          <td className="px-4 py-3">{u.email}</td>
                          <td className="px-4 py-3">{u.phone}</td>
                          <td className="px-4 py-3">
                            <span className="um-pill">Employee</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="um-pill bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              Active
                            </span>
                          </td>
                          <td className="py-3 pl-4 text-right">
                            <button
                              type="button"
                              onClick={() => removeUser(u.id)}
                              className="cursor-pointer rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-[#ef4444] transition hover:bg-red-500/20"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
