import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createChatSession, getChatSession, sendChatMessage, submitChatFeedback, requestHandoff, getProduct } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { renderMarkdown } from '../lib/markdown';

const SESSION_KEY = 'ellewins_chat_session';
const SUGGESTIONS = ['Lihat size chart', 'Bahannya panas?', 'Pesan via WA', 'Rekomendasi outfit'];

const WELCOME = 'Hai Kak! Aku Elle 👋 Mau cari produk, cek stok, atau tanya ukuran?';

export default function Chat() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const productSlug = searchParams.get('product');

    const [sessionUuid, setSessionUuid] = useState(null);
    const [messages, setMessages] = useState([{ id: 'welcome', role: 'assistant', content: WELCOME, local: true }]);
    const [productContext, setProductContext] = useState(null);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState('ai');
    const [handoff, setHandoff] = useState(false);
    const chatBoxRef = useRef(null);

    // Inisialisasi sesi
    useEffect(() => {
        let cancelled = false;
        async function init() {
            let uuid = localStorage.getItem(SESSION_KEY);
            // Jika ada konteks produk, buat sesi baru agar konteksnya benar.
            if (productSlug) {
                try {
                    const prod = await getProduct(productSlug);
                    setProductContext(prod.data);
                    const session = await createChatSession({ product_id: prod.data.id, channel: 'web' });
                    uuid = session.data.uuid;
                    localStorage.setItem(SESSION_KEY, uuid);
                    if (!cancelled) setSessionUuid(uuid);
                    return;
                } catch {
                    /* lanjut tanpa konteks */
                }
            }
            if (uuid) {
                try {
                    const session = await getChatSession(uuid);
                    if (cancelled) return;
                    setSessionUuid(uuid);
                    setStatus(session.data.status);
                    if (['waiting_admin', 'admin'].includes(session.data.status)) setHandoff(true);
                    const history = (session.data.messages || []).map((m) => ({ id: m.id, role: m.role, content: m.content, metadata: m.metadata, created_at: m.created_at }));
                    if (history.length) setMessages(history);
                    return;
                } catch {
                    /* sesi lama invalid, buat baru */
                }
            }
            try {
                const session = await createChatSession({ channel: 'web' });
                if (cancelled) return;
                localStorage.setItem(SESSION_KEY, session.data.uuid);
                setSessionUuid(session.data.uuid);
            } catch {
                /* biarkan input nonaktif */
            }
        }
        init();
        return () => {
            cancelled = true;
        };
    }, [productSlug]);

    useEffect(() => {
        const el = chatBoxRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [messages, sending]);

    // Saat percakapan dialihkan ke admin, cek balasan admin secara berkala.
    useEffect(() => {
        if (!sessionUuid || !['waiting_admin', 'admin'].includes(status)) return undefined;
        const timer = setInterval(async () => {
            try {
                const session = await getChatSession(sessionUuid);
                setStatus(session.data.status);
                const adminMessages = (session.data.messages || []).filter((m) => m.role === 'admin');
                setMessages((current) => {
                    const known = new Set(current.map((m) => m.id));
                    const fresh = adminMessages.filter((m) => !known.has(m.id)).map((m) => ({ id: m.id, role: m.role, content: m.content, created_at: m.created_at }));
                    return fresh.length ? [...current, ...fresh] : current;
                });
            } catch {
                /* abaikan */
            }
        }, 8000);
        return () => clearInterval(timer);
    }, [sessionUuid, status]);

    async function send(text) {
        const content = (text ?? input).trim();
        if (!content || sending || !sessionUuid) return;
        setSending(true);
        setMessages((m) => [...m, { id: `tmp-${Date.now()}`, role: 'user', content }]);
        setInput('');
        try {
            const res = await sendChatMessage(sessionUuid, content);
            const products = res.products?.data || res.products || [];
            setMessages((m) => [
                ...m,
                {
                    id: res.assistant_message.id,
                    role: 'assistant',
                    content: res.assistant_message.content,
                    metadata: { ...res.assistant_message.metadata, products },
                },
            ]);
            setStatus(res.session_status);
            if (res.needs_handoff || res.session_status === 'waiting_admin' || res.session_status === 'admin') setHandoff(true);
        } catch (e) {
            const msg = e.status === 429 ? 'Pesannya terlalu cepat, Kak. Tunggu sebentar lalu coba lagi ya.' : 'Maaf Kak, ada kendala teknis. Coba lagi sebentar ya.';
            setMessages((m) => [...m, { id: `err-${Date.now()}`, role: 'assistant', content: msg, local: true }]);
        } finally {
            setSending(false);
        }
    }

    async function feedback(messageId, rating) {
        if (!sessionUuid) return;
        try {
            await submitChatFeedback(sessionUuid, { rating, chat_message_id: messageId });
        } catch {
            /* abaikan */
        }
        setMessages((m) => m.map((msg) => (msg.id === messageId ? { ...msg, feedbackGiven: rating } : msg)));
    }

    async function handoffToAdmin() {
        if (!sessionUuid) return;
        try {
            await requestHandoff(sessionUuid, 'Minta bantuan admin');
            setHandoff(true);
            setStatus('waiting_admin');
        } catch {
            /* abaikan */
        }
    }

    async function startNewChat() {
        localStorage.removeItem(SESSION_KEY);
        setMessages([{ id: 'welcome', role: 'assistant', content: WELCOME, local: true }]);
        setHandoff(false);
        setStatus('ai');
        setProductContext(null);
        setSessionUuid(null);
        if (productSlug) {
            navigate('/chat', { replace: true });
            return;
        }
        try {
            const session = await createChatSession({ channel: 'web' });
            localStorage.setItem(SESSION_KEY, session.data.uuid);
            setSessionUuid(session.data.uuid);
        } catch {
            /* abaikan */
        }
    }

    const suggestions = productContext ? ['Ukuran yang pas untuk saya?', 'Stok warna lain ada?', 'Bahannya panas?', 'Cara perawatannya?'] : SUGGESTIONS;
    const isOver = status === 'closed';

    return (
        <div className="flex h-dvh flex-col bg-[#F8F7F3] md:items-center md:justify-center md:bg-[#E9E7E1] md:p-6">
            <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#F8F7F3] md:h-[min(820px,92vh)] md:max-w-xl md:rounded-[2rem] md:shadow-2xl md:ring-1 md:ring-black/5">
                {/* Header */}
                <header className="z-10 flex items-center justify-between gap-3 bg-[#1A1A1A] px-4 py-3.5 text-white">
                    <div className="flex items-center gap-3">
                        <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} className="-ml-1 rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Kembali">
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.79 5.23a.75.75 0 0 1-.02 1.06L8.83 10l3.94 3.71a.75.75 0 1 1-1.04 1.08l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 0 1 1.06.02Z" clipRule="evenodd" /></svg>
                        </button>
                        <div className="relative">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 font-bold">E</div>
                            <span className={`absolute right-0 bottom-0 h-3 w-3 rounded-full ring-2 ring-[#1A1A1A] ${status === 'ai' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        </div>
                        <div>
                            <h1 className="text-sm leading-tight font-bold">Elle · Ellewins</h1>
                            <p className="text-[11px] text-gray-400">{status === 'ai' ? 'Asisten fashion · online' : isOver ? 'Percakapan selesai' : 'Terhubung ke admin toko'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        {!handoff && !isOver && (
                            <button onClick={handoffToAdmin} disabled={!sessionUuid} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-white/20 disabled:opacity-50">
                                Hubungi admin
                            </button>
                        )}
                        <button onClick={startNewChat} title="Mulai percakapan baru" className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Percakapan baru">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
                        </button>
                    </div>
                </header>

                {/* Konteks produk */}
                {productContext && (
                    <Link to={`/produk/${productContext.slug}`} className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-2.5 hover:bg-gray-50">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#e8e6df]">
                            {(productContext.images || [])[0]?.url && <img src={productContext.images[0].url} alt="" className="h-full w-full object-cover" />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] text-gray-500">Menanyakan produk</p>
                            <p className="truncate text-sm font-semibold">{productContext.name}</p>
                        </div>
                        <span className="text-sm font-semibold">{formatRupiah(productContext.price)}</span>
                    </Link>
                )}

                {/* Area chat */}
                <div ref={chatBoxRef} className="hide-scroll flex flex-1 flex-col gap-4 overflow-y-auto p-4">
                    <p className="self-center rounded-full bg-gray-200/70 px-3 py-1 text-center text-[11px] text-gray-500">Jawaban Elle berdasarkan data katalog & kebijakan toko</p>
                    {messages.map((m) => <Bubble key={m.id} msg={m} onFeedback={feedback} />)}
                    {sending && (
                        <div className="flex items-end gap-2 self-start">
                            <Avatar />
                            <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 shadow-sm ring-1 ring-gray-200">
                                {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: `${d}ms` }} />)}
                            </div>
                        </div>
                    )}
                </div>

                {handoff && !isOver && (
                    <div className="border-t border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-800">
                        Percakapan diteruskan ke admin toko. Balasan admin akan muncul di sini, atau lewat WhatsApp pada jam kerja.
                    </div>
                )}

                {isOver ? (
                    <div className="border-t border-gray-200 bg-white p-4 text-center">
                        <p className="mb-3 text-sm text-gray-500">Percakapan ini sudah ditutup.</p>
                        <button onClick={startNewChat} className="rounded-full bg-[#1A1A1A] px-5 py-2.5 text-sm font-medium text-white">Mulai percakapan baru</button>
                    </div>
                ) : (
                    <>
                        <div className="hide-scroll flex gap-2 overflow-x-auto px-4 py-2">
                            {suggestions.map((s) => (
                                <button key={s} onClick={() => send(s)} disabled={sending || !sessionUuid} className="rounded-full border border-gray-300 bg-white px-3.5 py-1.5 text-xs whitespace-nowrap text-gray-700 transition hover:border-gray-900 disabled:opacity-50">
                                    {s}
                                </button>
                            ))}
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                send();
                            }}
                            className="flex items-center gap-2 border-t border-gray-200 bg-white p-3"
                        >
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder={sessionUuid ? 'Tulis pertanyaan...' : 'Menyambungkan...'}
                                disabled={!sessionUuid}
                                maxLength={1000}
                                className="flex-1 rounded-full bg-gray-100 px-4 py-3 text-sm focus:ring-2 focus:ring-gray-900/10 focus:outline-none"
                            />
                            <button type="submit" disabled={sending || !input.trim() || !sessionUuid} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1A1A1A] text-white transition hover:bg-black disabled:opacity-40" aria-label="Kirim">
                                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M3.105 2.288a.75.75 0 0 0-.826.95l1.414 4.926A1.5 1.5 0 0 0 5.135 9.25h6.115a.75.75 0 0 1 0 1.5H5.135a1.5 1.5 0 0 0-1.442 1.086l-1.414 4.926a.75.75 0 0 0 .826.95 28.897 28.897 0 0 0 15.293-7.155.75.75 0 0 0 0-1.114A28.897 28.897 0 0 0 3.105 2.288Z" /></svg>
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}

function Avatar({ admin = false }) {
    return <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${admin ? 'bg-amber-500' : 'bg-red-600'}`}>{admin ? 'A' : 'E'}</div>;
}

function Bubble({ msg, onFeedback }) {
    const isUser = msg.role === 'user';
    const isAdmin = msg.role === 'admin';
    const products = msg.metadata?.products || [];

    if (isUser) {
        return (
            <div className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-[#1A1A1A] px-4 py-2.5 text-sm whitespace-pre-wrap text-white shadow-sm [overflow-wrap:anywhere]">
                {msg.content}
            </div>
        );
    }

    return (
        <div className="flex max-w-[90%] items-end gap-2 self-start">
            <Avatar admin={isAdmin} />
            <div className="min-w-0">
                <div className={`rounded-2xl rounded-bl-md px-4 py-3 text-sm text-gray-800 shadow-sm ring-1 [overflow-wrap:anywhere] ${isAdmin ? 'bg-amber-50 ring-amber-200' : 'bg-white ring-gray-200'}`}>
                    {isAdmin && <p className="mb-1 text-[11px] font-semibold text-amber-700">Admin toko</p>}
                    <div className="leading-relaxed whitespace-pre-wrap">{renderMarkdown(msg.content)}</div>

                    {products.length > 0 && (
                        <div className="mt-3 space-y-2">
                            {products.slice(0, 3).map((p) => (
                                <Link key={p.id} to={`/produk/${p.slug}`} className="flex items-center gap-3 rounded-xl bg-gray-50 p-2 ring-1 ring-gray-100 transition hover:bg-gray-100">
                                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#e8e6df]">
                                        {(p.images || [])[0]?.url && <img src={p.images[0].url} alt="" className="h-full w-full object-cover" />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold">{p.name}</p>
                                        <p className="text-xs text-gray-500">{formatRupiah(p.price)}</p>
                                    </div>
                                    <span className="text-xs text-gray-400">→</span>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                {!msg.local && msg.role === 'assistant' && (
                    <div className="mt-1.5 flex items-center gap-1 pl-1 text-[11px] text-gray-400">
                        {msg.feedbackGiven ? (
                            <span>Terima kasih atas penilaiannya {msg.feedbackGiven === 'up' ? '👍' : '👎'}</span>
                        ) : (
                            <>
                                Membantu?
                                <button onClick={() => onFeedback(msg.id, 'up')} className="rounded-md px-1.5 py-0.5 hover:bg-gray-200" aria-label="Membantu">👍</button>
                                <button onClick={() => onFeedback(msg.id, 'down')} className="rounded-md px-1.5 py-0.5 hover:bg-gray-200" aria-label="Tidak membantu">👎</button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
