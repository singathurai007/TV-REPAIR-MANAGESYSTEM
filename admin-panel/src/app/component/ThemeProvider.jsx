"use client";

import React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Filter out React 19 / Next.js 16 false-positive Turbopack error for next-themes internal script tag
if (typeof console !== "undefined" && console.error) {
  const originalError = console.error;
  console.error = (...args) => {
    if (
      typeof args[0] === "string" &&
      (args[0].includes("Encountered a script tag") ||
        args[0].includes("Scripts inside React components"))
    ) {
      return;
    }
    originalError(...args);
  };
}

export default function ThemeProvider({ children }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
    >
      {children}
    </NextThemesProvider>
  );
}