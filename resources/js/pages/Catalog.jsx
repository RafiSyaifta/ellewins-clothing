import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Footer from '../components/Footer';
import { getCategories, getProducts } from '../lib/api';

export default function Catalog() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

    const activeCategory = searchParams.get('kategori') || 'all';
    const search = searchParams.get('search') || '';

    useEffect(() => {
        getCategories().then((res) => setCategories(res.data || [])).catch(() => setCategories([]));
    }, []);

    const loadProducts = useCallback(() => {
        setLoading(true);
        const params = { per_page: 24, sort: 'featured' };
        if (activeCategory !== 'all') params.category = activeCategory;
        if (search) params.search = search;
        getProducts(params)
            .then((res) => setProducts(res.data || []))
            .catch(() => setProducts([]))
            .finally(() => setLoading(false));
    }, [activeCategory, search]);

    useEffect(() => { loadProducts(); }, [loadProducts]);

    function selectCategory(slug) {
        const next = new URLSearchParams(searchParams);
        if (slug === 'all') next.delete('kategori');
        else next.set('kategori', slug);
        setSearchParams(next);
    }

    function submitSearch(e) {
        e.preventDefault();
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set('search', searchInput.trim());
        else next.delete('search');
        setSearchParams(next);
    }

    const filters = [{ name: 'Semua', slug: 'all' }, ...categories.map((c) => ({ name: c.name, slug: c.slug }))];

    return (
        <div>
            <Navbar />

            <main className="px-4 md:px-8 mt-6 max-w-7xl mx-auto">
                {/* Hero */}
                <div className="bg-[#1A1A1A] text-white rounded-[2rem] p-8 md:p-12 flex flex-col md:flex-row justify-between items-start md:items-end relative overflow-hidden gap-6">
                    <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-red-600/25 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
                    <div className="z-10 md:w-2/3">
                        <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-gray-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Stok diperbarui real-time</span>
                        <h2 className="text-3xl md:text-5xl font-bold mb-4 leading-tight tracking-tight">Katalog Ellewins,<br />lengkap dalam satu halaman.</h2>
                        <p className="text-gray-300 text-sm leading-relaxed">
                            Cek harga, stok per ukuran, dan bahan tanpa menunggu balasan chat.<br />
                            Bingung pilih ukuran atau outfit? Tanya Elle, asisten fashion virtual kami.
                        </p>
                    </div>
                    <Link to="/chat" className="bg-white text-black px-6 py-3 rounded-full font-semibold text-sm flex items-center gap-2 hover:bg-gray-100 transition z-10 shadow-lg whitespace-nowrap">
                        <span className="bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">E</span> Tanya Ellewins
                    </Link>
                </div>

                {/* Search */}
                <form onSubmit={submitSearch} className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-md">
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari produk, warna, bahan..."
                            className="bg-white rounded-full py-3 pl-11 pr-24 text-sm w-full shadow-sm ring-1 ring-black/5 focus:outline-none focus:ring-2 focus:ring-gray-900/20"
                        />
                        <svg className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clipRule="evenodd" /></svg>
                        <button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#1A1A1A] px-4 py-2 text-xs font-medium text-white hover:bg-black">Cari</button>
                    </div>
                    {!loading && <p className="text-sm text-gray-500">{products.length} produk{search && <> untuk “<span className="font-medium text-gray-900">{search}</span>”</>}</p>}
                </form>

                {/* Filters */}
                <div className="flex gap-3 mt-6 overflow-x-auto hide-scroll pb-1">
                    {filters.map((f) => (
                        <button
                            key={f.slug}
                            onClick={() => selectCategory(f.slug)}
                            className={`px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
                                activeCategory === f.slug
                                    ? 'bg-black text-white'
                                    : 'bg-white border border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {f.name}
                        </button>
                    ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mt-8">
                    {loading && Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
                    {!loading && products.length === 0 && (
                        <div className="col-span-full rounded-2xl bg-white py-16 text-center shadow-sm">
                            <p className="font-semibold text-gray-900">Tidak ada produk yang cocok.</p>
                            <p className="mt-1 text-sm text-gray-500">Coba kata kunci lain, atau tanya Elle untuk rekomendasi.</p>
                            <Link to="/chat" className="mt-4 inline-block rounded-full bg-[#1A1A1A] px-5 py-2.5 text-sm font-medium text-white">Tanya Elle</Link>
                        </div>
                    )}
                    {!loading && products.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
            </main>

            <Footer />

            {/* FAB */}
            <div className="fixed bottom-5 right-5 md:bottom-8 md:right-8 z-40">
                <Link to="/chat" className="bg-[#1A1A1A] text-white px-4 py-3 md:px-5 rounded-full font-semibold shadow-xl flex items-center gap-3 hover:bg-black transition transform hover:scale-105">
                    <span className="relative flex h-6 w-6"><span className="absolute inset-0 animate-ping rounded-full bg-red-600/50" /><span className="relative bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">E</span></span> <span className="text-sm">Tanya Ellewins</span>
                </Link>
            </div>
        </div>
    );
}
