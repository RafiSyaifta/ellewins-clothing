import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { formatRupiah } from '../../lib/format';
import ProductPlaceholder from '../../components/ProductPlaceholder';
import { Badge, Button, Card, DataTable, EmptyState, Field, Modal, PageHeader, SearchInput, Spinner, TableSkeleton, Toggle, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const EMPTY = { name: '', category_id: '', material_id: '', price: 0, status: 'active', is_featured: false, description: '', care_instructions: '', slug: '' };

const STATUS = {
    active: { label: 'Aktif', tone: 'green' },
    draft: { label: 'Draft', tone: 'yellow' },
    archived: { label: 'Diarsipkan', tone: 'gray' },
};

export default function Products() {
    const { toast, confirm } = useFeedback();
    const [products, setProducts] = useState([]);
    const [meta, setMeta] = useState(null);
    const [categories, setCategories] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ search: '', status: '', category: '', page: 1 });
    const [form, setForm] = useState(EMPTY);
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        Promise.all([adminGet('/categories'), adminGet('/materials')])
            .then(([c, m]) => {
                setCategories(c.data || []);
                setMaterials(m.data || []);
            })
            .catch((e) => toast(e.message, 'error'));
    }, [toast]);

    async function load(current = filters) {
        setLoading(true);
        try {
            const qs = new URLSearchParams(
                Object.entries({ ...current, per_page: 15 }).filter(([, v]) => v !== '' && v !== null),
            ).toString();
            const res = await adminGet(`/products?${qs}`);
            setProducts(res.data || []);
            setMeta(res.meta || null);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const t = setTimeout(() => load(filters), filters.search ? 300 : 0);
        return () => clearTimeout(t);
    }, [filters]);

    function setFilter(key, value) {
        setFilters((f) => ({ ...f, [key]: value, page: key === 'page' ? value : 1 }));
    }

    function openCreate() {
        setEditing(null);
        setForm(EMPTY);
        setErrors({});
        setOpen(true);
    }

    function openEdit(p) {
        setEditing(p);
        setForm({
            name: p.name,
            category_id: p.category?.id || '',
            material_id: p.material?.id || '',
            price: p.price,
            status: p.status,
            is_featured: p.is_featured,
            description: p.description || '',
            care_instructions: p.care_instructions || '',
            slug: p.slug || '',
        });
        setErrors({});
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        const payload = { ...form, price: Number(form.price) || 0, material_id: form.material_id ? Number(form.material_id) : null, category_id: Number(form.category_id) };
        try {
            if (editing) {
                const res = await adminPut(`/products/${editing.id}`, payload);
                setEditing(res.data);
                toast('Produk diperbarui.');
                setOpen(false);
            } else {
                const res = await adminPost('/products', payload);
                toast('Produk dibuat. Sekarang Anda bisa menambahkan foto.');
                setEditing(res.data);
            }
            await load();
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function remove(p) {
        const ok = await confirm({ title: 'Hapus produk?', message: `"${p.name}" akan dihapus dari katalog.` });
        if (!ok) return;
        try {
            await adminDelete(`/products/${p.id}`);
            toast('Produk dihapus.');
            await load();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    async function refreshEditing() {
        if (!editing) return;
        const res = await adminGet(`/products/${editing.id}`);
        setEditing(res.data);
        load();
    }

    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

    return (
        <div>
            <PageHeader title="Produk" description={meta ? `${meta.total} produk di katalog` : 'Kelola katalog produk toko.'} actions={<Button onClick={openCreate}>+ Tambah Produk</Button>} />

            <Card>
                <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center">
                    <SearchInput value={filters.search} onChange={(v) => setFilter('search', v)} placeholder="Cari nama produk..." />
                    <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)} className={`${inputCls} sm:w-48`}>
                        <option value="">Semua kategori</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={`${inputCls} sm:w-40`}>
                        <option value="">Semua status</option>
                        {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                    </select>
                </div>

                <DataTable head={['Produk', 'Kategori', 'Harga', 'Stok', 'Status', 'Aksi']}>
                    {loading && <TableSkeleton cols={6} />}
                    {!loading && products.length === 0 && (
                        <tr><td colSpan={6}><EmptyState title="Produk tidak ditemukan" description="Ubah filter atau tambahkan produk baru." /></td></tr>
                    )}
                    {!loading &&
                        products.map((p) => {
                            const img = (p.images || []).find((i) => i.is_primary) || (p.images || [])[0];
                            return (
                                <tr key={p.id} className="hover:bg-gray-50/60">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#e8e6df]">
                                                {img ? <img src={img.url} alt="" className="h-full w-full object-cover" /> : <ProductPlaceholder className="p-2!" />}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate font-medium text-gray-900">{p.name}</p>
                                                <p className="text-xs text-gray-500">{p.material?.name || 'Bahan belum diisi'}{p.is_featured && ' · ★ Unggulan'}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-gray-600">{p.category?.name}</td>
                                    <td className="px-4 py-3 font-medium whitespace-nowrap">{formatRupiah(p.price)}</td>
                                    <td className="px-4 py-3">
                                        <Badge tone={p.total_stock > 2 ? 'green' : p.total_stock > 0 ? 'yellow' : 'red'}>{p.total_stock ?? 0} pcs</Badge>
                                    </td>
                                    <td className="px-4 py-3"><Badge tone={STATUS[p.status]?.tone}>{STATUS[p.status]?.label || p.status}</Badge></td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                                        <Button variant="danger-ghost" size="sm" onClick={() => remove(p)}>Hapus</Button>
                                    </td>
                                </tr>
                            );
                        })}
                </DataTable>

                {meta && meta.last_page > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
                        <span>Halaman {meta.current_page} dari {meta.last_page}</span>
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" disabled={meta.current_page <= 1} onClick={() => setFilter('page', meta.current_page - 1)}>← Sebelumnya</Button>
                            <Button variant="secondary" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => setFilter('page', meta.current_page + 1)}>Berikutnya →</Button>
                        </div>
                    </div>
                )}
            </Card>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                size="xl"
                title={editing ? `Edit: ${editing.name}` : 'Tambah Produk'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>{editing ? 'Tutup' : 'Batal'}</Button>
                        <Button type="submit" form="product-form" loading={saving}>{editing ? 'Simpan Perubahan' : 'Simpan & Lanjut ke Foto'}</Button>
                    </>
                }
            >
                <form id="product-form" onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Nama produk" error={errors.name}><input value={form.name} onChange={set('name')} required className={inputCls} /></Field>
                    <Field label="Slug" hint="Kosongkan untuk dibuat otomatis dari nama." error={errors.slug}><input value={form.slug} onChange={set('slug')} className={inputCls} /></Field>
                    <Field label="Kategori" error={errors.category_id}>
                        <select value={form.category_id} onChange={set('category_id')} required className={inputCls}>
                            <option value="">— pilih kategori —</option>
                            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </Field>
                    <Field label="Bahan" error={errors.material_id}>
                        <select value={form.material_id} onChange={set('material_id')} className={inputCls}>
                            <option value="">— tidak ada —</option>
                            {materials.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                    </Field>
                    <Field label="Harga (Rp)" hint={formatRupiah(form.price)} error={errors.price}><input type="number" min="0" step="1000" value={form.price} onChange={set('price')} required className={inputCls} /></Field>
                    <Field label="Status" error={errors.status}>
                        <select value={form.status} onChange={set('status')} className={inputCls}>
                            {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                        </select>
                    </Field>
                    <div className="md:col-span-2"><Toggle checked={form.is_featured} onChange={(v) => setForm({ ...form, is_featured: v })} label="Tandai sebagai produk unggulan" /></div>
                    <Field label="Deskripsi" full error={errors.description}><textarea value={form.description} onChange={set('description')} rows={3} className={inputCls} /></Field>
                    <Field label="Instruksi perawatan" full error={errors.care_instructions}><textarea value={form.care_instructions} onChange={set('care_instructions')} rows={2} className={inputCls} /></Field>
                </form>

                {editing && <ProductImages product={editing} onChange={refreshEditing} />}
            </Modal>
        </div>
    );
}

function ProductImages({ product, onChange }) {
    const { toast, confirm } = useFeedback();
    const [uploading, setUploading] = useState(false);
    const fileRef = useRef(null);
    const images = product.images || [];

    async function upload(e) {
        const files = [...(e.target.files || [])];
        if (!files.length) return;
        setUploading(true);
        try {
            for (const [i, file] of files.entries()) {
                const body = new FormData();
                body.append('image', file);
                body.append('alt', product.name);
                if (images.length === 0 && i === 0) body.append('is_primary', '1');
                await api(`/admin/products/${product.id}/images`, { method: 'POST', body, isForm: true });
            }
            toast(`${files.length} foto diunggah.`);
            await onChange();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    }

    async function makePrimary(img) {
        try {
            await adminPut(`/products/${product.id}/images/${img.id}`, { is_primary: true });
            toast('Foto utama diperbarui.');
            await onChange();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    async function remove(img) {
        if (!(await confirm({ title: 'Hapus foto?', message: 'Foto ini akan dihapus permanen.' }))) return;
        try {
            await adminDelete(`/products/${product.id}/images/${img.id}`);
            toast('Foto dihapus.');
            await onChange();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    return (
        <div className="mt-6 border-t border-gray-100 pt-6">
            <div className="mb-3 flex items-center justify-between">
                <div>
                    <h3 className="font-semibold text-gray-900">Foto produk</h3>
                    <p className="text-xs text-gray-500">JPG/PNG/WebP, maks. 5 MB per foto. Foto utama tampil di katalog.</p>
                </div>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {images.map((img) => (
                    <div key={img.id} className={`group relative aspect-[3/4] overflow-hidden rounded-xl bg-gray-100 ${img.is_primary ? 'ring-2 ring-gray-900' : ''}`}>
                        <img src={img.url} alt={img.alt || ''} className="h-full w-full object-cover" />
                        {img.is_primary && <span className="absolute top-1.5 left-1.5 rounded-full bg-gray-900 px-2 py-0.5 text-[10px] font-medium text-white">Utama</span>}
                        <div className="absolute inset-x-0 bottom-0 flex gap-1 bg-gradient-to-t from-black/70 p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                            {!img.is_primary && <button type="button" onClick={() => makePrimary(img)} className="flex-1 rounded-lg bg-white/90 px-1 py-1 text-[10px] font-medium">Jadikan utama</button>}
                            <button type="button" onClick={() => remove(img)} className="rounded-lg bg-red-600 px-2 py-1 text-[10px] font-medium text-white">Hapus</button>
                        </div>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gray-200 text-xs text-gray-500 transition hover:border-gray-400 hover:text-gray-800"
                >
                    {uploading ? <Spinner /> : <span className="text-2xl leading-none">+</span>}
                    {uploading ? 'Mengunggah...' : 'Tambah foto'}
                </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={upload} />
        </div>
    );
}
