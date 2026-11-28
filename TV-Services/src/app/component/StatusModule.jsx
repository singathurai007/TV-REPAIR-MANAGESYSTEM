
'use client';
// src/component/StatusModal.jsx
// The shop owner creates lead statuses here: a NAME and a RANK (1 = first in the dropdown).
// Statuses created here show up in the status dropdown next to "Call Customer" (and in the filters).
//   <StatusModal open onClose={...} statuses={[{name, rank, used}]} onChange={(newList) => ...} />
import React, { useEffect, useRef, useState } from 'react';
import { addStatus, moveStatus, removeStatus } from '@/lib/mechanic-plan';

const Icon = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const X = <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>;
const TRASH = <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>;
const PLUS = <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>;
const SEARCH = <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>;

const INPUT = 'h-11 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-3 text-[0.9rem] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-hint)] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-ring)]';
const SMALL_SELECT = 'h-9 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-2 text-[0.8rem] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]';

export default function StatusModal({ open, onClose, statuses, onChange }) {
  const [name, setName] = useState('');
  const [rank, setRank] = useState(statuses.length + 1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [picked, setPicked] = useState([]);   // statuses clicked in the chip row; shown as tags inside the input box
  const nameRef = useRef(null);

  useEffect(() => { if (open) { setName(''); setPicked([]); setRank(statuses.length + 1); setError(''); setConfirm(null); setTimeout(() => nameRef.current?.focus(), 30); } }, [open]); // eslint-disable-line
  useEffect(() => {
    if (!open) return;
    const key = (e) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [open, onClose]);

  if (!open) return null;
  const n = statuses.length;

  const run = async (fn) => { setBusy(true); setError(''); try { const list = await fn(); onChange(list); return list; } catch (e) { setError(e.message); } finally { setBusy(false); } };

  const create = async (e) => {
    e.preventDefault();
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return setError('Enter a status name (at least 2 letters)');
    const list = await run(() => addStatus(clean, Number(rank)));
    if (list) { setName(''); setRank(list.length + 1); nameRef.current?.focus(); }
  };

  // live preview of the order the dropdown will have
  const clean = name.trim();
  const order = (() => { const a = statuses.map((s) => ({ name: s.name })); if (clean) a.splice(Math.min(Math.max(1, Number(rank)), n + 1) - 1, 0, { name: clean, fresh: true }); return a; })();

  // numbered dropdown order: New, Viewed, then the shop's statuses (plus the live preview of the one being typed)
  const numbered = order.map((s, i) => ({ ...s, no: i + 1 }));

  // the "Status name" input doubles as the search: typing filters the chips and "Your statuses"
  const q = name.trim().toLowerCase();
  // delete every tagged status one by one; a status still used by a lead is refused by the backend and stays tagged
  const removePicked = async () => {
    setBusy(true); setError('');
    const failed = [];
    for (const nm of picked) {
      try { const list = await removeStatus(nm); onChange(list); setPicked((p) => p.filter((x) => x !== nm)); }
      catch (e) { failed.push(`${nm}: ${e.message}`); }
    }
    if (failed.length) setError(failed.join(' · '));
    setBulkConfirm(false); setBusy(false);
  };
  const togglePick = (nm) => { setPicked((p) => (p.includes(nm) ? p.filter((x) => x !== nm) : [...p, nm])); nameRef.current?.focus(); };
  // tags in the input box narrow "Your statuses" to those statuses; typing text filters by name
  const visible = statuses.filter((s) => (!picked.length || picked.includes(s.name)) && (!q || s.name.toLowerCase().includes(q)));

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="status-modal-title"
        className="flex max-h-[92dvh] w-full max-w-[34rem] flex-col overflow-hidden rounded-t-3xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--bg-card-border)] px-6 py-5">
          <div>
            <h2 id="status-modal-title" className="m-0 text-[1.2rem] font-extrabold text-[var(--text-primary)]">Lead <span className="text-[#ef4444]">Status</span></h2>
            <p className="m-0 mt-1 text-[0.82rem] text-[var(--text-muted)]">Create a status and choose its rank. It then appears in the dropdown next to Call Customer.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"><Icon size={18}>{X}</Icon></button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <form onSubmit={create} noValidate className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <label className="grid gap-1.5 text-[0.8rem] font-semibold text-[var(--text-secondary)]">Status name
              <span
                onClick={() => nameRef.current?.focus()}
                className="flex min-h-11 w-full min-w-0 cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-2.5 py-1.5 focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_var(--accent-ring)]"
              >
                {picked.map((p) => (
                  <span key={p} className="inline-flex items-center gap-1 rounded-full bg-[rgba(239,68,68,0.14)] py-0.5 pl-2.5 pr-1 text-[0.78rem] font-bold text-[#ef4444]">
                    {p}
                    <button type="button" onClick={(e) => { e.stopPropagation(); togglePick(p); }} aria-label={`Remove ${p}`} className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[#ef4444] hover:bg-[rgba(239,68,68,0.2)]">
                      <Icon size={11}>{X}</Icon>
                    </button>
                  </span>
                ))}
                <input
                  ref={nameRef}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Backspace' && !name && picked.length) setPicked((p) => p.slice(0, -1)); }}
                  maxLength={24}
                  autoComplete="off"
                  placeholder={picked.length ? '' : 'e.g. Quote sent'}
                  className="h-8 min-w-[6rem] flex-1 border-0 bg-transparent px-1 text-[0.9rem] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-hint)]"
                />
              </span>
            </label>
            <label className="grid gap-1.5 text-[0.8rem] font-semibold text-[var(--text-secondary)]">Rank
              <select className={`${INPUT} cursor-pointer`} value={rank} onChange={(e) => setRank(Number(e.target.value))}>
                {Array.from({ length: n + 1 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}{i === 0 ? ' (first)' : i === n ? ' (last)' : ''}</option>)}
              </select>
            </label>

            <div className="sm:col-span-2">
              <p className="m-0 mb-2 text-[0.74rem] font-bold uppercase tracking-[0.06em] text-[var(--text-hint)]">Order in the dropdown</p>
              <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-[0.78rem] font-semibold">
                {numbered.filter((s) => s.fresh || !q || s.name.toLowerCase().includes(q)).map((s) => (
                  <li key={s.name}>
                    {s.fresh || s.fixed ? (
                      <span className={`inline-block rounded-full px-2.5 py-1 ${s.fresh ? 'border border-dashed border-[#ef4444] bg-[rgba(239,68,68,0.1)] text-[#ef4444]' : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'}`}>{s.no}. {s.name}</span>
                    ) : (
                      <button type="button" onClick={() => togglePick(s.name)} aria-pressed={picked.includes(s.name)} title="Click to add it in the input box" className={`cursor-pointer rounded-full border px-2.5 py-1 text-[0.78rem] font-semibold transition ${picked.includes(s.name) ? 'border-[#ef4444] bg-[rgba(239,68,68,0.14)] text-[#ef4444]' : 'border-transparent bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'}`}>{s.no}. {s.name}</button>
                    )}
                  </li>
                ))}
              </ol>
              <p className="m-0 mt-1.5 text-[0.74rem] text-[var(--text-hint)]">Rank 1 comes first. A higher rank means the lead is further along. The last rank counts as completed on the dashboard.</p>
            </div>

            {error && <p role="alert" className="m-0 text-[0.82rem] font-semibold text-[#ef4444] sm:col-span-2">{error}</p>}
            <button type="submit" disabled={busy} className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-gradient-to-br from-[#fb0d0d] to-[#e11d1d] text-[0.9rem] font-bold text-white shadow-[0_10px_20px_-8px_rgba(220,38,38,0.65)] transition hover:brightness-110 disabled:opacity-60 sm:col-span-2">
              <Icon>{PLUS}</Icon>{busy ? 'Saving...' : 'Create status'}
            </button>
          </form>

          <div className="mb-3 mt-7 flex items-center justify-between gap-3">
            <h3 className="m-0 text-[0.95rem] font-extrabold text-[var(--text-primary)]">Your statuses</h3>
            <span className="text-[0.74rem] font-bold text-[var(--text-muted)]">{visible.length} of {n}</span>
          </div>

          {picked.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.08)] px-3.5 py-2.5">
              <span className="text-[0.82rem] font-bold text-[#ef4444]">{picked.length} selected: {picked.join(', ')}</span>
              {bulkConfirm ? (
                <span className="flex gap-1.5">
                  <button type="button" disabled={busy} onClick={removePicked} className="h-9 cursor-pointer rounded-lg border-0 bg-[#dc2626] px-3 text-[0.78rem] font-bold text-white disabled:opacity-60">{busy ? 'Deleting...' : `Yes, delete ${picked.length}`}</button>
                  <button type="button" disabled={busy} onClick={() => setBulkConfirm(false)} className="h-9 cursor-pointer rounded-lg border border-[var(--border)] bg-transparent px-3 text-[0.78rem] font-bold text-[var(--text-secondary)]">Cancel</button>
                </span>
              ) : (
                <button type="button" disabled={busy || picked.length >= n} onClick={() => setBulkConfirm(true)} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#dc2626] px-3 text-[0.78rem] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
                  <Icon size={14}>{TRASH}</Icon>Delete selected
                </button>
              )}
              {error && <p role="alert" className="m-0 w-full text-[0.78rem] font-semibold text-[#ef4444]">{error}</p>}
            </div>
          )}

          <ul className="m-0 grid list-none gap-2 p-0">
            {visible.length === 0 && (
              <li className="rounded-xl border border-dashed border-[var(--border)] px-4 py-6 text-center text-[0.82rem] text-[var(--text-muted)]">
                No existing status matches{q ? ` "${name.trim()}"` : ''}.
              </li>
            )}
            {visible.map((s) => (
              <li key={s.name} className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(239,68,68,0.12)] text-[0.78rem] font-extrabold text-[#ef4444]">{s.rank}</span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-[0.9rem] text-[var(--text-primary)]">{s.name}</strong>
                  <span className="text-[0.72rem] text-[var(--text-muted)]">{s.used ? `used by ${s.used} lead${s.used === 1 ? '' : 's'}` : 'not used yet'}</span>
                </span>
                <select className={SMALL_SELECT} value={s.rank} disabled={busy} aria-label={`Rank of ${s.name}`} onChange={(e) => run(() => moveStatus(s.name, Number(e.target.value)))}>
                  {Array.from({ length: n }, (_, i) => <option key={i + 1} value={i + 1}>Rank {i + 1}</option>)}
                </select>
                {confirm === s.name ? (
                  <span className="flex gap-1.5">
                    <button type="button" onClick={() => { setConfirm(null); run(() => removeStatus(s.name)); }} className="h-9 cursor-pointer rounded-lg border-0 bg-[#dc2626] px-3 text-[0.78rem] font-bold text-white">Delete</button>
                    <button type="button" onClick={() => setConfirm(null)} className="h-9 cursor-pointer rounded-lg border border-[var(--border)] bg-transparent px-3 text-[0.78rem] font-bold text-[var(--text-secondary)]">Cancel</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirm(s.name)} disabled={busy || n === 1} aria-label={`Delete ${s.name}`} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:border-[#ef4444] hover:text-[#ef4444] disabled:cursor-not-allowed disabled:opacity-40"><Icon>{TRASH}</Icon></button>
                )}
              </li>
            ))}
          </ul>
          <p className="m-0 mt-3 text-[0.74rem] text-[var(--text-hint)]">A status that is used by a lead cannot be deleted. Every user (owner and employees) keeps his own status on each lead.</p>
        </div>

        <div className="flex justify-end border-t border-[var(--bg-card-border)] px-6 py-4">
          <button type="button" onClick={onClose} className="h-10 cursor-pointer rounded-xl border border-[var(--border)] bg-transparent px-6 text-[0.85rem] font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]">Done</button>
        </div>
      </div>
    </div>
  );
}
