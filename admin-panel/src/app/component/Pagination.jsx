"use client";

import React from "react";

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  itemName = "items",
  onPageChange,
  className = "",
}) {
  const safeCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, totalItems);

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4 bg-slate-50/60 dark:bg-[#1c2333]/60 border-t border-[var(--bg-card-border)] text-xs text-slate-600 dark:text-slate-400 transition-colors ${className}`}
    >
      <div>
        Showing{" "}
        <strong className="text-slate-900 dark:text-slate-100 font-semibold">
          {startItem}
        </strong>{" "}
        to{" "}
        <strong className="text-slate-900 dark:text-slate-100 font-semibold">
          {endItem}
        </strong>{" "}
        of{" "}
        <strong className="text-slate-900 dark:text-slate-100 font-semibold">
          {totalItems}
        </strong>{" "}
        {itemName}
      </div>

      {/* Pagination Controls: left / right arrows */}
      <nav className="flex items-center gap-2" aria-label={`${itemName} pagination`}>
        <button
          type="button"
          onClick={() => onPageChange && onPageChange(Math.max(safeCurrentPage - 1, 1))}
          disabled={safeCurrentPage <= 1}
          aria-label="Previous page"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[color:var(--border)] text-[color:var(--text-secondary)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color:var(--border)] disabled:hover:text-[color:var(--text-secondary)]"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <span className="min-w-[3.25rem] text-center text-xs font-semibold text-[color:var(--text-primary)]">
          {safeCurrentPage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange && onPageChange(Math.min(safeCurrentPage + 1, totalPages))}
          disabled={safeCurrentPage >= totalPages}
          aria-label="Next page"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[color:var(--border)] text-[color:var(--text-secondary)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color:var(--border)] disabled:hover:text-[color:var(--text-secondary)]"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </nav>
    </div>
  );
}
