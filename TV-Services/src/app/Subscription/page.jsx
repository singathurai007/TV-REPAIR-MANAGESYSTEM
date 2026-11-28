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
    leadLimit: 3,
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
    leadLimit: 5,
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
    id: "starter",
    name: "Starter",
    monthlyPrice: "₹21.99",
    yearlyPrice: "₹16.99",
    leadLimit: 7,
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
  },
  {
    id: "pro",
    name: "Pro",
    originalPrice: "₹46.99",
    monthlyPrice: "₹34.99",
    yearlyPrice: "₹26.99",
    leadLimit: 9,
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: false,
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
  }
];

const PLAN_ORDER = ["free", "basic", "starter", "pro"];

export default function SubscriptionPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const role = sessionStorage.getItem("auth_user_role") || localStorage.getItem("auth_user_role");
      if (role === "employee") {
        router.replace("/mechanic-leads");
      }
    }
  }, [router]);

  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [billing, setBilling] = useState("monthly");
  const [step, setStep] = useState("plans"); // 'plans' | 'request' | 'success'
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [existingRequest, setExistingRequest] = useState(null);
  const [shopDetails, setShopDetails] = useState({
    shopName: "",
    ownerName: "",
    email: "",
  });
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
    const email = shopDetails.email || (typeof window !== "undefined" ? getAuthUserEmail() : "") || "";

    async function loadDynamicPlans() {
      try {
        const url = email
          ? `http://localhost:3000/subscriptions/plans?email=${encodeURIComponent(email.trim())}`
          : "http://localhost:3000/subscriptions/plans";
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.plans) && data.plans.length > 0 && isMounted) {
            const sortedPlans = [...data.plans].sort((a, b) => {
              const idxA = PLAN_ORDER.indexOf((a.id || "").toLowerCase());
              const idxB = PLAN_ORDER.indexOf((b.id || "").toLowerCase());
              return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
            });
            setPlans(sortedPlans);
          }
        }
      } catch (err) {
        console.warn("Using local pricing plans fallback:", err);
      }
    }
    loadDynamicPlans();
    return () => { isMounted = false; };
  }, [shopDetails.email]);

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

            // Plan limits directly from backend admin approved request
            const planId = (data.request.plan || selectedPlan?.id || "free").toLowerCase();
            const limit = data.request.leadLimit !== undefined && data.request.leadLimit !== null
              ? Number(data.request.leadLimit)
              : (planId === "basic" ? 5 : planId === "starter" ? 7 : planId === "pro" ? 9 : 3);

            setExistingRequest(data.request);
            setMyPlan({
              id: planId,
              name: selectedPlan?.name || data.request.plan || "Free",
              limit,
              expiry: data.request.expiry || "1 Year",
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

  const isExpired = Boolean(
    existingRequest?.status === "Expired" ||
    (() => {
      const exp = existingRequest?.expiry;
      if (!exp || exp === "-" || exp.toLowerCase() === "forever") return false;
      const d = new Date(exp);
      if (isNaN(d.getTime())) return false;
      if (!exp.includes(":")) {
        d.setHours(23, 59, 59, 999);
      }
      // eslint-disable-next-line react-hooks/purity
      return Date.now() > d.getTime();
    })()
  );

  const handleSelectPlan = (plan) => {
    const activePlanId = existingRequest?.status === "Active" && !isExpired ? (existingRequest.plan || "").toLowerCase() : null;
    const isCurrentActive = !isExpired && (plan.id || "").toLowerCase() === activePlanId;
    const activePlanIndex = activePlanId ? PLAN_ORDER.indexOf(activePlanId) : -1;
    const planIndex = PLAN_ORDER.indexOf((plan.id || "").toLowerCase());

    // Do not allow selecting lower/before plans when current plan is active
    if (activePlanIndex !== -1 && planIndex !== -1 && planIndex < activePlanIndex) {
      return;
    }

    // If this is the current active, non-expired plan, directly open mechanic leads ("See Leads")!
    if (isCurrentActive) {
      router.push("/mechanic-leads");
      return;
    }

    // Otherwise (new subscription or renewing or switching plan), open request modal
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
            <header className="sub-header" style={{ marginBottom: "35px" }}>
              <h1 className="sub-title">Flexible pricing plans for you</h1>
              {isExpired && (
                <div style={{
                  marginTop: "12px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 16px",
                  borderRadius: "10px",
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.35)",
                  color: "#ef4444",
                  fontSize: "13px",
                  fontWeight: 700
                }}>
                  <span>⚠️</span>
                  <span>Your subscription has expired. All plans are unlocked — choose any plan to renew or continue.</span>
                </div>
              )}
            </header>

            <div className="sub-grid">
              {plans.map((plan, index) => {
                const planIndex = PLAN_ORDER.indexOf((plan.id || "").toLowerCase());
                const activePlanId = existingRequest?.status === "Active" ? (existingRequest.plan || "").toLowerCase() : null;
                const activePlanIndex = activePlanId ? PLAN_ORDER.indexOf(activePlanId) : -1;
                const isCurrentActive = Boolean(plan.isCurrent) || (activePlanIndex !== -1 && planIndex === activePlanIndex);
                const isThisPlanExpired = isCurrentActive && isExpired;
                const isBeforePlan = activePlanIndex !== -1 && !isExpired && planIndex !== -1 && planIndex < activePlanIndex;
                const cleanSubtext = (plan.subtext || "")
                  .replace(/\s*\(Locked\)/gi, "")
                  .replace(/Current plan is higher/gi, plan.id === "free" ? "Forever free for individuals" : "one-time payment + Local taxes");

                return (
                  <div
                    key={plan.id}
                    className={`sub-card ${plan.popular ? "is-popular" : ""} card-${plan.id}`}
                    style={{
                      "--card-delay": `${(index + 1) * 80}ms`,
                    }}
                  >
                    {plan.popular && (
                      <div className="popular-banner">⚡ MOST POPULAR</div>
                    )}

                    <div className="card-inner">
                      <div style={{ minHeight: "116px" }}>
                        <h2 className="plan-name">{plan.name}</h2>
                        <p className="plan-subtext" style={{ minHeight: "28px", margin: "0 0 12px" }}>{cleanSubtext}</p>

                        <div className="plan-price-row" style={{ minHeight: "36px", marginBottom: "14px" }}>
                          {plan.popular && plan.originalPrice && billing === "yearly" && (
                            <span className="price-strike">{plan.originalPrice}</span>
                          )}
                          <span className="price-main">
                            {billing === "yearly" ? plan.yearlyPrice : plan.monthlyPrice}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBeforePlan}
                        className={`plan-cta ${isCurrentActive && !isThisPlanExpired ? "cta-see-leads" : `cta-${plan.id}`}`}
                        style={{
                          backgroundColor: isBeforePlan ? "#9ca3af" : "#dc2626",
                          background: isBeforePlan ? "#9ca3af" : "#dc2626",
                          color: "#ffffff",
                          boxShadow: isBeforePlan ? "none" : "0 4px 14px rgba(220, 38, 38, 0.45)",
                          cursor: isBeforePlan ? "not-allowed" : "pointer",
                          opacity: isBeforePlan ? 0.6 : 1,
                          fontWeight: 700,
                          border: "none",
                          borderRadius: "8px",
                          width: "100%",
                          padding: "10px 14px",
                          fontSize: "13px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginBottom: "18px",
                          transition: "all 0.25s ease",
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (isBeforePlan) return;
                          if (isCurrentActive && !isThisPlanExpired) {
                            router.push("/mechanic-leads");
                            return;
                          }
                          handleSelectPlan(plan);
                        }}
                      >
                        {isCurrentActive && !isThisPlanExpired
                          ? "See Leads"
                          : isThisPlanExpired
                          ? "Renew Plan"
                          : (plan.id === "free" ? "Get started" : "Buy now")}
                      </button>

                      {(() => {
                        const leadsCount = plan.leadLimit !== undefined && plan.leadLimit !== null
                          ? plan.leadLimit
                          : (plan.id === "pro" ? 9 : plan.id === "starter" ? 7 : plan.id === "basic" ? 5 : 3);
                        return (
                          <ul className="plan-features">
                            <li>
                              <span className="check-icon">✓</span>
                              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                                <strong style={{ fontSize: "15px", fontWeight: "700", marginRight: "3px" }}>{leadsCount}</strong> Leads per month
                              </span>
                            </li>
                            {(plan.features || [])
                              .filter((feat) => !/Exclusive Customer Leads/i.test(feat) && !/Leads/i.test(feat))
                              .map((feat, i) => (
                                <li key={i}>
                                  <span className="check-icon">✓</span>
                                  <span>{feat}</span>
                                </li>
                              ))}
                          </ul>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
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
                  {(billing === "yearly" ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice || "").replace('$', '₹')}
                </span>
              </div>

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
                    {isSendingRequest ? "Sending Request..." : "Send Request"}
                  </button>
                </form>
              )}

              {requestStatus === "pending" && (
                <div className="request-pending-box">
                  <span className="request-pulse-badge">
                    ● Pending Admin Approval
                  </span>
                  <p className="request-pending-text">
                    Your request sent to admin, wait for admin approval
                  </p>
                </div>
              )}

              <button className="back-btn cursor-pointer" onClick={resetFlow}>← Back to plans</button>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS TRANSFER DONE SCREEN (Backdrop Blur Modal) */}
        {step === "success" && selectedPlan && (
          <div className="modal-backdrop-blur animate-down" style={{ "--delay": "60ms" }} key="success" onClick={resetFlow}>
            <div className="success-card" onClick={(e) => e.stopPropagation()}>
              <div className="success-icon-wrapper">
                <span className="success-check">✓</span>
              </div>
              <h2 className="success-title">Successfully Transfer Done!</h2>
              <p className="success-subtitle">
                Your subscription for <strong>{selectedPlan.name} Plan</strong> has been activated successfully.
              </p>

              <div className="receipt-box">
                <div className="receipt-row">
                  <span>Selected Plan</span>
                  <strong style={{ textTransform: "capitalize" }}>{selectedPlan.name} Plan</strong>
                </div>
                <div className="receipt-row">
                  <span>Leads Count (Quota)</span>
                  <strong style={{ color: "#ef4444" }}>
                    {myPlan.limit || existingRequest?.leadLimit || (selectedPlan.id === "basic" ? 5 : selectedPlan.id === "starter" ? 7 : selectedPlan.id === "pro" ? 9 : 3)} Customer Leads
                  </strong>
                </div>
                <div className="receipt-row">
                  <span>Expire Date</span>
                  <strong style={{ color: "#d97706" }}>
                    {myPlan.expiry || existingRequest?.expiry || (selectedPlan.id === "free" ? "Forever" : "1 Year")}
                  </strong>
                </div>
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
                onClick={() => {
                  resetFlow();
                  router.push('/mechanic-leads');
                }}
              >
                See the details
              </button>

              <button
                type="button"
                className="back-btn cursor-pointer mt-3"
                onClick={resetFlow}
              >
                ← Back to plans
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
