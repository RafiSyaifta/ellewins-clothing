import { useEffect, useState } from 'react';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { Badge, Button, Card, DataTable, EmptyState, Field, Modal, PageHeader, TableSkeleton, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const EMPTY = { name: '', email: '', password: '', password_confirmation: '' };

export default function AdminUsers() {
    const { toast, confirm } = useFeedback();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState(EMPTY);
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    async function load() {
        setLoading(true);
        try {
            const res = await adminGet('/users');
            setUsers(res.data || []);
        } catch (e) {
            toast(e.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    function openCreate() {
        setEditing(null);
        setForm(EMPTY);
        setErrors({});
        setOpen(true);
    }

    function openEdit(u) {
        setEditing(u);
        setForm({ name: u.name, email: u.email, password: '', password_confirmation: '' });
        setErrors({});
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        if (form.password && form.password !== form.password_confirmation) {
            setErrors({ password_confirmation: 'Konfirmasi password tidak sama.' });
            return;
        }
        setSaving(true);
        setErrors({});
        const payload = { name: form.name, email: form.email };
        if (form.password) payload.password = form.password;
        try {
            if (editing) await adminPut(`/users/${editing.id}`, payload);
            else await adminPost('/users', payload);
            toast(editing ? 'Akun admin diperbarui.' : 'Akun admin dibuat.');
            setOpen(false);
            await load();
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function remove(u) {
        const ok = await confirm({ title: 'Hapus akun admin?', message: `${u.name} (${u.email}) tidak akan bisa masuk lagi ke admin panel.` });
        if (!ok) return;
        try {
            await adminDelete(`/users/${u.id}`);
            toast('Akun admin dihapus.');
            await load();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    return (
        <div>
            <PageHeader
                title="Akun Admin"
                description="Kelola siapa saja yang dapat masuk dan mengelola data di admin panel."
                actions={<Button onClick={openCreate}>+ Tambah Admin</Button>}
            />

            <Card>
                <DataTable head={['Nama', 'Email', 'Dibuat', 'Aksi']}>
                    {loading && <TableSkeleton cols={4} rows={3} />}
                    {!loading && users.length === 0 && (
                        <tr><td colSpan={4}><EmptyState title="Belum ada akun admin" /></td></tr>
                    )}
                    {!loading &&
                        users.map((u) => (
                            <tr key={u.id} className="hover:bg-gray-50/60">
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white">{u.name.charAt(0).toUpperCase()}</span>
                                        <span className="font-medium text-gray-900">{u.name}</span>
                                        {u.is_current && <Badge tone="blue">Anda</Badge>}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                                <td className="px-4 py-3 text-gray-500">{u.created_at ? new Date(u.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : '-'}</td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <Button variant="ghost" size="sm" onClick={() => openEdit(u)}>Edit</Button>
                                    {!u.is_current && <Button variant="danger-ghost" size="sm" onClick={() => remove(u)}>Hapus</Button>}
                                </td>
                            </tr>
                        ))}
                </DataTable>
            </Card>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                size="sm"
                title={editing ? 'Edit Akun Admin' : 'Tambah Akun Admin'}
                description={editing ? 'Kosongkan password bila tidak ingin mengubahnya.' : 'Akun baru langsung memiliki akses penuh ke admin panel.'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
                        <Button type="submit" form="admin-user-form" loading={saving}>Simpan</Button>
                    </>
                }
            >
                <form id="admin-user-form" onSubmit={submit} className="grid gap-4">
                    <Field label="Nama" error={errors.name}>
                        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} autoFocus />
                    </Field>
                    <Field label="Email" error={errors.email}>
                        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className={inputCls} />
                    </Field>
                    <Field label={editing ? 'Password baru' : 'Password'} hint="Minimal 8 karakter." error={errors.password}>
                        <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} className={inputCls} />
                    </Field>
                    <Field label="Konfirmasi password" error={errors.password_confirmation}>
                        <input type="password" autoComplete="new-password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} required={!editing || !!form.password} className={inputCls} />
                    </Field>
                </form>
            </Modal>
        </div>
    );
}
