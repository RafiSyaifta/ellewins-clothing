import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api, setAdminToken } from '../../lib/api';
import { Spinner } from '../../components/admin/ui';

const ICONS = {
    home: 'M2.25 12l8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75',
    tag: 'M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3ZM6 6h.008v.008H6V6Z',
    shirt: 'M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z',
    cube: 'M21 7.5l-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9',
    ruler: 'M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5',
    swatch: 'M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z',
    book: 'M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25',
    sparkles: 'M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z',
    store: 'M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z',
    chat: 'M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z',
    thumb: 'M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z',
    users: 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z',
};

const NAV = [
    { section: null, items: [{ to: '/admin', label: 'Dasbor', icon: 'home', end: true }] },
    {
        section: 'Katalog',
        items: [
            { to: '/admin/produk', label: 'Produk', icon: 'shirt' },
            { to: '/admin/kategori', label: 'Kategori', icon: 'tag' },
            { to: '/admin/stok', label: 'Stok & Varian', icon: 'cube' },
            { to: '/admin/size-chart', label: 'Size Chart', icon: 'ruler' },
            { to: '/admin/bahan', label: 'Bahan', icon: 'swatch' },
        ],
    },
    {
        section: 'Knowledge Base',
        items: [
            { to: '/admin/knowledge-base?type=faq', label: 'FAQ & Kebijakan', icon: 'book' },
            { to: '/admin/knowledge-base?type=style_guide', label: 'Panduan Gaya', icon: 'sparkles' },
            { to: '/admin/info-toko', label: 'Info Toko', icon: 'store' },
        ],
    },
    {
        section: 'Asisten AI',
        items: [
            { to: '/admin/log-percakapan', label: 'Log Percakapan', icon: 'chat' },
            { to: '/admin/umpan-balik', label: 'Umpan Balik', icon: 'thumb' },
        ],
    },
    { section: 'Pengaturan', items: [{ to: '/admin/akun-admin', label: 'Akun Admin', icon: 'users' }] },
];

function Icon({ name, className = 'h-5 w-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d={ICONS[name]} />
        </svg>
    );
}

function isItemActive(item, location) {
    const [path, query] = item.to.split('?');
    if (item.end) return location.pathname === path;
    if (!location.pathname.startsWith(path)) return false;
    if (!query) return true;
    const want = new URLSearchParams(query);
    const have = new URLSearchParams(location.search);
    return [...want.entries()].every(([k, v]) => (have.get(k) || 'faq') === v || have.get(k) === v);
}

export default function AdminLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const [me, setMe] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    useEffect(() => {
        api('/admin/me')
            .then(setMe)
            .catch(() => {
                setAdminToken(null);
                navigate('/admin/login', { replace: true });
            });
    }, [navigate]);

    useEffect(() => setDrawerOpen(false), [location.pathname, location.search]);

    async function logout() {
        try {
            await api('/admin/logout', { method: 'POST' });
        } catch {
            /* abaikan */
        }
        setAdminToken(null);
        navigate('/admin/login');
    }

    const current = NAV.flatMap((g) => g.items).find((i) => isItemActive(i, location));

    const sidebar = (
        <aside className="flex h-full w-72 flex-col bg-[#111111] text-gray-400">
            <div className="flex items-center gap-3 px-6 py-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-lg font-bold text-white">E</span>
                <div>
                    <p className="text-sm font-bold tracking-[0.25em] text-white">ELLEWINS</p>
                    <p className="text-[10px] tracking-widest text-gray-500 uppercase">Admin Panel</p>
                </div>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 pb-4">
                {NAV.map((group, gi) => (
                    <div key={gi} className={group.section ? 'mt-6' : ''}>
                        {group.section && <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-gray-600 uppercase">{group.section}</p>}
                        <div className="space-y-0.5">
                            {group.items.map((item) => {
                                const active = isItemActive(item, location);
                                return (
                                    <Link
                                        key={item.to}
                                        to={item.to}
                                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                                            active ? 'bg-white/10 font-medium text-white' : 'hover:bg-white/5 hover:text-gray-200'
                                        }`}
                                    >
                                        <Icon name={item.icon} className={`h-5 w-5 ${active ? 'text-red-500' : ''}`} />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>
            <div className="border-t border-white/5 p-4">
                <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-700 text-sm font-semibold text-white">
                        {(me?.name || '?').charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{me?.name || 'Memuat...'}</p>
                        <p className="truncate text-xs text-gray-500">{me?.email}</p>
                    </div>
                    <button onClick={logout} title="Logout" className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white">
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" /></svg>
                    </button>
                </div>
            </div>
        </aside>
    );

    return (
        <div className="flex h-screen overflow-hidden bg-[#F6F5F1]">
            <div className="hidden shrink-0 lg:block">{sidebar}</div>

            {drawerOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
                    <div className="relative h-full w-72 shadow-2xl">{sidebar}</div>
                </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex items-center justify-between gap-3 border-b border-gray-200/70 bg-[#F6F5F1]/80 px-4 py-3 backdrop-blur md:px-8">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setDrawerOpen(true)} className="rounded-lg p-2 text-gray-600 hover:bg-gray-200/60 lg:hidden" aria-label="Buka menu">
                            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path strokeLinecap="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
                        </button>
                        <p className="text-sm text-gray-500">
                            Admin <span className="mx-1 text-gray-300">/</span>
                            <span className="font-medium text-gray-900">{current?.label || 'Dasbor'}</span>
                        </p>
                    </div>
                    <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
                        Lihat Toko
                        <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 1 0 0 2h2.586l-6.293 6.293a1 1 0 1 0 1.414 1.414L15 6.414V9a1 1 0 1 0 2 0V4a1 1 0 0 0-1-1h-5Z" /><path d="M5 5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3a1 1 0 1 0-2 0v3H5V7h3a1 1 0 0 0 0-2H5Z" /></svg>
                    </a>
                </header>
                <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">
                    {me ? <Outlet context={{ me }} /> : <div className="flex justify-center py-20 text-gray-400"><Spinner /></div>}
                </main>
            </div>
        </div>
    );
}
