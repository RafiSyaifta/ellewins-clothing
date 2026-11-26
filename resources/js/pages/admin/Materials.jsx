import { useEffect, useMemo, useState } from 'react';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { Badge, Button, Card, DataTable, EmptyState, Field, Modal, PageHeader, SearchInput, TableSkeleton, Toggle, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const EMPTY = { name: '', description: '', care_instructions: '', is_active: true };

export default function Materials() {
    const { toast, confirm } = useFeedback();
    const [materials, setMaterials] = useState([]);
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
            const res = await adminGet('/materials');
            setMaterials(res.data || []);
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
        return q ? materials.filter((m) => m.name.toLowerCase().includes(q)) : materials;
    }, [materials, search]);

    function openForm(m = null) {
        setEditing(m);
        setForm(m ? { name: m.name, description: m.description || '', care_instructions: m.care_instructions || '', is_active: m.is_active } : EMPTY);
        setErrors({});
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            if (editing) await adminPut(`/materials/${editing.id}`, form);
            else await adminPost('/materials', form);
            toast(editing ? 'Bahan diperbarui.' : 'Bahan ditambahkan.');
            setOpen(false);
            await load();
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function remove(m) {
        if (!(await confirm({ title: 'Hapus bahan?', message: `Bahan "${m.name}" akan dihapus. Produk yang memakai bahan ini akan dikosongkan bahannya.` }))) return;
        try {
            await adminDelete(`/materials/${m.id}`);
            toast('Bahan dihapus.');
            await load();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    return (
        <div>
            <PageHeader
                title="Bahan"
                description="Informasi bahan & perawatan dipakai asisten AI untuk menjawab pertanyaan pelanggan."
                actions={
                    <>
                        <SearchInput value={search} onChange={setSearch} placeholder="Cari bahan..." />
                        <Button onClick={() => openForm()}>+ Tambah Bahan</Button>
                    </>
                }
            />

            <Card>
                <DataTable head={['Nama', 'Deskripsi', 'Perawatan', 'Status', 'Aksi']}>
                    {loading && <TableSkeleton cols={5} />}
                    {!loading && filtered.length === 0 && (
                        <tr><td colSpan={5}><EmptyState title="Belum ada bahan" action={<Button onClick={() => openForm()}>+ Tambah Bahan</Button>} /></td></tr>
                    )}
                    {!loading &&
                        filtered.map((m) => (
                            <tr key={m.id} className="align-top hover:bg-gray-50/60">
                                <td className="px-4 py-3 font-medium text-gray-900">{m.name}</td>
                                <td className="max-w-xs px-4 py-3 text-gray-600">{m.description || '-'}</td>
                                <td className="max-w-xs px-4 py-3 text-gray-600">{m.care_instructions || '-'}</td>
                                <td className="px-4 py-3">{m.is_active ? <Badge tone="green">Aktif</Badge> : <Badge>Nonaktif</Badge>}</td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <Button variant="ghost" size="sm" onClick={() => openForm(m)}>Edit</Button>
                                    <Button variant="danger-ghost" size="sm" onClick={() => remove(m)}>Hapus</Button>
                                </td>
                            </tr>
                        ))}
                </DataTable>
            </Card>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title={editing ? 'Edit Bahan' : 'Tambah Bahan'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
                        <Button type="submit" form="material-form" loading={saving}>Simpan</Button>
                    </>
                }
            >
                <form id="material-form" onSubmit={submit} className="grid gap-4">
                    <Field label="Nama bahan" error={errors.name}><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} autoFocus /></Field>
                    <Field label="Deskripsi" error={errors.description}><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} /></Field>
                    <Field label="Instruksi perawatan" error={errors.care_instructions}><textarea rows={3} value={form.care_instructions} onChange={(e) => setForm({ ...form, care_instructions: e.target.value })} className={inputCls} /></Field>
                    <Toggle checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Aktif" />
                </form>
            </Modal>
        </div>
    );
}
