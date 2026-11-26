import { useEffect, useRef, useState } from 'react';
import { adminGet, adminPatch, adminPost } from '../../lib/adminApi';
import { Badge, Button, Card, EmptyState, Spinner, PageHeader, useFeedback } from '../../components/admin/ui';
import { renderMarkdown } from '../../lib/markdown';

const STATUS = {
    ai: { label: 'Dijawab AI', tone: 'green' },
    waiting_admin: { label: 'Menunggu admin', tone: 'yellow' },
    admin: { label: 'Ditangani admin', tone: 'blue' },
    closed: { label: 'Ditutup', tone: 'gray' },
};

const FILTERS = [
    { value: '', label: 'Semua' },
    { value: 'waiting_admin', label: 'Menunggu' },
    { value: 'admin', label: 'Ditangani' },
    { value: 'ai', label: 'AI' },
    { value: 'closed', label: 'Ditutup' },
];

function StatusBadge({ status }) {
    const s = STATUS[status] || { label: status, tone: 'gray' };
    return <Badge tone={s.tone}>{s.label}</Badge>;
}

function formatTime(value) {
    if (!value) return '';
    const d = new Date(value);
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay ? d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function ChatLogs() {
    const { toast } = useFeedback();
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState('');
    const [selected, setSelected] = useState(null);
    const [loadingSession, setLoadingSession] = useState(false);
    const [reply, setReply] = useState('');
    const [sending, setSending] = useState(false);
    const bottomRef = useRef(null);

    async function load(currentStatus = status) {
        try {
            const res = await adminGet(`/chat/sessions?per_page=50${currentStatus ? `&status=${currentStatus}` : ''}`);
            setSessions(res.data || []);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        setLoading(true);
        load(status);
    }, [status]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ block: 'end' });
    }, [selected?.messages?.length]);

    async function open(uuid, silent = false) {
        if (!silent) setLoadingSession(true);
        try {
            const res = await adminGet(`/chat/sessions/${uuid}`);
            setSelected(res.data);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoadingSession(false);
        }
    }

    async function changeStatus(next) {
        try {
            await adminPatch(`/chat/sessions/${selected.uuid}`, { status: next });
            toast(next === 'closed' ? 'Percakapan ditutup.' : 'Percakapan diambil alih admin.');
            await Promise.all([load(), open(selected.uuid, true)]);
        } catch (e) {
            toast(e.message, 'error');
        }
    }

    async function sendReply(e) {
        e.preventDefault();
        if (!selected || !reply.trim()) return;
        setSending(true);
        try {
            await adminPost(`/chat/sessions/${selected.uuid}/reply`, { content: reply.trim() });
            setReply('');
            await Promise.all([open(selected.uuid, true), load()]);
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSending(false);
        }
    }

    const waitingCount = sessions.filter((s) => s.status === 'waiting_admin').length;

    return (
        <div>
            <PageHeader title="Log Percakapan" description="Pantau jawaban Elle dan balas pelanggan yang dialihkan ke admin." />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
                <Card className={`flex max-h-[78vh] flex-col ${selected ? 'hidden lg:flex' : ''}`}>
                    <div className="hide-scroll flex gap-1 overflow-x-auto border-b border-gray-100 p-2">
                        {FILTERS.map((f) => (
                            <button
                                key={f.value}
                                onClick={() => setStatus(f.value)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${status === f.value ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                            >
                                {f.label}
                                {f.value === 'waiting_admin' && status === '' && waitingCount > 0 && <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-white">{waitingCount}</span>}
                            </button>
                        ))}
                    </div>
                    <div className="flex-1 overflow-y-auto p-2">
                        {loading && <div className="flex justify-center py-10 text-gray-400"><Spinner /></div>}
                        {!loading && sessions.length === 0 && <EmptyState title="Belum ada percakapan" />}
                        {!loading &&
                            sessions.map((s) => {
                                const msgs = s.messages || [];
                                const firstUser = msgs.find((m) => m.role === 'user');
                                const active = selected?.uuid === s.uuid;
                                return (
                                    <button
                                        key={s.uuid}
                                        onClick={() => open(s.uuid)}
                                        className={`mb-1 block w-full rounded-xl p-3 text-left transition ${active ? 'bg-gray-100 ring-1 ring-gray-300' : 'hover:bg-gray-50'}`}
                                    >
                                        <div className="mb-1 flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-semibold text-gray-900">{s.customer_name || `Pelanggan #${s.uuid.slice(0, 6)}`}</span>
                                            <span className="shrink-0 text-[11px] text-gray-400">{formatTime(s.last_message_at || s.created_at)}</span>
                                        </div>
                                        <p className="mb-1.5 truncate text-sm text-gray-600">{firstUser?.content || '(tanpa pesan)'}</p>
                                        <div className="flex items-center gap-2">
                                            <StatusBadge status={s.status} />
                                            <span className="text-[11px] text-gray-400">{msgs.length} pesan</span>
                                        </div>
                                    </button>
                                );
                            })}
                    </div>
                </Card>

                <Card className={`flex max-h-[78vh] min-h-[420px] flex-col ${selected ? '' : 'hidden lg:flex'}`}>
                    {!selected ? (
                        <div className="flex flex-1 items-center justify-center">
                            <EmptyState title="Pilih percakapan" description="Klik salah satu percakapan untuk melihat detail dan membalas." />
                        </div>
                    ) : (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
                                <div className="flex items-center gap-3">
                                    <button onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden" aria-label="Kembali">←</button>
                                    <div>
                                        <h2 className="font-semibold text-gray-900">{selected.customer_name || `Pelanggan #${selected.uuid.slice(0, 6)}`}</h2>
                                        <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                                            <StatusBadge status={selected.status} />
                                            {selected.customer_contact && <span>{selected.customer_contact}</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {selected.status !== 'admin' && selected.status !== 'closed' && <Button size="sm" variant="secondary" onClick={() => changeStatus('admin')}>Ambil alih</Button>}
                                    {selected.status !== 'closed' && <Button size="sm" variant="secondary" onClick={() => changeStatus('closed')}>Tutup</Button>}
                                </div>
                            </div>

                            {selected.handoff_reason && (
                                <div className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-800">Alasan dialihkan: {selected.handoff_reason}</div>
                            )}

                            <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAFAF8] p-4">
                                {loadingSession && <div className="flex justify-center py-6 text-gray-400"><Spinner /></div>}
                                {(selected.messages || []).map((m) => {
                                    const isUser = m.role === 'user';
                                    return (
                                        <div key={m.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                                            <div className="max-w-[80%]">
                                                <p className={`mb-1 text-[11px] text-gray-400 ${isUser ? '' : 'text-right'}`}>
                                                    {isUser ? 'Pelanggan' : m.role === 'admin' ? 'Admin' : 'Elle (AI)'} · {formatTime(m.created_at)}
                                                </p>
                                                <div
                                                    className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] ${
                                                        isUser ? 'rounded-tl-md bg-white ring-1 ring-gray-200' : m.role === 'admin' ? 'rounded-tr-md bg-amber-100 text-amber-950' : 'rounded-tr-md bg-gray-900 text-white'
                                                    }`}
                                                >
                                                    {renderMarkdown(m.content)}
                                                </div>
                                                {(m.category || m.response_time_ms != null) && (
                                                    <div className={`mt-1 flex gap-1.5 text-[10px] text-gray-400 ${isUser ? '' : 'justify-end'}`}>
                                                        {m.category && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-600">{m.category}</span>}
                                                        {m.response_time_ms != null && <span>{(m.response_time_ms / 1000).toFixed(1)} dtk</span>}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={bottomRef} />
                            </div>

                            {selected.status === 'closed' ? (
                                <p className="border-t border-gray-100 p-4 text-center text-sm text-gray-400">Percakapan sudah ditutup.</p>
                            ) : (
                                <form onSubmit={sendReply} className="flex gap-2 border-t border-gray-100 p-3">
                                    <textarea
                                        rows={1}
                                        value={reply}
                                        onChange={(e) => setReply(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) sendReply(e);
                                        }}
                                        placeholder="Balas sebagai admin... (Enter untuk kirim)"
                                        className="flex-1 resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
                                    />
                                    <Button type="submit" loading={sending} disabled={!reply.trim()}>Kirim</Button>
                                </form>
                            )}
                        </>
                    )}
                </Card>
            </div>
        </div>
    );
}
