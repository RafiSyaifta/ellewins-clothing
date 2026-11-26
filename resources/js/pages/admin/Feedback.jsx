import { useEffect, useState } from 'react';
import { adminGet } from '../../lib/adminApi';
import { Button, Card, EmptyState, PageHeader, Spinner, useFeedback } from '../../components/admin/ui';

const FILTERS = [
    { value: '', label: 'Semua' },
    { value: 'up', label: '👍 Positif' },
    { value: 'down', label: '👎 Negatif' },
];

export default function Feedback() {
    const { toast } = useFeedback();
    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [counts, setCounts] = useState({ total: 0, up: 0, down: 0 });
    const [rating, setRating] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([adminGet('/chat/feedback'), adminGet('/chat/feedback?rating=up'), adminGet('/chat/feedback?rating=down')])
            .then(([all, up, down]) => setCounts({ total: all.meta?.total ?? 0, up: up.meta?.total ?? 0, down: down.meta?.total ?? 0 }))
            .catch((e) => toast(e.message, 'error'));
    }, [toast]);

    useEffect(() => {
        setLoading(true);
        adminGet(`/chat/feedback?page=${page}${rating ? `&rating=${rating}` : ''}`)
            .then((res) => {
                setItems(res.data || []);
                setMeta(res.meta || null);
            })
            .catch((e) => toast(e.message, 'error'))
            .finally(() => setLoading(false));
    }, [rating, page, toast]);

    const pct = (n) => (counts.total ? Math.round((n / counts.total) * 100) : 0);

    return (
        <div>
            <PageHeader title="Umpan Balik" description="Penilaian pelanggan terhadap jawaban asisten Elle." />

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card className="p-5">
                    <p className="text-sm text-gray-500">Total penilaian</p>
                    <p className="mt-1 text-3xl font-bold text-gray-900">{counts.total}</p>
                </Card>
                <Card className="p-5">
                    <p className="text-sm text-gray-500">👍 Positif</p>
                    <p className="mt-1 text-3xl font-bold text-emerald-700">{pct(counts.up)}%</p>
                    <p className="text-xs text-gray-400">{counts.up} penilaian</p>
                </Card>
                <Card className="p-5">
                    <p className="text-sm text-gray-500">👎 Negatif</p>
                    <p className="mt-1 text-3xl font-bold text-red-600">{pct(counts.down)}%</p>
                    <p className="text-xs text-gray-400">{counts.down} penilaian</p>
                </Card>
            </div>

            {counts.total > 0 && (
                <div className="mb-6 flex h-2.5 overflow-hidden rounded-full bg-gray-200">
                    <div className="bg-emerald-500" style={{ width: `${pct(counts.up)}%` }} />
                    <div className="bg-red-500" style={{ width: `${pct(counts.down)}%` }} />
                </div>
            )}

            <Card>
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-4">
                    <h3 className="font-semibold text-gray-900">Riwayat</h3>
                    <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
                        {FILTERS.map((f) => (
                            <button
                                key={f.value}
                                onClick={() => {
                                    setRating(f.value);
                                    setPage(1);
                                }}
                                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${rating === f.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                {loading && <div className="flex justify-center py-10 text-gray-400"><Spinner /></div>}
                {!loading && items.length === 0 && <EmptyState title="Belum ada umpan balik" />}
                {!loading && (
                    <ul className="divide-y divide-gray-50">
                        {items.map((i) => (
                            <li key={i.id} className="flex items-start gap-3 px-4 py-3">
                                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${i.rating === 'up' ? 'bg-emerald-50' : 'bg-red-50'}`}>{i.rating === 'up' ? '👍' : '👎'}</span>
                                <div className="min-w-0 flex-1">
                                    <p className={`text-sm ${i.comment ? 'text-gray-800' : 'text-gray-400 italic'}`}>{i.comment || 'Tanpa komentar'}</p>
                                    <p className="mt-0.5 text-xs text-gray-400">{i.created_at ? new Date(i.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {meta && meta.last_page > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
                        <span>Halaman {meta.current_page} dari {meta.last_page}</span>
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Sebelumnya</Button>
                            <Button variant="secondary" size="sm" disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>Berikutnya →</Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}
