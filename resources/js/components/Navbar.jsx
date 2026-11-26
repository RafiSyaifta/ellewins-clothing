import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const LINKS = [
    { to: '/', label: 'Katalog', end: true },
    { to: '/size-chart', label: 'Size Chart' },
    { to: '/info-toko', label: 'Info Toko' },
];

export default function Navbar({ variant = 'full' }) {
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const location = useLocation();

    useEffect(() => setOpen(false), [location.pathname]);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const linkCls = ({ isActive }) =>
        `relative py-1 text-sm font-medium transition ${isActive ? 'text-gray-900 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-red-600' : 'text-gray-500 hover:text-gray-900'}`;

    return (
        <nav className={`sticky top-0 z-50 border-b transition ${scrolled ? 'border-gray-200/80 bg-[#F8F7F3]/85 backdrop-blur-md' : 'border-transparent bg-[#F8F7F3]'}`}>
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
                <div className="flex items-center gap-10">
                    <Link to="/" className="leading-none">
                        <span className="block text-xl font-bold tracking-[0.25em] uppercase">Ellewins</span>
                        <span className="text-[10px] tracking-[0.4em] text-gray-500 uppercase">Clothing</span>
                    </Link>
                    <div className="hidden gap-7 md:flex">
                        {LINKS.map((l) => (
                            <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>{l.label}</NavLink>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {variant === 'full' && (
                        <Link to="/chat" className="hidden items-center gap-2 rounded-full bg-[#1A1A1A] px-4 py-2 text-sm font-medium text-white transition hover:bg-black md:flex">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px]">E</span>
                            Tanya Ellewins
                        </Link>
                    )}
                    <button onClick={() => setOpen((v) => !v)} className="rounded-lg p-2 text-gray-700 hover:bg-gray-200/60 md:hidden" aria-label="Menu" aria-expanded={open}>
                        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                            {open ? <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" /> : <path strokeLinecap="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />}
                        </svg>
                    </button>
                </div>
            </div>

            {open && (
                <div className="border-t border-gray-200 bg-[#F8F7F3] px-4 pt-2 pb-4 md:hidden">
                    {LINKS.map((l) => (
                        <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `block rounded-xl px-3 py-3 text-sm font-medium ${isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>
                            {l.label}
                        </NavLink>
                    ))}
                    <Link to="/chat" className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#1A1A1A] px-4 py-3 text-sm font-medium text-white">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px]">E</span>
                        Tanya Ellewins
                    </Link>
                </div>
            )}
        </nav>
    );
}
