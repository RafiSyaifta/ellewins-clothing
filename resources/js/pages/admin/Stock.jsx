import { useEffect, useMemo, useState } from 'react';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { Badge, Button, Card, DataTable, EmptyState, Field, Modal, PageHeader, SearchInput, Spinner, TableSkeleton, Toggle, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const EMPTY = { color_name: '', color_hex: '#1a1a1a', size: '', stock: 0, sku: '', is_active: true };

export default function Stock() {
    const { toast, confirm } = useFeedback();
    const [products, setProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState(null);
    const [variants, setVariants] = useState([]);
    const [loadingVariants, setLoadingVariants] = useState(false);
    const [savingId, setSavingId] = useState(null);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    async function loadProducts() {
        try {
            const res = await adminGet('/products?per_page=50');
            setProducts(res.data || []);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoadingProducts(false);
        }
    }

    useEffect(() => {
        loadProducts();
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products;
    }, [products, search]);

    async function loadVariants(product) {
        setLoadingVariants(true);
        try {
            const res = await adminGet(`/products/${product.id}/variants`);
            setVariants(res.data || []);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoadingVariants(false);
        }
    }

    function selectProduct(p) {
        setSelected(p);
        loadVariants(p);
    }

    function openForm(v = null) {
        setEditing(v);
        setForm(v ? { color_name: v.color_name || '', color_hex: v.color_hex || '#1a1a1a', size: v.size || '', stock: v.stock, sku: v.sku || '', is_active: v.is_active ?? true } : EMPTY);
        setErrors({});
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        const payload = { ...form, stock: Number(form.stock) || 0 };
        try {
            if (editing) await adminPut(`/products/${selected.id}/variants/${editing.id}`, payload);
            else await adminPost(`/products/${selected.id}/variants`, payload);
            toast(editing ? 'Varian diperbarui.' : 'Varian ditambahkan.');
            setOpen(false);
            await Promise.all([loadVariants(selected), loadProducts()]);
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function changeStock(v, value) {
        const stock = Math.max(0, Number(value) || 0);
        if (stock === v.stock) return;
        setSavingId(v.id);
        setVariants((list) => list.map((x) => (x.id === v.id ? { ...x, stock } : x)));
        try {
            await adminPut(`/products/${selected.id}/variants/${v.id}`, { ...v, stock });
            loadProducts();
        } catch (err) {
            toast(err.message, 'error');
            loadVariants(selected);
        } finally {
            setSavingId(null);
        }
    }

    async function remove(v) {
        if (!(await confirm({ title: 'Hapus varian?', message: `Varian ${[v.color_name, v.size].filter(Boolean).join(' / ') || ''} akan dihapus.` }))) return;
        try {
            await adminDelete(`/products/${selected.id}/variants/${v.id}`);
            toast('Varian dihapus.');
            await Promise.all([loadVariants(selected), loadProducts()]);
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    const totalStock = variants.filter((v) => v.is_active !== false).reduce((s, v) => s + (v.stock || 0), 0);

    return (
        <div>
            <PageHeader title="Stok & Varian" description="Atur warna, ukuran, dan jumlah stok setiap produk. Stok langsung tampil di katalog." />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
                <Card className="flex max-h-[75vh] flex-col">
                    <div className="border-b border-gray-100 p-3">
                        <SearchInput value={search} onChange={setSearch} placeholder="Cari produk..." />
                    </div>
                    <div className="flex-1 overflow-y-auto p-2">
                        {loadingProducts && <div className="flex justify-center py-8 text-gray-400"><Spinner /></div>}
                        {!loadingProducts && filtered.length === 0 && <p className="p-4 text-sm text-gray-400">Produk tidak ditemukan.</p>}
                        {filtered.map((p) => {
                            const active = selected?.id === p.id;
                            const stock = p.total_stock ?? 0;
                            return (
                                <button
                                    key={p.id}
                                    onClick={() => selectProduct(p)}
                                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition ${active ? 'bg-gray-900 text-white' : 'hover:bg-gray-50'}`}
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate font-medium">{p.name}</span>
                                        <span className={`text-xs ${active ? 'text-gray-400' : 'text-gray-500'}`}>{p.category?.name}</span>
                                    </span>
                                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${stock <= 0 ? 'bg-red-100 text-red-700' : stock <= 2 ? 'bg-amber-100 text-amber-700' : active ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-700'}`}>
                                        {stock}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </Card>

                <Card>
                    {!selected ? (
                        <EmptyState title="Pilih produk" description="Pilih produk di daftar untuk melihat dan mengatur variannya." />
                    ) : (
                        <>
                            <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900">{selected.name}</h2>
                                    <p className="text-sm text-gray-500">{variants.length} varian · total stok aktif <span className="font-semibold text-gray-900">{totalStock}</span></p>
                                </div>
                                <Button onClick={() => openForm()}>+ Tambah Varian</Button>
                            </div>
                            <DataTable head={['Warna', 'Ukuran', 'SKU', 'Stok', 'Status', 'Aksi']}>
                                {loadingVariants && <TableSkeleton cols={6} rows={3} />}
                                {!loadingVariants && variants.length === 0 && (
                                    <tr><td colSpan={6}><EmptyState title="Belum ada varian" description="Tambahkan kombinasi warna & ukuran beserta stoknya." /></td></tr>
                                )}
                                {!loadingVariants &&
                                    variants.map((v) => (
                                        <tr key={v.id} className="hover:bg-gray-50/60">
                                            <td className="px-4 py-3">
                                                <span className="inline-flex items-center gap-2">
                                                    {v.color_hex && <span className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: v.color_hex }} />}
                                                    {v.color_name || '-'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 font-medium">{v.size || '-'}</td>
                                            <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-gray-500">{v.sku || '-'}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1">
                                                    <button type="button" onClick={() => changeStock(v, v.stock - 1)} className="h-8 w-8 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50" aria-label="Kurangi">−</button>
                                                    <input
                                                        key={`${v.id}-${v.stock}`}
                                                        type="number"
                                                        min="0"
                                                        defaultValue={v.stock}
                                                        onBlur={(e) => changeStock(v, e.target.value)}
                                                        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                                        className="h-8 w-16 rounded-lg border border-gray-200 text-center text-sm focus:border-gray-900 focus:outline-none"
                                                    />
                                                    <button type="button" onClick={() => changeStock(v, v.stock + 1)} className="h-8 w-8 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50" aria-label="Tambah">+</button>
                                                    {savingId === v.id && <Spinner className="ml-1 h-4 w-4 text-gray-400" />}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {v.is_active === false ? <Badge>Nonaktif</Badge> : v.stock <= 0 ? <Badge tone="red">Habis</Badge> : v.stock <= 2 ? <Badge tone="yellow">Menipis</Badge> : <Badge tone="green">Tersedia</Badge>}
                                            </td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                <Button variant="ghost" size="sm" onClick={() => openForm(v)}>Edit</Button>
                                                <Button variant="danger-ghost" size="sm" onClick={() => remove(v)}>Hapus</Button>
                                            </td>
                                        </tr>
                                    ))}
                            </DataTable>
                        </>
                    )}
                </Card>
            </div>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title={editing ? 'Edit Varian' : 'Tambah Varian'}
                description={selected?.name}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
                        <Button type="submit" form="variant-form" loading={saving}>Simpan</Button>
                    </>
                }
            >
                <form id="variant-form" onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Nama warna" error={errors.color_name}><input value={form.color_name} onChange={(e) => setForm({ ...form, color_name: e.target.value })} placeholder="mis. Hitam" className={inputCls} /></Field>
                    <Field label="Kode warna" error={errors.color_hex}>
                        <div className="flex gap-2">
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.color_hex) ? form.color_hex : '#000000'} onChange={(e) => setForm({ ...form, color_hex: e.target.value })} className="h-[42px] w-12 shrink-0 cursor-pointer rounded-xl border border-gray-200 bg-white p-1" />
                            <input value={form.color_hex} onChange={(e) => setForm({ ...form, color_hex: e.target.value })} className={inputCls} />
                        </div>
                    </Field>
                    <Field label="Ukuran" error={errors.size}><input value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="S / M / L / XL" className={inputCls} /></Field>
                    <Field label="Stok" error={errors.stock}><input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required className={inputCls} /></Field>
                    <Field label="SKU" hint="Opsional" error={errors.sku}><input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className={inputCls} /></Field>
                    <div className="flex items-end pb-2"><Toggle checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Varian aktif" /></div>
                </form>
            </Modal>
        </div>
    );
}
