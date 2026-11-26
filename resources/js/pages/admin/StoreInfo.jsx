import { useEffect, useState } from 'react';
import { adminGet, adminPut } from '../../lib/adminApi';
import { Button, Card, Field, PageHeader, Spinner, inputCls, useFeedback } from '../../components/admin/ui';

const SECTIONS = [
    {
        title: 'Identitas toko',
        fields: [
            { key: 'store_name', label: 'Nama toko' },
            { key: 'tagline', label: 'Tagline' },
            { key: 'currency', label: 'Mata uang', hint: 'mis. IDR' },
        ],
    },
    {
        title: 'Kontak',
        fields: [
            { key: 'whatsapp_number', label: 'Nomor WhatsApp', hint: 'Format internasional, mis. 62812xxxx' },
            { key: 'whatsapp_url', label: 'URL WhatsApp', hint: 'Opsional, mis. https://wa.me/62812xxxx' },
            { key: 'email', label: 'Email', type: 'email' },
            { key: 'instagram', label: 'Instagram', hint: 'mis. @ellewins' },
        ],
    },
    {
        title: 'Lokasi & jam buka',
        fields: [
            { key: 'address', label: 'Alamat', textarea: true, full: true },
            { key: 'city', label: 'Kota' },
            { key: 'hours', label: 'Jam buka', hint: 'mis. Senin–Sabtu 10.00–20.00' },
        ],
    },
];

const ALL_KEYS = SECTIONS.flatMap((s) => s.fields.map((f) => f.key));

export default function StoreInfo() {
    const { toast } = useFeedback();
    const [values, setValues] = useState({});
    const [initial, setInitial] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        adminGet('/settings?group=store')
            .then((res) => {
                const map = {};
                (res.data || []).forEach((s) => {
                    map[s.key] = s.value || '';
                });
                setValues(map);
                setInitial(map);
            })
            .catch((e) => toast(e.message, 'error'))
            .finally(() => setLoading(false));
    }, [toast]);

    const dirty = ALL_KEYS.some((k) => (values[k] ?? '') !== (initial[k] ?? ''));

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        const settings = Object.fromEntries(ALL_KEYS.map((k) => [k, values[k] ?? '']));
        try {
            await adminPut('/settings', { group: 'store', settings });
            setInitial(values);
            toast('Info toko disimpan.');
        } catch (err) {
            toast(`Gagal menyimpan: ${err.message}`, 'error');
        } finally {
            setSaving(false);
        }
    }

    if (loading) return <div className="flex justify-center py-16 text-gray-400"><Spinner /></div>;

    return (
        <form onSubmit={save} className="max-w-3xl">
            <PageHeader title="Info Toko" description="Data ini tampil di halaman Info Toko dan dipakai asisten Elle saat menjawab pelanggan." />

            <div className="space-y-5">
                {SECTIONS.map((section) => (
                    <Card key={section.title} className="p-6">
                        <h2 className="mb-4 font-semibold text-gray-900">{section.title}</h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {section.fields.map((f) => (
                                <Field key={f.key} label={f.label} hint={f.hint} full={f.full}>
                                    {f.textarea ? (
                                        <textarea rows={2} value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={inputCls} />
                                    ) : (
                                        <input type={f.type || 'text'} value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={inputCls} />
                                    )}
                                </Field>
                            ))}
                        </div>
                    </Card>
                ))}
            </div>

            <div className="sticky bottom-0 mt-6 flex items-center justify-end gap-3 border-t border-gray-200 bg-[#F6F5F1]/90 py-4 backdrop-blur">
                {dirty && <span className="text-sm text-amber-700">Ada perubahan yang belum disimpan</span>}
                <Button variant="secondary" type="button" disabled={!dirty} onClick={() => setValues(initial)}>Batalkan</Button>
                <Button type="submit" loading={saving} disabled={!dirty}>Simpan Perubahan</Button>
            </div>
        </form>
    );
}
