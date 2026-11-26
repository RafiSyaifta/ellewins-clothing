import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { api, getStoreInfo } from '../lib/api';
import { renderMarkdown } from '../lib/markdown';

export default function InfoToko() {
    const [info, setInfo] = useState(null);
    const [articles, setArticles] = useState([]);
    const [faqs, setFaqs] = useState([]);
    const [open, setOpen] = useState(null);

    useEffect(() => {
        getStoreInfo().then((r) => setInfo(r.data || {})).catch(() => setInfo({}));
        api('/knowledge-base?type=store_info').then((r) => setArticles(r.data || [])).catch(() => {});
        Promise.all([api('/knowledge-base?type=faq'), api('/knowledge-base?type=policy')])
            .then(([f, p]) => setFaqs([...(p.data || []), ...(f.data || [])]))
            .catch(() => {});
    }, []);

    const waNumber = (info?.whatsapp_number || '').replace(/\D/g, '');
    const waHref = info?.whatsapp_url || (waNumber ? `https://wa.me/${waNumber.startsWith('0') ? `62${waNumber.slice(1)}` : waNumber}` : null);

    const contacts = [
        info?.address && { icon: '📍', label: 'Alamat', value: `${info.address}${info.city ? `, ${info.city}` : ''}` },
        info?.hours && { icon: '🕘', label: 'Jam buka', value: info.hours },
        info?.whatsapp_number && { icon: '💬', label: 'WhatsApp', value: info.whatsapp_number, href: waHref },
        info?.email && { icon: '✉️', label: 'Email', value: info.email, href: `mailto:${info.email}` },
        info?.instagram && { icon: '📷', label: 'Instagram', value: info.instagram, href: `https://instagram.com/${info.instagram.replace(/^@/, '')}` },
    ].filter(Boolean);

    return (
        <>
            <Navbar variant="simple" />
            <main className="mx-auto max-w-5xl px-4 py-10 md:px-8">
                <div className="relative overflow-hidden rounded-[2rem] bg-[#1A1A1A] p-8 text-white md:p-12">
                    <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-red-600/25 blur-3xl" />
                    <p className="text-xs tracking-[0.3em] text-gray-400 uppercase">Info Toko</p>
                    <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{info?.name || 'Ellewins Clothing'}</h1>
                    {info?.tagline && <p className="mt-2 max-w-xl text-gray-300">{info.tagline}</p>}
                    {waHref && (
                        <a href={waHref} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1fb857]">
                            💬 Chat admin via WhatsApp
                        </a>
                    )}
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {info === null && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-200/70" />)}
                    {contacts.map((c) => {
                        const body = (
                            <>
                                <span className="text-2xl">{c.icon}</span>
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500">{c.label}</p>
                                    <p className="mt-0.5 font-medium break-words text-gray-900">{c.value}</p>
                                </div>
                            </>
                        );
                        return c.href ? (
                            <a key={c.label} href={c.href} target="_blank" rel="noreferrer" className="flex gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/[0.03] transition hover:shadow-md">{body}</a>
                        ) : (
                            <div key={c.label} className="flex gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/[0.03]">{body}</div>
                        );
                    })}
                </div>

                {articles.length > 0 && (
                    <section className="mt-12">
                        <h2 className="mb-4 text-xl font-bold md:text-2xl">Tentang pemesanan</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {articles.map((a) => (
                                <div key={a.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/[0.03]">
                                    <h3 className="mb-2 font-semibold">{a.title}</h3>
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-600">{renderMarkdown(a.content)}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {faqs.length > 0 && (
                    <section className="mt-12">
                        <h2 className="mb-4 text-xl font-bold md:text-2xl">Kebijakan & pertanyaan umum</h2>
                        <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/[0.03]">
                            {faqs.map((a) => {
                                const isOpen = open === a.id;
                                return (
                                    <div key={a.id}>
                                        <button onClick={() => setOpen(isOpen ? null : a.id)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium hover:bg-gray-50" aria-expanded={isOpen}>
                                            {a.title}
                                            <span className={`text-xl leading-none text-gray-400 transition ${isOpen ? 'rotate-45' : ''}`}>+</span>
                                        </button>
                                        {isOpen && <p className="px-5 pb-5 text-sm leading-relaxed whitespace-pre-wrap text-gray-600">{renderMarkdown(a.content)}</p>}
                                    </div>
                                );
                            })}
                        </div>
                        <p className="mt-4 text-sm text-gray-500">Tidak menemukan jawabannya? <Link to="/chat" className="font-medium text-gray-900 underline underline-offset-2">Tanya Elle</Link>.</p>
                    </section>
                )}
            </main>
            <Footer />
        </>
    );
}
