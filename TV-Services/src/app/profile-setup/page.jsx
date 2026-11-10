"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveShopProfile } from "../../lib/api";
import Image from "next/image";
import ThemeSwitcher from "../../component/theme-toggle";
import Link from "next/link";
// Styles: Tailwind utilities + the shared auth-* classes already in your globals.css
// (same classes the login page uses, so fonts and sizes match the login page).

const serviceAreas = [
    "Puliyakulam",
    "Gandhipuram",
    "RS Puram",
    "Peelamedu",
    "Saibaba Colony",
    "Singanallur",
    "Ramanathapuram",
    "Other areas",
];

const serviceTypes = [
    "LED TV Repair",
    "LCD TV Repair",
    "Smart TV Repair",
    "OLED TV Repair",
    "Display Replacement",
    "Sound Issues",
    "Power Issues",
    "Motherboard Repair",
    "Wall Mounting",
    "Installation & Setup",
];

const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
];

const initialHours = Object.fromEntries(
    days.map((day) => [
        day,
        {
            enabled: day !== "Sunday",
            open: "09:00",
            close: "18:00",
        },
    ])
);

const steps = [
    {
        id: 1,
        label: "Shop details",
        title: "Shop Information",
        subtitle: "Enter your business and contact details.",
    },
    {
        id: 2,
        label: "Services",
        title: "Services & Areas",
        subtitle: "Choose the repairs you offer and the areas you cover.",
    },
    {
        id: 3,
        label: "Working hours",
        title: "Working Hours",
        subtitle: "Set opening and closing times for each day.",
    },
];

function Icon({ name }) {
    const common = {
        width: 18,
        height: 18,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
    };

    if (name === "shop") {
        return (
            <svg {...common}>
                <path d="M3 10h18l-2-7H5l-2 7Z" />
                <path d="M5 10v11h14V10" />
                <path d="M9 21v-7h6v7" />
            </svg>
        );
    }

    if (name === "user") {
        return (
            <svg {...common}>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
        );
    }

    if (name === "phone") {
        return (
            <svg {...common}>
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 8.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />
            </svg>
        );
    }

    if (name === "pin") {
        return (
            <svg {...common}>
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
            </svg>
        );
    }

    if (name === "tv") {
        return (
            <svg {...common}>
                <rect x="3" y="5" width="18" height="13" rx="2" />
                <path d="m8 2 4 3 4-3M8 22h8m-4-4v4" />
            </svg>
        );
    }

    return (
        <svg {...common}>
            <circle cx="12" cy="12" r="9" />
            <path d="m8 12 3 3 5-6" />
        </svg>
    );
}

/* Small red error text under a field (same look as the login page errors) */
function FieldError({ message }) {
    if (!message) return null;
    return (
        <span className="mt-[0.15rem] text-[0.75rem] font-medium text-[#ef4444] animate-[auth-fade-in_0.2s_ease]">
            {message}
        </span>
    );
}

/* Progress stepper: 1 Shop details → 2 Services → 3 Working hours */
function Stepper({ current, onStepClick }) {
    return (
        <ol className="mb-6 flex w-full" aria-label="Profile setup progress">
            {steps.map((s, i) => {
                const done = current > s.id;
                const active = current === s.id;

                return (
                    <li key={s.id} className="relative flex flex-1 flex-col items-center">
                        {/* connector line from previous step */}
                        {i > 0 && (
                            <span className="absolute right-1/2 top-4 h-[2px] w-full -translate-y-1/2 overflow-hidden bg-[#e2e8f0]">
                                <span
                                    className={`absolute inset-0 origin-left bg-[linear-gradient(90deg,#fd1212,#ff6a1a)] transition-transform duration-500 ${current >= s.id ? "scale-x-100" : "scale-x-0"
                                        }`}
                                />
                            </span>
                        )}

                        <button
                            type="button"
                            disabled={!done}
                            onClick={() => onStepClick(s.id)}
                            aria-current={active ? "step" : undefined}
                            className="relative z-[1] flex flex-col items-center gap-[0.4rem] disabled:cursor-default"
                        >
                            <span
                                data-active={active}
                                className={`wz-step-dot flex h-8 w-8 items-center justify-center rounded-full text-[0.8125rem] font-bold transition-all duration-300 ${done
                                    ? "bg-[#fd1212] text-white"
                                    : active
                                        ? "bg-[#fd1212] text-white"
                                        : "border-[1.5px] border-[#cbd5e1] bg-white text-[color:var(--text-hint)]"
                                    }`}
                            >
                                {done ? (
                                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="m3 8 3 3 7-7" />
                                    </svg>
                                ) : (
                                    s.id
                                )}
                            </span>
                            <span
                                className={`text-[0.75rem] font-semibold ${active ? "text-[color:var(--text-primary)]" : done ? "text-[color:var(--text-secondary)]" : "text-[color:var(--text-hint)]"
                                    }`}
                            >
                                {s.label}
                            </span>
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}

/* Multi-select chips (used for service areas + repair services) */
function ChipGroup({ items, selected, onToggle, name }) {
    return (
        <div className="grid grid-cols-2 gap-2 max-[420px]:grid-cols-1">
            {items.map((item) => {
                const checked = selected.includes(item);
                const id = `${name}-${item.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

                return (
                    <label key={item} htmlFor={id} data-selected={checked} className="wz-chip">
                        <input
                            id={id}
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            onChange={() => onToggle(item)}
                        />
                        <span className="wz-chip-box">
                            {checked && (
                                <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="m3 8 3 3 7-7" />
                                </svg>
                            )}
                        </span>
                        <span>{item}</span>
                    </label>
                );
            })}
        </div>
    );
}

export default function ProfileSetupPage() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [dir, setDir] = useState("next"); // slide direction of the step animation

    const [shopName, setShopName] = useState("");
    const [ownerName, setOwnerName] = useState("");
    const [contact, setContact] = useState("");

    const [selectedAreas, setSelectedAreas] = useState([]);
    const [selectedServices, setSelectedServices] = useState([]);
    const [hours, setHours] = useState(initialHours);

    const [errors, setErrors] = useState({});
    const [success, setSuccess] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const currentStep = steps[step - 1];

    function clearError(key) {
        setErrors((previous) => (previous[key] ? { ...previous, [key]: "" } : previous));
        setSuccess(false);
    }

    function toggleItem(setter, item, errorKey) {
        setter((previous) =>
            previous.includes(item)
                ? previous.filter((value) => value !== item)
                : [...previous, item]
        );
        clearError(errorKey);
    }

    function updateHours(day, key, value) {
        setHours((previous) => ({
            ...previous,
            [day]: {
                ...previous[day],
                [key]: value,
            },
        }));
        clearError("hours");
    }

    /* Validate only the step the user is on */
    function validateStep(stepNumber) {
        const newErrors = {};

        if (stepNumber === 1) {
            if (!shopName.trim()) newErrors.shopName = "Shop name is required";
            if (!ownerName.trim()) newErrors.ownerName = "Owner name is required";
            if (!contact.trim()) {
                newErrors.contact = "Contact number is required";
            } else if (!/^[0-9]{10}$/.test(contact)) {
                newErrors.contact = "Enter a valid 10-digit mobile number.";
            }
        }

        if (stepNumber === 2) {
            if (selectedAreas.length === 0) {
                newErrors.areas = "Please select at least one service area.";
            }
            if (selectedServices.length === 0) {
                newErrors.services = "Please select at least one repair service.";
            }
        }

        if (stepNumber === 3) {
            const openDays = days.filter((day) => hours[day].enabled);

            if (openDays.length === 0) {
                newErrors.hours = "Please enable at least one working day.";
            } else {
                const invalidDay = openDays.find(
                    (day) =>
                        !hours[day].open ||
                        !hours[day].close ||
                        hours[day].open >= hours[day].close
                );
                if (invalidDay) {
                    newErrors.hours = `Choose a valid opening and closing time for ${invalidDay}.`;
                }
            }
        }

        return newErrors;
    }

    function goNext() {
        const stepErrors = validateStep(step);
        setErrors(stepErrors);
        if (Object.keys(stepErrors).length > 0) return;
        setDir("next");
        setStep((previous) => Math.min(previous + 1, steps.length));
    }

    function goBack() {
        setErrors({});
        setSuccess(false);
        setDir("prev");
        setStep((previous) => Math.max(previous - 1, 1));
    }

    function goToStep(target) {
        // only completed (earlier) steps can be clicked
        if (target < step) {
            setErrors({});
            setSuccess(false);
            setDir("prev");
            setStep(target);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSuccess(false);

        // Enter key / Continue button on steps 1 and 2 just moves forward
        if (step < steps.length) {
            goNext();
            return;
        }

        const stepErrors = validateStep(3);
        setErrors(stepErrors);
        if (Object.keys(stepErrors).length > 0) return;

        const profile = {
            shopName: shopName.trim(),
            ownerName: ownerName.trim(),
            contact: contact.trim(),
            shopContactNumber: contact.trim(),
            serviceAreas: selectedAreas,
            serviceTypes: selectedServices,
            repairServices: selectedServices,
            workingHours: Object.fromEntries(
                days.map((day) => [
                    day,
                    hours[day].enabled
                        ? { isOpen: true, open: hours[day].open, close: hours[day].close }
                        : { isOpen: false, open: null, close: null },
                ])
            ),
        };

        setIsSubmitting(true);
        try {
            await saveShopProfile(profile);
            setSuccess(true);
            setTimeout(() => {
                router.push('/admin-aces');
            }, 800);
        } catch (err) {
            setErrors({ form: err.message || "Failed to save profile. Please check your backend connection." });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="min-h-[100dvh] w-full bg-[color:var(--bg-page)] px-5 py-4 text-[color:var(--text-primary)] [font-family:var(--font-main)] [transition:background_var(--transition),color_var(--transition)] max-[1024px]:px-[14px] max-[1024px]:py-3 max-[520px]:h-auto max-[520px]:overflow-visible max-[520px]:p-3 max-[520px]:p-[10px]">
            
            
            <div className="pointer-events-none" aria-hidden="true" />

            <div className="relative z-[1] mx-auto flex h-[calc(100dvh-32px)] min-h-0 w-full max-w-[1080px] flex-col max-[640px]:h-[calc(100dvh-24px)] max-[768px]:h-auto max-[760px]:min-h-0 max-[520px]:overflow-visible">
                {/* ── Page header ── */}
                {/* <header className="relative w-full shrink-0 pb-[14px] pt-1 text-center max-[768px]:pt-[6px]">
                    <h1 className="m-0 [font-family:var(--font-main)] text-[clamp(22px,2.2vw,30px)] font-extrabold leading-[1.25] tracking-[-0.5px] text-[color:var(--text-primary)] max-[768px]:text-[22px] max-[480px]:text-[20px] max-[360px]:text-[18px]">
                        Set up your <span className="text-[color:var(--accent)]">repair shop</span>
                    </h1>
                    <p className="mx-auto mb-0 mt-[6px] max-w-[560px] [font-family:var(--font-main)] text-[13px] font-normal leading-[1.6] text-[color:var(--text-muted)]">
                        Add your shop details, choose your services, and set your weekly working hours.
                    </p>
                    <div className="absolute right-0 top-1">
                        <ThemeSwitcher />
                    </div>
                </header> */}

                {/* ── Two equal panels ── */}
                <div className="auth-card min-h-[660px] max-w-[1040px] grid-cols-[1.05fr_1.15fr] animate-[auth-fade-in_0.4s_ease-out] max-[700px]:min-h-0 max-[700px]:max-w-[520px] max-[700px]:grid-cols-1 max-[520px]:rounded-[20px]">
                    <div className="auth-toggle-slot"><ThemeSwitcher /></div>

                    {/* ── LEFT panel (unchanged) ── */}
                    <aside className="auth-brand-side max-[700px]:hidden">
                        <div className="auth-brand-glow" aria-hidden="true" />
                        <div className="auth-brand-badge w-fit">
                            <span className="auth-pulsing-dot" />
                            <span>SHOP OWNER PORTAL</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-[10px] [font-family:var(--font-main)] text-[15px] font-bold tracking-[-0.2px] text-[color:var(--text-brand)]">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl [&_img]:h-full [&_img]:w-full [&_img]:object-contain">
                                <Image src="/logo.png" alt="logo" width={44} height={44} />
                            </span>
                            <span>TV Repair Services</span>
                        </div>
                        <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden pt-4 max-[768px]:overflow-visible">


                            <h1 className="auth-brand-title">
                                Set up your shop
                                &amp; <br />
                                <span className="auth-highlight-text">Grow your service.</span>
                            </h1>
                            <p className="mb-6 text-[0.9375rem] leading-[1.6] text-[color:var(--text-muted)] dark:text-[#8b949e]">
                                Add your shop details, choose your repair services, and set your
                                availability so customers know how to reach you.
                            </p>

                            <div className="auth-image-showcase">
                                <Image
                                    src="/tv-repair.jpeg"
                                    alt="Technician repairing a television"
                                    width={600}
                                    height={480}
                                    priority
                                    className="auth-tv-image"
                                />
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <div className="inline-flex items-center gap-[0.4rem] rounded-lg border border-[rgba(226,232,240,0.8)] bg-white/70 px-3 py-[0.35rem] text-[0.75rem] font-semibold text-[color:var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] [&_svg]:text-[#06b6d4] dark:border-[#2d3a4f] dark:bg-white/5 dark:text-[#cdd9e5]">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>4K Ultra HD</span>
                                </div>
                                <div className="inline-flex items-center gap-[0.4rem] rounded-lg border border-[rgba(226,232,240,0.8)] bg-white/70 px-3 py-[0.35rem] text-[0.75rem] font-semibold text-[color:var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] [&_svg]:text-[#06b6d4] dark:border-[#2d3a4f] dark:bg-white/5 dark:text-[#cdd9e5]">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                                    </svg>
                                    <span>Zero Ads</span>
                                </div>
                                <div className="inline-flex items-center gap-[0.4rem] rounded-lg border border-[rgba(226,232,240,0.8)] bg-white/70 px-3 py-[0.35rem] text-[0.75rem] font-semibold text-[color:var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] [&_svg]:text-[#06b6d4] dark:border-[#2d3a4f] dark:bg-white/5 dark:text-[#cdd9e5]">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                                        <line x1="8" y1="21" x2="16" y2="21" />
                                        <line x1="12" y1="17" x2="12" y2="21" />
                                    </svg>
                                    <span>Multi-Device Sync</span>
                                </div>
                            </div>

                            <div className="mt-5 flex shrink-0 items-center gap-2 [font-family:var(--font-main)] text-[11px] font-medium text-[color:var(--text-muted)]">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--text-open)]" />
                                Professional TV repair shop setup
                            </div>
                        </div>
                    </aside>

                    {/* ── RIGHT panel: 3-step form ── */}
                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        className="auth-form-side min-w-0 justify-between"
                    >
                        <div>
                            <Stepper current={step} onStepClick={goToStep} />

                            <div key={`head-${step}`} data-dir={dir} className="wz-slide mb-5">
                                <h2 className="auth-title">
                                    {currentStep.title}
                                </h2>
                                <p className="auth-subtitle">{currentStep.subtitle}</p>
                            </div>

                            {/* Step body (remounts on every step so it fades in and scrolls to top) */}
                            <div
                                key={step}
                                data-dir={dir}
                                className="wz-slide -m-1 overflow-y-auto p-1 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[5px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#cbd5e1] min-[701px]:max-h-[calc(100dvh-380px)] min-[701px]:min-h-[260px]"
                            >

                                {/* ============ STEP 1 — Shop details ============ */}
                                {step === 1 && (
                                    <div className="flex flex-col gap-[1.15rem]">
                                        {/* Shop name */}
                                        <div className="auth-input-group">
                                            <label htmlFor="shopName" className="auth-input-label">Shop name</label>
                                            <div className="auth-input-wrapper">
                                                <span className="auth-input-icon"><Icon name="shop" /></span>
                                                <input
                                                    id="shopName"
                                                    className={`auth-input ${errors.shopName ? "border-[#ef4444]" : ""}`}
                                                    value={shopName}
                                                    onChange={(e) => {
                                                        setShopName(e.target.value);
                                                        clearError("shopName");
                                                    }}
                                                    placeholder="e.g. Sri TV Service Center"
                                                    maxLength={120}
                                                    autoComplete="organization"
                                                />
                                            </div>
                                            <FieldError message={errors.shopName} />
                                        </div>

                                        {/* Owner name */}
                                        <div className="auth-input-group">
                                            <label htmlFor="ownerName" className="auth-input-label">Shop owner name</label>
                                            <div className="auth-input-wrapper">
                                                <span className="auth-input-icon"><Icon name="user" /></span>
                                                <input
                                                    id="ownerName"
                                                    className={`auth-input ${errors.ownerName ? "border-[#ef4444]" : ""}`}
                                                    value={ownerName}
                                                    onChange={(e) => {
                                                        setOwnerName(e.target.value);
                                                        clearError("ownerName");
                                                    }}
                                                    placeholder="Enter owner's full name"
                                                    maxLength={100}
                                                    autoComplete="name"
                                                />
                                            </div>
                                            <FieldError message={errors.ownerName} />
                                        </div>

                                        {/* Contact number */}
                                        <div className="auth-input-group">
                                            <label htmlFor="contact" className="auth-input-label">Shop contact number</label>
                                            <div className="auth-input-wrapper">
                                                <span className="auth-input-icon"><Icon name="phone" /></span>
                                                <span className="pointer-events-none absolute left-[2.75rem] border-r border-[#cbd5e1] pr-2 text-[0.8125rem] font-semibold text-[color:var(--text-secondary)]">
                                                    +91
                                                </span>
                                                <input
                                                    id="contact"
                                                    type="tel"
                                                    inputMode="numeric"
                                                    className={`auth-input pl-[5.4rem] ${errors.contact ? "border-[#ef4444]" : ""}`}
                                                    value={contact}
                                                    onChange={(e) => {
                                                        setContact(e.target.value.replace(/\D/g, "").slice(0, 10));
                                                        clearError("contact");
                                                    }}
                                                    placeholder="10-digit mobile number"
                                                    autoComplete="tel-national"
                                                    maxLength={10}
                                                />
                                            </div>
                                            {errors.contact ? (
                                                <FieldError message={errors.contact} />
                                            ) : (
                                                <span className="text-[0.75rem] text-[color:var(--text-hint)]">
                                                    Enter the mobile number customers can call.
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* ============ STEP 2 — Services & areas ============ */}
                                {step === 2 && (
                                    <div className="flex flex-col gap-6">
                                        {/* Repair services */}
                                        <div className="auth-input-group gap-2">
                                            <div className="auth-input-label">
                                                <span className="inline-flex items-center gap-2">
                                                    <span className="text-[color:var(--text-hint)]"><Icon name="tv" /></span>
                                                    Repair services
                                                </span>
                                                <span className="text-[0.75rem] font-medium text-[color:var(--text-muted)]">
                                                    {selectedServices.length} selected
                                                </span>
                                            </div>
                                            <p className="m-0 text-[0.75rem] text-[color:var(--text-muted)]">
                                                Select the types of TV repairs you provide.
                                            </p>
                                            <ChipGroup
                                                items={serviceTypes}
                                                selected={selectedServices}
                                                onToggle={(item) => toggleItem(setSelectedServices, item, "services")}
                                                name="service"
                                            />
                                            <FieldError message={errors.services} />
                                        </div>

                                        {/* Service areas */}
                                        <div className="auth-input-group gap-2">
                                            <div className="auth-input-label">
                                                <span className="inline-flex items-center gap-2">
                                                    <span className="text-[color:var(--text-hint)]"><Icon name="pin" /></span>
                                                    Service areas
                                                </span>
                                                <span className="text-[0.75rem] font-medium text-[color:var(--text-muted)]">
                                                    {selectedAreas.length} selected
                                                </span>
                                            </div>
                                            <p className="m-0 text-[0.75rem] text-[color:var(--text-muted)]">
                                                Where can customers book your service?
                                            </p>
                                            <ChipGroup
                                                items={serviceAreas}
                                                selected={selectedAreas}
                                                onToggle={(item) => toggleItem(setSelectedAreas, item, "areas")}
                                                name="area"
                                            />
                                            <FieldError message={errors.areas} />
                                        </div>
                                    </div>
                                )}

                                {/* ============ STEP 3 — Working hours ============ */}
                                {step === 3 && (
                                    <div>
                                        <div className="mb-3 flex items-center gap-2 text-[0.75rem] leading-[1.6] text-[color:var(--text-muted)]">
                                            <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#10b981]" />
                                            Switch a day ON to set its hours. Days that are OFF are marked as closed.
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            {days.map((day) => {
                                                const dayHours = hours[day];
                                                const switchId = `day-${day.toLowerCase()}`;

                                                return (
                                                    <div key={day} data-on={dayHours.enabled} className="wz-day">
                                                        {/* column 1: day name + status */}
                                                        <div>
                                                            <label
                                                                htmlFor={switchId}
                                                                className="block cursor-pointer text-[0.8125rem] font-semibold text-[color:var(--text-primary)]"
                                                            >
                                                                {day}
                                                            </label>
                                                            <p className="wz-day-status">
                                                                {dayHours.enabled ? "Open for service" : "Day off"}
                                                            </p>
                                                        </div>

                                                        {/* column 2: opening / closing time */}
                                                        <div className={`wz-day-times ${dayHours.enabled ? "" : "wz-day-times--closed"}`}>
                                                            {dayHours.enabled ? (
                                                                <>
                                                                    <input
                                                                        type="time"
                                                                        aria-label={`${day} opens at`}
                                                                        className="wz-time-input"
                                                                        value={dayHours.open}
                                                                        onChange={(e) => updateHours(day, "open", e.target.value)}
                                                                    />
                                                                    <span className="wz-day-sep">to</span>
                                                                    <input
                                                                        type="time"
                                                                        aria-label={`${day} closes at`}
                                                                        className="wz-time-input"
                                                                        value={dayHours.close}
                                                                        onChange={(e) => updateHours(day, "close", e.target.value)}
                                                                    />
                                                                </>
                                                            ) : (
                                                                <span className="wz-day-closed">Closed all day</span>
                                                            )}
                                                        </div>

                                                        {/* column 3: ON / OFF switch */}
                                                        <label htmlFor={switchId} className="wz-switch">
                                                            <input
                                                                id={switchId}
                                                                type="checkbox"
                                                                role="switch"
                                                                checked={dayHours.enabled}
                                                                onChange={(e) => updateHours(day, "enabled", e.target.checked)}
                                                            />
                                                            <span className="wz-switch-track" />
                                                        </label>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="mt-2">
                                            <FieldError message={errors.hours} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ── Footer: success message + Back / Continue buttons ── */}
                        <div className="mt-5">
                            {errors.form && (
                                <div
                                    className="mb-4 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300 animate-[auth-fade-in_0.3s_ease]"
                                    role="alert"
                                >
                                    <span>{errors.form}</span>
                                </div>
                            )}

                            {success && (
                                <div
                                    className="mb-4 flex items-start gap-3 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-[0.85rem] text-[0.875rem] font-medium text-[#065f46] animate-[auth-fade-in_0.3s_ease]"
                                    role="status"
                                >
                                    <svg className="mt-[2px] shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                        <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                    <span>
                                        Shop profile saved successfully! Redirecting...
                                    </span>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-3 border-t border-[rgba(226,232,240,0.9)] pt-4 max-[480px]:flex-col-reverse max-[480px]:items-stretch">
                                {step === 1 ? (
                                    <Link
                                        href="/auth/login"
                                        className="auth-social-btn w-auto px-6 no-underline max-[480px]:w-full"
                                    >
                                        Back to Home
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={goBack}
                                        className="auth-social-btn w-auto px-6 max-[480px]:w-full"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <line x1="19" y1="12" x2="5" y2="12" />
                                            <polyline points="12 19 5 12 12 5" />
                                        </svg>
                                        <span>Back</span>
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="auth-submit-btn wz-btn-animated w-auto rounded-xl px-7 max-[480px]:w-full disabled:opacity-60"
                                >
                                    <span>{step === steps.length ? (isSubmitting ? "Saving..." : "Save shop profile") : "Continue"}</span>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <line x1="5" y1="12" x2="19" y2="12" />
                                        <polyline points="12 5 19 12 12 19" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </form>

                </div>
            </div>
        </main>
    );
}