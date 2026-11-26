import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, getAdminToken, setAdminToken } from '../../lib/api';
import { Button, Field, fieldErrors, inputCls } from '../../components/admin/ui';

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    if (getAdminToken()) return <Navigate to="/admin" replace />;

    async function submit(e) {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setErrors({});
        try {
            const res = await api('/admin/login', { method: 'POST', body: { email, password }, token: null });
            setAdminToken(res.token);
            navigate('/admin', { replace: true });
        } catch (err) {
            setErrors(fieldErrors(err));
            setError(err.status === 429 ? 'Terlalu banyak percobaan. Coba lagi sebentar lagi.' : err.message || 'Login gagal.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="grid min-h-screen bg-[#F6F5F1] lg:grid-cols-2">
            <div className="relative hidden overflow-hidden bg-[#111111] p-12 text-white lg:flex lg:flex-col lg:justify-between">
                <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-red-600/20 blur-3xl" />
                <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
                <div className="relative flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 text-lg font-bold">E</span>
                    <div>
                        <p className="font-bold tracking-[0.3em]">ELLEWINS</p>
                        <p className="text-[10px] tracking-widest text-gray-500 uppercase">Clothing</p>
                    </div>
                </div>
                <div className="relative">
                    <h1 className="text-4xl leading-tight font-bold">Kelola katalog, stok, dan asisten AI dalam satu tempat.</h1>
                    <p className="mt-4 max-w-md text-gray-400">Perbarui produk, jawab pertanyaan yang dialihkan, dan pantau performa asisten Elle secara real-time.</p>
                </div>
                <p className="relative text-xs text-gray-600">© {new Date().getFullYear()} Ellewins Clothing</p>
            </div>

            <div className="flex items-center justify-center p-6">
                <form onSubmit={submit} className="w-full max-w-sm">
                    <div className="mb-8 flex items-center gap-3 lg:hidden">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 font-bold text-white">E</span>
                        <p className="font-bold tracking-[0.3em]">ELLEWINS</p>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900">Masuk ke Admin Panel</h2>
                    <p className="mt-1 mb-8 text-sm text-gray-500">Gunakan akun admin yang terdaftar.</p>

                    {error && <div className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

                    <div className="space-y-4">
                        <Field label="Email" error={errors.email && errors.email !== error ? errors.email : null}>
                            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus className={inputCls} placeholder="admin@ellewins.test" />
                        </Field>
                        <Field label="Password" error={errors.password}>
                            <div className="relative">
                                <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className={`${inputCls} pr-16`} />
                                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-gray-500 hover:text-gray-900">
                                    {showPassword ? 'Sembunyi' : 'Lihat'}
                                </button>
                            </div>
                        </Field>
                    </div>

                    <Button type="submit" loading={loading} className="mt-6 w-full py-3">Masuk</Button>
                    <Link to="/" className="mt-6 block text-center text-sm text-gray-500 hover:text-gray-900">← Kembali ke toko</Link>
                </form>
            </div>
        </div>
    );
}
