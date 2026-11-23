"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import "./subscription.css";
import ThemeSwitcher from "@/component/theme-toggle";
import { getAuthUserEmail, getShopProfile } from "@/lib/api";
import { setMyPlan } from "@/lib/mechanic-plan";

const DEFAULT_PLANS = [
  {
    id: "free",
    name: "Free",
    monthlyPrice: "₹0",
    yearlyPrice: "₹0",
    subtext: "Forever free for individuals",
    buttonText: "Get started",
    popular: false,
    active: true,
    features: [
      "3 Exclusive Customer Leads",
      "Standard Dashboard",
    ],
  },
  {
    id: "basic",
    name: "Basic",
    monthlyPrice: "₹900",
    yearlyPrice: "₹6.99",
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: false,
    active: true,
    features: [
      "5 Exclusive Customer Leads",
      "Income Tracking",
      "Expense Tracking",
      "Event Categorization",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    originalPrice: "₹46.99",
    monthlyPrice: "₹34.99",
    yearlyPrice: "₹26.99",
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: true,
    active: true,
    features: [
      "9 Exclusive Customer Leads",
      "Smart AI Assistant",
      "Income Tracking",
      "Expense Tracking",
      "Warranty Tracking",
      "Subscription Tracking",
      "Event Categorization",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    monthlyPrice: "₹21.99",
    yearlyPrice: "₹16.99",
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: false,
    active: true,
    features: [
      "7 Exclusive Customer Leads",
      "Income Tracking",
      "Expense Tracking",
      "Warranty Tracking",
      "Subscription Tracking",
      "Event Categorization",
    ],
  }
];

export default function SubscriptionPage() {
  const router = useRouter();
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [billing, setBilling] = useState("yearly");
  const [step, setStep] = useState("plans"); // 'plans' | 'request' | 'success'
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [existingRequest, setExistingRequest] = useState(null);
  const [shopDetails, setShopDetails] = useState(() => ({
    shopName: "",
    ownerName: "",
    email: typeof window !== "undefined" ? (getAuthUserEmail() || "") : "",
  }));
  const [isSendingRequest, setIsSendingRequest] = useState(false);
  const [requestStatus, setRequestStatus] = useState("idle"); // 'idle' | 'pending' | 'approved'

  // Fetch technician's current existing subscription request
  const checkExistingPlan = async (email) => {
    if (!email || !email.trim()) {
      setExistingRequest(null);
      return;
    }
    try {
      const res = await fetch(
        `http://localhost:3000/subscriptions/my-request?email=${encodeURIComponent(email.trim())}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.hasRequest && data?.request) {
          setExistingRequest(data.request);
        } else {
          setExistingRequest(null);
        }
      }
    } catch {
      // ignore
    }
  };

  // Pre-load shop owner details and existing subscription request
  useEffect(() => {
    const email = getAuthUserEmail() || "";
    if (!email) return;

    let active = true;

    fetch(
      `http://localhost:3000/subscriptions/my-request?email=${encodeURIComponent(email.trim())}`,
      { cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.hasRequest && data?.request) {
          setExistingRequest(data.request);
        }
      })
      .catch(() => {});

    getShopProfile(email)
      .then((res) => {
        if (active && res?.shopProfile) {
          setShopDetails((prev) => ({
            ...prev,
            shopName: res.shopProfile.shopName || prev.shopName,
            ownerName: res.shopProfile.ownerName || prev.ownerName,
            email: email,
          }));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Fetch real-time dynamic plans configured by Admin
  useEffect(() => {
    let isMounted = true;
    async function loadDynamicPlans() {
      try {
        const res = await fetch("http://localhost:3000/subscriptions/plans", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.plans) && data.plans.length > 0 && isMounted) {
            setPlans(data.plans);
          }
        }
      } catch (err) {
        console.warn("Using local pricing plans fallback:", err);
      }
    }
    loadDynamicPlans();
    return () => { isMounted = false; };
  }, []);

  // Poll for Admin approval when request is pending
  useEffect(() => {
    if (requestStatus !== "pending" || !shopDetails.email) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:3000/subscriptions/my-request?email=${encodeURIComponent(shopDetails.email)}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data?.request?.status === "Active") {
            clearInterval(interval);
            setRequestStatus("approved");

            // Plan limits: Free 3, Basic 5, Starter 7, Pro 9
            const planId = (data.request.plan || selectedPlan?.id || "free").toLowerCase();
            const limit = planId === "basic" ? 5 : planId === "starter" ? 7 : planId === "pro" ? 9 : 3;

            setMyPlan({
              id: planId,
              name: selectedPlan?.name || "Free",
              limit,
            });
            setStep("success");
          }
        }
      } catch {
        // ignore polling network errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [requestStatus, shopDetails.email, selectedPlan]);

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan);
    setRequestStatus("idle");
    setStep("request");
  };

  const handleSendRequest = async (e) => {
    if (e) e.preventDefault();
    setIsSendingRequest(true);

    const price = billing === "yearly" ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice;
    const payload = {
      email: shopDetails.email || "technician@myshop.com",
      shopName: shopDetails.shopName || "TV Repair Shop",
      ownerName: shopDetails.ownerName || "Technician",
      planId: selectedPlan.id,
      billing,
      amount: price,
    };

    try {
      const res = await fetch("http://localhost:3000/subscriptions/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.request) {
          setExistingRequest(data.request);
        }
        setRequestStatus("pending");
      } else {
        setRequestStatus("pending");
      }
    } catch {
      // Offline fallback: set pending
      setRequestStatus("pending");
    } finally {
      setIsSendingRequest(false);
    }
  };

  const resetFlow = () => {
    setStep("plans");
    setSelectedPlan(null);
    setRequestStatus("idle");
  };

  return (
    <section className="sub-viewport">
      {/* Top Navbar fixed at the top */}
      <nav className="sub-navbar animate-down" style={{ "--delay": "0ms" }}>
        <div className="nav-brand">
          <div className="brand-logo-icon"></div>
          <span className="brand-title">Pricings</span>
        </div>
        <div className="nav-actions">
          <ThemeSwitcher />
        </div>
      </nav>

      <div className="sub-container">
        {/* STEP 1: PLANS VIEW */}
        {step === "plans" && (
          <div className="step-wrapper animate-down" style={{ "--delay": "60ms" }} key="plans">
            <header className="sub-header">
              <h1 className="sub-title">Flexible pricing plans for you</h1>
            </header>

            <div className="sub-bottom-bar">
              <div className="sub-toggle-pill">
                <button
                  type="button"
                  className={`toggle-option ${billing === "monthly" ? "active" : ""}`}
                  onClick={() => setBilling("monthly")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={`toggle-option ${billing === "yearly" ? "active" : ""}`}
                  onClick={() => setBilling("yearly")}
                >
                  Yearly
                </button>
              </div>
            </div>

            <div className="sub-grid">
              {plans.map((plan, index) => (
                <div
                  key={plan.id}
                  className={`sub-card ${plan.popular ? "is-popular" : ""} card-${plan.id}`}
                  style={{ "--card-delay": `${(index + 1) * 80}ms` }}
                >
                  {plan.popular && (
                    <div className="popular-banner">🔥 MOST POPULAR</div>
                  )}

                  <div className="card-inner">
                    <h2 className="plan-name">{plan.name}</h2>
                    <p className="plan-subtext">{plan.subtext}</p>

                    <div className="plan-price-row">
                      {plan.popular && plan.originalPrice && billing === "yearly" && (
                        <span className="price-strike">{plan.originalPrice}</span>
                      )}
                      <span className="price-main">
                        {billing === "yearly" ? plan.yearlyPrice : plan.monthlyPrice}
                      </span>
                      <span className="price-interval">/ month</span>
                    </div>

                    <button
                      type="button"
                      className={`plan-cta cta-${plan.id}`}
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {plan.buttonText || "Buy now"}
                    </button>

                    <ul className="plan-features">
                      {(plan.features || []).map((feat, i) => (
                        <li key={i}>
                          <span className="check-icon">✓</span>
                          {feat}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: SUBSCRIPTION REQUEST FORM (Backdrop Blur Modal) */}
        {step === "request" && selectedPlan && (
          <div className="modal-backdrop-blur animate-down" style={{ "--delay": "60ms" }} key="request">
            <div className="checkout-card">
              <h2 className="checkout-title">Subscription Plan Request</h2>
              <div className="order-summary">
                <span>Selected: <strong>{selectedPlan.name} ({billing})</strong></span>
                <span className="summary-price">
                  {billing === "yearly" ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}
                </span>
              </div>

              {/* Show message using words if technician already applied for a plan */}
              {existingRequest && (
                <div
                  style={{
                    backgroundColor: "rgba(245, 158, 11, 0.1)",
                    border: "1px solid rgba(245, 158, 11, 0.35)",
                    borderRadius: "10px",
                    padding: "10px 14px",
                    marginBottom: "14px",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    textAlign: "left",
                  }}
                >
                  <div style={{ fontWeight: "700", color: "#d97706", marginBottom: "4px" }}>
                    ⚠️ Already Applied Plan:
                  </div>
                  <div style={{ color: "var(--text-primary)" }}>
                    You have already applied for the <strong>{(existingRequest.plan || "").toUpperCase()} Plan</strong>
                    {existingRequest.amount ? ` (${existingRequest.amount} / ${existingRequest.billing || "yearly"})` : ""}.
                  </div>
                  <div style={{ marginTop: "3px", color: "var(--text-primary)" }}>
                    Status: <strong style={{ color: existingRequest.status === "Active" ? "#059669" : "#d97706" }}>{existingRequest.status}</strong>
                  </div>
                  {existingRequest.plan?.toLowerCase() !== selectedPlan.id.toLowerCase() && (
                    <div style={{ marginTop: "6px", fontSize: "12px", color: "var(--text-muted)" }}>
                      Submitting below will update your subscription request to the <strong>{selectedPlan.name} Plan ({billing})</strong>.
                    </div>
                  )}
                </div>
              )}

              {requestStatus === "idle" && (
                <form className="request-form" onSubmit={handleSendRequest}>
                  {/* Shop Name and Owner Name are removed. Showing ONLY Registered Email */}
                  <div className="request-input-group">
                    <label>Registered Email</label>
                    <input
                      type="email"
                      className="request-input"
                      placeholder="Enter technician email"
                      value={shopDetails.email}
                      onChange={(e) => {
                        const newEmail = e.target.value;
                        setShopDetails((prev) => ({ ...prev, email: newEmail }));
                        checkExistingPlan(newEmail);
                      }}
                      required
                    />
                  </div>

                  <p className="gateway-instructions" style={{ margin: "8px 0" }}>
                    Click below to submit your subscription request. Admin will review and approve your access.
                  </p>

                  <button
                    type="submit"
                    className="pay-now-btn cursor-pointer"
                    disabled={isSendingRequest}
                  >
                    {isSendingRequest
                      ? "Sending Request..."
                      : existingRequest && existingRequest.plan?.toLowerCase() !== selectedPlan.id.toLowerCase()
                      ? `Update Request to ${selectedPlan.name}`
                      : "Send Request"}
                  </button>
                </form>
              )}

              {requestStatus === "pending" && (
                <div className="request-pending-box">
                  <span className="request-pulse-badge">
                    ● Pending Admin Approval
                  </span>
                  <p className="request-pending-text">
                    Your subscription request for <strong>{selectedPlan.name} Plan</strong> has been submitted to Admin.
                  </p>
                  <p className="text-xs text-slate-400 m-0">
                    Once Admin clicks <strong>Approve</strong> in the Admin Panel under <strong>Subscribed Shops</strong>, your plan will activate instantly.
                  </p>
                </div>
              )}

              <button className="back-btn cursor-pointer" onClick={resetFlow}>← Back to plans</button>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS TRANSFER DONE SCREEN (Backdrop Blur Modal) */}
        {step === "success" && selectedPlan && (
          <div className="modal-backdrop-blur animate-down" style={{ "--delay": "60ms" }} key="success">
            <div className="success-card">
              <div className="success-icon-wrapper">
                <span className="success-check">✓</span>
              </div>
              <h2 className="success-title">Successfully Transfer Done!</h2>
              <p className="success-subtitle">
                Your subscription for <strong>{selectedPlan.name} Plan</strong> has been activated successfully.
              </p>

              <div className="receipt-box">
                <div className="receipt-row">
                  <span>Amount Paid</span>
                  <strong>{billing === "yearly" ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}</strong>
                </div>
                <div className="receipt-row">
                  <span>Billing Cycle</span>
                  <strong>{billing.toUpperCase()}</strong>
                </div>
                <div className="receipt-row">
                  <span>Status</span>
                  <strong className="status-badge">Completed</strong>
                </div>
              </div>

              <button
                type="button"
                className="return-home-btn cursor-pointer"
                onClick={() => router.push('/mechanic-leads')}
              >
                See the details
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
