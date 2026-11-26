import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { getCategories, getSizeCharts } from '../lib/api';

export default function SizeChart() {
    const [charts, setCharts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [active, setActive] = useState('all');

    useEffect(() => {
        Promise.all([getSizeCharts(), getCategories()])
            .then(([c, cats]) => {
                setCharts(c.data || []);
                setCategories(cats.data || []);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    const catName = (id) => categories.find((c) => c.id === id)?.name;
    const tabs = useMemo(() => {
        const ids = [...new Set(charts.map((c) => c.category_id).filter(Boolean))];
        return [{ id: 'all', name: 'Semua' }, ...ids.map((id) => ({ id, name: catName(id) || 'Lainnya' }))];
    }, [charts, categories]);
    const visible = active === 'all' ? charts : charts.filter((c) => c.category_id === active);

    return (
        <>
            <Navbar variant="simple" />
            <main className="mx-auto max-w-5xl px-4 py-10 md:px-8">
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Size Chart</h1>
                <p className="mt-2 max-w-2xl text-gray-500">Ukur pakaian favorit Anda lalu bandingkan dengan tabel di bawah. Bila berada di antara dua ukuran, pilih ukuran yang lebih besar.</p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                        ['Lebar dada', 'Ukur dari ketiak kiri ke ketiak kanan saat pakaian diletakkan rata.'],
                        ['Panjang', 'Ukur dari bahu tertinggi hingga ujung bawah pakaian.'],
                        ['Rekomendasi', 'Perkiraan tinggi & berat badan yang cocok untuk tiap ukuran.'],
                    ].map(([title, desc]) => (
                        <div key={title} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/[0.03]">
                            <p className="text-sm font-semibold">{title}</p>
                            <p className="mt-1 text-xs leading-relaxed text-gray-500">{desc}</p>
                        </div>
                    ))}
                </div>

                {tabs.length > 2 && (
                    <div className="hide-scroll mt-8 flex gap-2 overflow-x-auto">
                        {tabs.map((t) => (
                            <button key={t.id} onClick={() => setActive(t.id)} className={`rounded-full px-5 py-2 text-sm font-medium whitespace-nowrap transition ${active === t.id ? 'bg-black text-white' : 'border border-gray-200 bg-white hover:bg-gray-50'}`}>
                                {t.name}
                            </button>
                        ))}
                    </div>
                )}

                <div className="mt-6 space-y-5">
                    {loading && Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-gray-200/70" />)}
                    {!loading && charts.length === 0 && <p className="text-gray-400">Belum ada size chart.</p>}
                    {visible.map((chart) => (
                        <section key={chart.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/[0.03]">
                            <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
                                <h2 className="text-lg font-bold">{chart.name}</h2>
                                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">{catName(chart.category_id) || 'Umum'} · {chart.unit || 'cm'}</span>
                            </div>
                            <div className="overflow-x-auto px-5 pb-5">
                                <table className="w-full text-center text-sm">
                                    <thead className="bg-[#F1EFEA] text-xs text-gray-600 uppercase">
                                        <tr><th className="px-3 py-2.5">Ukuran</th><th className="px-3 py-2.5">Lebar dada</th><th className="px-3 py-2.5">Panjang</th><th className="px-3 py-2.5">Rekomendasi</th></tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {(chart.rows || []).map((r) => (
                                            <tr key={r.id} className="hover:bg-gray-50">
                                                <td className="px-3 py-2.5 font-semibold">{r.size}</td>
                                                <td className="px-3 py-2.5">{r.chest_width ?? '-'}</td>
                                                <td className="px-3 py-2.5">{r.length ?? '-'}</td>
                                                <td className="px-3 py-2.5 text-gray-600">{r.recommendation ?? '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    ))}
                </div>

                <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-[#1A1A1A] p-6 text-white sm:flex-row sm:items-center md:p-8">
                    <div>
                        <p className="text-lg font-bold">Masih bingung pilih ukuran?</p>
                        <p className="mt-1 text-sm text-gray-400">Sebutkan tinggi & berat badan Anda, Elle bantu carikan ukuran yang pas.</p>
                    </div>
                    <Link to="/chat" className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold whitespace-nowrap text-black">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white">E</span> Tanya Elle
                    </Link>
                </div>
            </main>
            <Footer />
        </>
    );
}
