import { useEffect, useMemo, useState } from 'react';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { Badge, Button, Card, DataTable, EmptyState, Field, Modal, PageHeader, SearchInput, TableSkeleton, Toggle, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const EMPTY = { name: '', slug: '', description: '', sort_order: 0, is_active: true };

export default function Categories() {
    const { toast, confirm } = useFeedback();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [form, setForm] = useState(EMPTY);
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    async function load() {
        setLoading(true);
        try {
            const res = await adminGet('/categories');
            setCategories(res.data || []);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q ? categories.filter((c) => c.name.toLowerCase().includes(q) || c.slug.includes(q)) : categories;
    }, [categories, search]);

    function openCreate() {
        setEditing(null);
        setForm({ ...EMPTY, sort_order: categories.length + 1 });
        setErrors({});
        setOpen(true);
    }

    function openEdit(c) {
        setEditing(c);
        setForm({ name: c.name, slug: c.slug, description: c.description || '', sort_order: c.sort_order ?? 0, is_active: c.is_active });
        setErrors({});
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        const payload = { ...form, sort_order: Number(form.sort_order) || 0 };
        try {
            if (editing) await adminPut(`/categories/${editing.id}`, payload);
            else await adminPost('/categories', payload);
            toast(editing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
            setOpen(false);
            await load();
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function remove(c) {
        const ok = await confirm({ title: 'Hapus kategori?', message: `Kategori "${c.name}" akan dihapus permanen.` });
        if (!ok) return;
        try {
            await adminDelete(`/categories/${c.id}`);
            toast('Kategori dihapus.');
            await load();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    return (
        <div>
            <PageHeader
                title="Kategori"
                description="Kelompokkan produk agar mudah ditemukan pelanggan di katalog."
                actions={
                    <>
                        <SearchInput value={search} onChange={setSearch} placeholder="Cari kategori..." />
                        <Button onClick={openCreate}>+ Tambah Kategori</Button>
                    </>
                }
            />

            <Card>
                <DataTable head={['Urutan', 'Nama', 'Slug', 'Produk', 'Status', 'Aksi']}>
                    {loading && <TableSkeleton cols={6} />}
                    {!loading && filtered.length === 0 && (
                        <tr>
                            <td colSpan={6}>
                                <EmptyState title="Belum ada kategori" description="Tambahkan kategori pertama Anda." action={<Button onClick={openCreate}>+ Tambah Kategori</Button>} />
                            </td>
                        </tr>
                    )}
                    {!loading &&
                        filtered.map((c) => (
                            <tr key={c.id} className="hover:bg-gray-50/60">
                                <td className="px-4 py-3 text-gray-500">{c.sort_order}</td>
                                <td className="px-4 py-3">
                                    <p className="font-medium text-gray-900">{c.name}</p>
                                    {c.description && <p className="max-w-xs truncate text-xs text-gray-500">{c.description}</p>}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-gray-500">{c.slug}</td>
                                <td className="px-4 py-3">{c.products_count ?? 0}</td>
                                <td className="px-4 py-3">{c.is_active ? <Badge tone="green">Aktif</Badge> : <Badge>Nonaktif</Badge>}</td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>Edit</Button>
                                    <Button variant="danger-ghost" size="sm" onClick={() => remove(c)}>Hapus</Button>
                                </td>
                            </tr>
                        ))}
                </DataTable>
            </Card>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title={editing ? 'Edit Kategori' : 'Tambah Kategori'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
                        <Button type="submit" form="category-form" loading={saving}>Simpan</Button>
                    </>
                }
            >
                <form id="category-form" onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Nama" error={errors.name}>
                        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} autoFocus />
                    </Field>
                    <Field label="Slug" hint="Kosongkan untuk dibuat otomatis." error={errors.slug}>
                        <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} />
                    </Field>
                    <Field label="Deskripsi" full error={errors.description}>
                        <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
                    </Field>
                    <Field label="Urutan tampil" error={errors.sort_order}>
                        <input type="number" min="0" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} className={inputCls} />
                    </Field>
                    <div className="flex items-end pb-2">
                        <Toggle checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Tampilkan di katalog" />
                    </div>
                </form>
            </Modal>
        </div>
    );
}
