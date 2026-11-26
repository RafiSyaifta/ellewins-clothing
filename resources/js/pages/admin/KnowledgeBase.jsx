import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminDelete, adminGet, adminPost, adminPut } from '../../lib/adminApi';
import { Badge, Button, Card, EmptyState, Field, Modal, PageHeader, SearchInput, Spinner, Toggle, fieldErrors, inputCls, useFeedback } from '../../components/admin/ui';

const TYPES = {
    faq: { label: 'FAQ', tone: 'blue' },
    policy: { label: 'Kebijakan', tone: 'yellow' },
    style_guide: { label: 'Panduan Gaya', tone: 'green' },
    store_info: { label: 'Info Toko', tone: 'dark' },
};

const TABS = [
    { value: 'all', label: 'Semua' },
    { value: 'faq', label: 'FAQ & Kebijakan' },
    { value: 'style_guide', label: 'Panduan Gaya' },
    { value: 'store_info', label: 'Info Toko' },
];

const EMPTY = { title: '', type: 'faq', category: '', summary: '', content: '', is_active: true };

export default function KnowledgeBase() {
    const { toast, confirm } = useFeedback();
    const [searchParams, setSearchParams] = useSearchParams();
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [editing, setEditing] = useState(null);
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    const typeFilter = searchParams.get('type') || 'all';

    async function load() {
        setLoading(true);
        try {
            const res = await adminGet('/knowledge-base');
            setArticles(res.data || []);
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
        let list = articles;
        if (typeFilter === 'faq') list = list.filter((a) => a.type === 'faq' || a.type === 'policy');
        else if (typeFilter !== 'all') list = list.filter((a) => a.type === typeFilter);
        const q = search.trim().toLowerCase();
        if (q) list = list.filter((a) => `${a.title} ${a.summary || ''} ${a.content} ${a.category || ''}`.toLowerCase().includes(q));
        return list;
    }, [articles, typeFilter, search]);

    function setTab(value) {
        setSearchParams(value === 'all' ? {} : { type: value });
    }

    function openForm(a = null) {
        setEditing(a);
        setErrors({});
        setForm(
            a
                ? { title: a.title, type: a.type, category: a.category || '', summary: a.summary || '', content: a.content, is_active: a.is_active }
                : { ...EMPTY, type: typeFilter === 'all' ? 'faq' : typeFilter },
        );
        setOpen(true);
    }

    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            if (editing) await adminPut(`/knowledge-base/${editing.id}`, form);
            else await adminPost('/knowledge-base', form);
            toast(editing ? 'Artikel diperbarui.' : 'Artikel ditambahkan.');
            setOpen(false);
            await load();
        } catch (err) {
            setErrors(fieldErrors(err));
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    }

    async function remove(a) {
        if (!(await confirm({ title: 'Hapus artikel?', message: `"${a.title}" tidak akan lagi dipakai Elle untuk menjawab pelanggan.` }))) return;
        try {
            await adminDelete(`/knowledge-base/${a.id}`);
            toast('Artikel dihapus.');
            await load();
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    async function toggleActive(a) {
        try {
            await adminPut(`/knowledge-base/${a.id}`, { title: a.title, type: a.type, category: a.category, summary: a.summary, content: a.content, is_active: !a.is_active });
            setArticles((list) => list.map((x) => (x.id === a.id ? { ...x, is_active: !a.is_active } : x)));
            toast(a.is_active ? 'Artikel dinonaktifkan.' : 'Artikel diaktifkan.');
        } catch (err) {
            toast(err.message, 'error');
        }
    }

    return (
        <div>
            <PageHeader
                title="Knowledge Base"
                description="Sumber jawaban asisten Elle. Hanya artikel aktif yang dipakai untuk menjawab pelanggan."
                actions={<Button onClick={() => openForm()}>+ Tambah Artikel</Button>}
            />

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="hide-scroll flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 shadow-sm ring-1 ring-black/5">
                    {TABS.map((t) => (
                        <button
                            key={t.value}
                            onClick={() => setTab(t.value)}
                            className={`rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition ${typeFilter === t.value ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <SearchInput value={search} onChange={setSearch} placeholder="Cari artikel..." />
            </div>

            {loading && <div className="flex justify-center py-16 text-gray-400"><Spinner /></div>}
            {!loading && filtered.length === 0 && (
                <Card><EmptyState title="Tidak ada artikel" description="Tambahkan FAQ, kebijakan, atau panduan gaya agar Elle bisa menjawab lebih lengkap." /></Card>
            )}

            <div className="space-y-3">
                {filtered.map((a) => {
                    const isOpen = expanded === a.id;
                    return (
                        <Card key={a.id} className={`transition ${a.is_active ? '' : 'opacity-60'}`}>
                            <div className="flex items-start gap-4 p-5">
                                <button onClick={() => setExpanded(isOpen ? null : a.id)} className="min-w-0 flex-1 text-left">
                                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                                        <Badge tone={TYPES[a.type]?.tone}>{TYPES[a.type]?.label || a.type}</Badge>
                                        {a.category && <Badge>{a.category}</Badge>}
                                        {!a.is_active && <Badge tone="red">Nonaktif</Badge>}
                                    </div>
                                    <h3 className="font-semibold text-gray-900">{a.title}</h3>
                                    {a.summary && <p className="mt-0.5 text-sm text-gray-500">{a.summary}</p>}
                                    <p className={`mt-2 text-sm whitespace-pre-wrap text-gray-600 ${isOpen ? '' : 'line-clamp-2'}`}>{a.content}</p>
                                    <span className="mt-1 inline-block text-xs font-medium text-gray-400">{isOpen ? 'Tutup ▲' : 'Selengkapnya ▼'}</span>
                                </button>
                                <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
                                    <Toggle checked={a.is_active} onChange={() => toggleActive(a)} />
                                    <div className="flex">
                                        <Button variant="ghost" size="sm" onClick={() => openForm(a)}>Edit</Button>
                                        <Button variant="danger-ghost" size="sm" onClick={() => remove(a)}>Hapus</Button>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    );
                })}
            </div>

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title={editing ? 'Edit Artikel' : 'Tambah Artikel'}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
                        <Button type="submit" form="kb-form" loading={saving}>Simpan</Button>
                    </>
                }
            >
                <form id="kb-form" onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Judul / pertanyaan" full error={errors.title}><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className={inputCls} autoFocus /></Field>
                    <Field label="Tipe" error={errors.type}>
                        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputCls}>
                            {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
                        </select>
                    </Field>
                    <Field label="Kategori" hint="Opsional, mis. Pengiriman" error={errors.category}><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls} /></Field>
                    <Field label="Ringkasan" full error={errors.summary}><input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className={inputCls} /></Field>
                    <Field label="Isi / jawaban" full hint="Tulis jelas dan faktual — Elle akan memakai teks ini apa adanya." error={errors.content}>
                        <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={7} required className={inputCls} />
                    </Field>
                    <div className="md:col-span-2"><Toggle checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Aktif (dipakai oleh Elle)" /></div>
                </form>
            </Modal>
        </div>
    );
}
