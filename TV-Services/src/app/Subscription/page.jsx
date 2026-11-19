"use client";
import React, { useState } from "react";
import "./subscription.css";
import ThemeSwitcher from "@/component/theme-toggle";

const PLANS = [
  {
    id: "free",
    name: "Free",
    monthlyPrice: "$0",
    yearlyPrice: "$0",
    subtext: "Forever free for individuals",
    buttonText: "Get started",
    popular: false,
    features: [
      "Basic Income Tracking",
      "Up to 10 Expenses / mo",
      "Standard Dashboard",
    ],
  },
  {
    id: "basic",
    name: "Basic",
    monthlyPrice: "$8.99",
    yearlyPrice: "$6.99",
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: false,
    features: [
      "Income Tracking",
      "Expense Tracking",
      "Event Categorization",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    originalPrice: "$46.99",
    monthlyPrice: "$34.99",
    yearlyPrice: "$26.99",
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: true,
    features: [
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
    monthlyPrice: "$21.99",
    yearlyPrice: "$16.99",
    subtext: "one-time payment + Local taxes",
    buttonText: "Buy now",
    popular: false,
    features: [
      "Income Tracking",
      "Expense Tracking",
      "Warranty Tracking",
      "Subscription Tracking",
      "Event Categorization",
    ],
  }
];

export default function SubscriptionPage() {
  const [billing, setBilling] = useState("yearly");
  const [step, setStep] = useState("plans"); // 'plans' | 'gateway' | 'success'
  const [selectedPlan, setSelectedPlan] = useState(null);

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan);
    setStep("gateway");
  };

  const handlePaymentSuccess = () => {
    setStep("success");
  };

  const resetFlow = () => {
    setStep("plans");
    setSelectedPlan(null);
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
              {PLANS.map((plan, index) => (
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
                      {plan.buttonText}
                    </button>

                    <ul className="plan-features">
                      {plan.features.map((feat, i) => (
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

        {/* STEP 2: PAYMENT GATEWAY INTEGRATION (Backdrop Blur Modal) */}
        {step === "gateway" && selectedPlan && (
          <div className="modal-backdrop-blur animate-down" style={{ "--delay": "60ms" }} key="gateway">
            <div className="checkout-card">
              <h2 className="checkout-title">Payment Gateway Integration</h2>
              <div className="order-summary">
                <span>Selected: <strong>{selectedPlan.name} ({billing})</strong></span>
                <span className="summary-price">
                  {billing === "yearly" ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}
                </span>
              </div>

              <div className="gateway-slot">
                <p className="gateway-instructions">
                  Insert your custom payment gateway widget, form, or SDK buttons below.
                </p>

                <button
                  type="button"
                  className="pay-now-btn"
                  onClick={handlePaymentSuccess}
                >
                  Complete Payment ({billing === "yearly" ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice})
                </button>
              </div>
              <button className="back-btn" onClick={resetFlow}>← Back to plans</button>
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

              <button type="button" className="return-home-btn" onClick={resetFlow}>
                Back to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}