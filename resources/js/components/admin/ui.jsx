import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

/* ============================================================
 * Komponen UI bersama untuk Admin Panel Ellewins.
 * ============================================================ */

export const inputCls =
    'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-900/5 disabled:bg-gray-50';

const BUTTON_VARIANTS = {
    primary: 'bg-[#141414] text-white hover:bg-black shadow-sm',
    secondary: 'bg-white text-gray-800 border border-gray-200 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
    ghost: 'text-gray-600 hover:bg-gray-100',
    'danger-ghost': 'text-red-600 hover:bg-red-50',
};

export function Button({ variant = 'primary', size = 'md', loading = false, className = '', children, disabled, ...props }) {
    const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm', icon: 'p-2 text-sm' };
    return (
        <button
            {...props}
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]} ${BUTTON_VARIANTS[variant]} ${className}`}
        >
            {loading && <Spinner className="h-4 w-4" />}
            {children}
        </button>
    );
}

export function Spinner({ className = 'h-5 w-5' }) {
    return (
        <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.2" strokeWidth="4" />
            <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
    );
}

export function PageHeader({ title, description, actions }) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{title}</h1>
                {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Card({ className = '', children }) {
    return <div className={`rounded-2xl border border-gray-100 bg-white shadow-sm ${className}`}>{children}</div>;
}

const BADGE_TONES = {
    gray: 'bg-gray-100 text-gray-700',
    green: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10',
    yellow: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/10',
    red: 'bg-red-50 text-red-700 ring-1 ring-red-600/10',
    blue: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/10',
    dark: 'bg-gray-900 text-white',
};

export function Badge({ tone = 'gray', children }) {
    return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_TONES[tone]}`}>{children}</span>;
}

export function Field({ label, hint, error, full = false, children }) {
    return (
        <label className={`block ${full ? 'md:col-span-2' : ''}`}>
            <span className="text-sm font-medium text-gray-800">{label}</span>
            <div className="mt-1.5">{children}</div>
            {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
        </label>
    );
}

export function Toggle({ checked, onChange, label }) {
    return (
        <label className="inline-flex cursor-pointer items-center gap-3 text-sm text-gray-800">
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-gray-900' : 'bg-gray-200'}`}
            >
                <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-5' : ''}`} />
            </button>
            {label}
        </label>
    );
}

export function SearchInput({ value, onChange, placeholder = 'Cari...' }) {
    return (
        <div className="relative w-full sm:w-64">
            <svg className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clipRule="evenodd" />
            </svg>
            <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} pl-9`} />
        </div>
    );
}

export function EmptyState({ title, description, action }) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0-3-3m3 3 3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" />
                </svg>
            </div>
            <p className="font-semibold text-gray-900">{title}</p>
            {description && <p className="mt-1 max-w-sm text-sm text-gray-500">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
    return Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-gray-50">
            {Array.from({ length: cols }).map((__, c) => (
                <td key={c} className="px-4 py-4">
                    <div className="h-3.5 animate-pulse rounded bg-gray-100" style={{ width: `${50 + ((r + c) % 4) * 12}%` }} />
                </td>
            ))}
        </tr>
    ));
}

/** Tabel responsif standar. `head` berupa array label kolom. */
export function DataTable({ head, children }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50/70 text-xs tracking-wide text-gray-500 uppercase">
                    <tr>
                        {head.map((h, i) => (
                            <th key={i} className={`px-4 py-3 font-semibold whitespace-nowrap ${i === head.length - 1 ? 'text-right' : ''}`}>{h}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">{children}</tbody>
            </table>
        </div>
    );
}

export function Modal({ open, onClose, title, description, children, footer, size = 'lg' }) {
    const widths = { sm: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' };

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && onClose?.();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-gray-950/40 backdrop-blur-[2px]" onClick={onClose} />
            <div className={`relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${widths[size]}`}>
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
                        {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700" aria-label="Tutup">
                        <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" /></svg>
                    </button>
                </div>
                <div className="overflow-y-auto px-6 py-5">{children}</div>
                {footer && <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-6 py-4 sm:flex-row sm:justify-end">{footer}</div>}
            </div>
        </div>
    );
}

/* ---------------- Toast & Confirm (context) ---------------- */

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const [confirmState, setConfirmState] = useState(null);
    const idRef = useRef(0);

    const toast = useCallback((message, tone = 'success') => {
        const id = ++idRef.current;
        setToasts((t) => [...t, { id, message, tone }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
    }, []);

    const confirm = useCallback(
        (options) => new Promise((resolve) => setConfirmState({ ...options, resolve })),
        [],
    );

    function closeConfirm(result) {
        confirmState?.resolve(result);
        setConfirmState(null);
    }

    return (
        <FeedbackContext.Provider value={{ toast, confirm }}>
            {children}

            <div className="pointer-events-none fixed right-4 bottom-4 z-[200] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 text-sm shadow-lg ring-1 ${
                            t.tone === 'error' ? 'bg-red-600 text-white ring-red-700' : 'bg-gray-900 text-white ring-black'
                        }`}
                    >
                        <span className="mt-0.5">{t.tone === 'error' ? '⚠' : '✓'}</span>
                        <span className="flex-1">{t.message}</span>
                    </div>
                ))}
            </div>

            <Modal
                open={!!confirmState}
                onClose={() => closeConfirm(false)}
                size="sm"
                title={confirmState?.title || 'Konfirmasi'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => closeConfirm(false)}>Batal</Button>
                        <Button variant={confirmState?.danger === false ? 'primary' : 'danger'} onClick={() => closeConfirm(true)}>
                            {confirmState?.confirmLabel || 'Hapus'}
                        </Button>
                    </>
                }
            >
                <p className="text-sm text-gray-600">{confirmState?.message}</p>
            </Modal>
        </FeedbackContext.Provider>
    );
}

export function useFeedback() {
    return useContext(FeedbackContext);
}

/** Ambil pesan error validasi pertama per field dari respons 422 Laravel. */
export function fieldErrors(err) {
    const errors = err?.data?.errors || {};
    return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}
