import { useEffect, useState } from 'react';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { Badge, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const EMPTY_ROW = { size: '', chest_width: '', length: '', recommendation: '' };
const emptyForm = () => ({ name: '', category_id: '', unit: 'cm', rows: [{ ...EMPTY_ROW }] });

export default function SizeCharts() {
    const { toast, confirm } = useFeedback();
    const [charts, setCharts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState(emptyForm());
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    async function load() {
        setLoading(true);
        try {
            const [c, cats] = await Promise.all([adminGet('/size-charts'), adminGet('/categories')]);
            setCharts(c.data || []);
            setCategories(cats.data || []);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const categoryName = (id) => categories.find((c) => c.id === id)?.name;

    function setRow(i, key, value) {
        const rows = [...form.rows];
        rows[i] = { ...rows[i], [key]: value };
        setForm({ ...form, rows });
    }

    function openForm(chart = null) {
        setEditing(chart);
        setErrors({});
        setForm(
            chart
                ? {
                      name: chart.name,
                      category_id: chart.category_id || '',
                      unit: chart.unit || 'cm',
                      rows: (chart.rows || []).length
                          ? chart.rows.map((r) => ({ size: r.size, chest_width: r.chest_width ?? '', length: r.length ?? '', recommendation: r.recommendation || '' }))
                          : [{ ...EMPTY_ROW }],
                  }
                : emptyForm(),
        );
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        const rows = form.rows
            .filter((r) => r.size.trim() !== '')
            .map((r, i) => ({
                size: r.size.trim(),
                chest_width: r.chest_width === '' ? null : Number(r.chest_width),
                length: r.length === '' ? null : Number(r.length),
                recommendation: r.recommendation || null,
                sort_order: i,
            }));
        const payload = { name: form.name, category_id: form.category_id ? Number(form.category_id) : null, unit: form.unit, rows };
        try {
            if (editing) await adminPut(`/size-charts/${editing.id}`, payload);
            else await adminPost('/size-charts', payload);
            toast(editing ? 'Size chart diperbarui.' : 'Size chart ditambahkan.');
            setOpen(false);
            await load();
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function remove(chart) {
        if (!(await confirm({ title: 'Hapus size chart?', message: `"${chart.name}" akan dihapus beserta semua baris ukurannya.` }))) return;
        try {
            await adminDelete(`/size-charts/${chart.id}`);
            toast('Size chart dihapus.');
            await load();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    return (
        <div>
            <PageHeader
                title="Size Chart"
                description="Tabel ukuran tampil di halaman produk dan dipakai Elle untuk merekomendasikan ukuran."
                actions={<Button onClick={() => openForm()}>+ Tambah Size Chart</Button>}
            />

            {loading && <div className="flex justify-center py-16 text-gray-400"><Spinner /></div>}
            {!loading && charts.length === 0 && (
                <Card><EmptyState title="Belum ada size chart" action={<Button onClick={() => openForm()}>+ Tambah Size Chart</Button>} /></Card>
            )}

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {charts.map((chart) => (
                    <Card key={chart.id} className="overflow-hidden">
                        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                            <div>
                                <h3 className="font-bold text-gray-900">{chart.name}</h3>
                                <div className="mt-1 flex gap-1.5">
                                    {chart.category_id && <Badge tone="dark">{categoryName(chart.category_id) || 'Kategori'}</Badge>}
                                    <Badge>Satuan: {chart.unit || 'cm'}</Badge>
                                </div>
                            </div>
                            <div className="flex shrink-0">
                                <Button variant="ghost" size="sm" onClick={() => openForm(chart)}>Edit</Button>
                                <Button variant="danger-ghost" size="sm" onClick={() => remove(chart)}>Hapus</Button>
                            </div>
                        </div>
                        <div className="overflow-x-auto px-5 pb-5">
                            <table className="w-full overflow-hidden rounded-xl text-center text-sm">
                                <thead className="bg-[#F1EFEA] text-xs text-gray-600 uppercase">
                                    <tr><th className="px-3 py-2">Ukuran</th><th className="px-3 py-2">Lebar dada</th><th className="px-3 py-2">Panjang</th><th className="px-3 py-2">Rekomendasi</th></tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {(chart.rows || []).map((r) => (
                                        <tr key={r.id}>
                                            <td className="px-3 py-2 font-semibold">{r.size}</td>
                                            <td className="px-3 py-2">{r.chest_width ?? '-'}</td>
                                            <td className="px-3 py-2">{r.length ?? '-'}</td>
                                            <td className="px-3 py-2 text-gray-600">{r.recommendation ?? '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                ))}
            </div>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                size="xl"
                title={editing ? 'Edit Size Chart' : 'Tambah Size Chart'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
                        <Button type="submit" form="size-chart-form" loading={saving}>Simpan</Button>
                    </>
                }
            >
                <form id="size-chart-form" onSubmit={submit}>
                    <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                        <Field label="Nama" error={errors.name}><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} placeholder="mis. Kemeja Wanita" /></Field>
                        <Field label="Kategori" error={errors.category_id}>
                            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className={inputCls}>
                                <option value="">— umum —</option>
                                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </Field>
                        <Field label="Satuan" error={errors.unit}><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputCls} /></Field>
                    </div>

                    <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-semibold text-gray-900">Baris ukuran</p>
                        <Button type="button" variant="secondary" size="sm" onClick={() => setForm({ ...form, rows: [...form.rows, { ...EMPTY_ROW }] })}>+ Tambah baris</Button>
                    </div>
                    <div className="space-y-2">
                        <div className="hidden grid-cols-[1fr_1fr_1fr_2fr_40px] gap-2 px-1 text-xs font-medium text-gray-500 md:grid">
                            <span>Ukuran</span><span>Lebar dada</span><span>Panjang</span><span>Rekomendasi (TB/BB)</span><span />
                        </div>
                        {form.rows.map((r, i) => (
                            <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-2 md:grid-cols-[1fr_1fr_1fr_2fr_40px] md:bg-transparent md:p-0">
                                <input placeholder="S/M/L" value={r.size} onChange={(e) => setRow(i, 'size', e.target.value)} className={inputCls} />
                                <input type="number" step="0.1" min="0" placeholder="Lebar dada" value={r.chest_width} onChange={(e) => setRow(i, 'chest_width', e.target.value)} className={inputCls} />
                                <input type="number" step="0.1" min="0" placeholder="Panjang" value={r.length} onChange={(e) => setRow(i, 'length', e.target.value)} className={inputCls} />
                                <input placeholder="mis. TB 155-160, BB 45-50" value={r.recommendation} onChange={(e) => setRow(i, 'recommendation', e.target.value)} className={inputCls} />
                                <button type="button" onClick={() => setForm({ ...form, rows: form.rows.filter((_, idx) => idx !== i) })} className="rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label="Hapus baris">✕</button>
                            </div>
                        ))}
                    </div>
                    {Object.keys(errors).some((k) => k.startsWith('rows')) && <p className="mt-2 text-xs text-red-600">Periksa kembali baris ukuran: setiap baris wajib punya ukuran.</p>}
                </form>
            </Modal>
        </div>
    );
}
