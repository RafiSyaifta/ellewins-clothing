import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../../lib/api';
import { Badge, Card, EmptyState, Spinner } from '../../components/admin/ui';

function greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 19) return 'Selamat sore';
    return 'Selamat malam';
}

export default function Dashboard() {
    const { me } = useOutletContext() || {};
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        api('/admin/dashboard').then(setData).catch((e) => setError(e.message));
    }, []);

    const s = data?.summary || {};
    const kategori = (data?.kategori || []).filter((k) => k.total > 0).slice(0, 8);
    const percakapan = data?.percakapan_terbaru || [];
    const perluDilengkapi = data?.perlu_dilengkapi || [];
    const maxKategori = Math.max(...kategori.map((k) => k.total), 1);

    return (
        <div>
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-gray-500">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{greeting()}, {me?.name?.split(' ')[0] || 'Admin'} 👋</h1>
                </div>
                <div className="flex gap-2">
                    <Link to="/admin/produk" className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50">Kelola Produk</Link>
                    <Link to="/admin/log-percakapan" className="rounded-xl bg-[#141414] px-4 py-2.5 text-sm font-medium text-white hover:bg-black">Lihat Percakapan</Link>
                </div>
            </div>

            {error && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {!data && !error && <div className="flex justify-center py-16 text-gray-400"><Spinner /></div>}

            {data && (
                <>
                    {(s.menunggu_admin ?? 0) > 0 && (
                        <Link to="/admin/log-percakapan" className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 transition hover:bg-amber-100">
                            <span><strong>{s.menunggu_admin} percakapan</strong> menunggu balasan admin.</span>
                            <span className="font-medium">Balas sekarang →</span>
                        </Link>
                    )}

                    <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat label="Percakapan hari ini" value={s.percakapan_hari_ini ?? 0} sub="sesi chat pelanggan" accent="bg-gray-900" />
                        <Stat label="Dijawab oleh AI" value={s.dijawab_oleh_ai ?? 0} sub={`${s.dijawab_oleh_ai_persen ?? 0}% dari total sesi`} accent="bg-emerald-500" />
                        <Stat label="Dialihkan ke admin" value={s.dialihkan_ke_admin ?? 0} sub={`${s.menunggu_admin ?? 0} masih menunggu`} accent="bg-amber-500" />
                        <Stat label="Umpan balik positif" value={`${s.umpan_balik_positif_persen ?? 0}%`} sub={`dari ${s.umpan_balik_total ?? 0} penilaian`} accent="bg-red-600" />
                    </div>

                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                        <Card className="xl:col-span-2">
                            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                                <h3 className="font-semibold text-gray-900">Percakapan terbaru</h3>
                                <Link to="/admin/log-percakapan" className="text-sm text-gray-500 hover:text-gray-900">Semua →</Link>
                            </div>
                            {percakapan.length === 0 ? (
                                <EmptyState title="Belum ada percakapan" />
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-gray-50/70 text-xs tracking-wide text-gray-500 uppercase">
                                            <tr>
                                                <th className="px-5 py-3 font-semibold">Waktu</th>
                                                <th className="px-5 py-3 font-semibold">Pertanyaan</th>
                                                <th className="px-5 py-3 font-semibold">Kategori</th>
                                                <th className="px-5 py-3 font-semibold">Status</th>
                                                <th className="px-5 py-3 text-right font-semibold">Respons</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {percakapan.map((p) => (
                                                <tr key={p.uuid} className="hover:bg-gray-50/60">
                                                    <td className="px-5 py-3 whitespace-nowrap text-gray-500">{p.waktu}</td>
                                                    <td className="max-w-[260px] truncate px-5 py-3 font-medium text-gray-900">{p.pertanyaan}</td>
                                                    <td className="px-5 py-3"><Badge>{p.kategori || '-'}</Badge></td>
                                                    <td className="px-5 py-3"><Badge tone={p.status_label === 'Ke admin' ? 'yellow' : 'green'}>{p.status_label}</Badge></td>
                                                    <td className="px-5 py-3 text-right whitespace-nowrap text-gray-500">{p.respons_ms != null ? `${(p.respons_ms / 1000).toFixed(1)} dtk` : '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Card>

                        <div className="flex flex-col gap-6">
                            <Card className="p-5">
                                <h3 className="mb-4 font-semibold text-gray-900">Sebaran kategori pertanyaan</h3>
                                {kategori.length === 0 ? (
                                    <p className="text-sm text-gray-400">Belum ada data.</p>
                                ) : (
                                    <div className="space-y-3 text-sm">
                                        {kategori.map((k) => (
                                            <div key={k.kode}>
                                                <div className="mb-1 flex justify-between gap-2">
                                                    <span className="truncate text-gray-600"><span className="font-mono text-xs text-gray-400">{k.kode}</span> {k.label}</span>
                                                    <span className="font-semibold">{k.total}</span>
                                                </div>
                                                <div className="h-2 rounded-full bg-gray-100">
                                                    <div className={`h-2 rounded-full ${k.ke_admin ? 'bg-red-500' : 'bg-gray-900'}`} style={{ width: `${Math.round((k.total / maxKategori) * 100)}%` }} />
                                                </div>
                                            </div>
                                        ))}
                                        <p className="pt-1 text-xs text-gray-400"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500" />Kategori yang dialihkan ke admin</p>
                                    </div>
                                )}
                            </Card>

                            <Card className="p-5">
                                <h3 className="mb-3 font-semibold text-gray-900">Perlu dilengkapi</h3>
                                {perluDilengkapi.length === 0 ? (
                                    <p className="text-sm text-emerald-700">✓ Semua data sudah lengkap.</p>
                                ) : (
                                    <ul className="space-y-2 text-sm text-gray-700">
                                        {perluDilengkapi.map((g, i) => (
                                            <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />{g}</li>
                                        ))}
                                    </ul>
                                )}
                            </Card>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

function Stat({ label, value, sub, accent }) {
    return (
        <Card className="relative overflow-hidden p-5">
            <span className={`absolute top-0 left-0 h-1 w-full ${accent}`} />
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
            <p className="mt-1 text-xs text-gray-400">{sub}</p>
        </Card>
    );
}
