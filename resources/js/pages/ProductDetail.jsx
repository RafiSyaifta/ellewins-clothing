import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import ProductPlaceholder from '../components/ProductPlaceholder';
import { getProduct, getProducts, getSizeCharts, getStoreInfo } from '../lib/api';
import { formatRupiah } from '../lib/format';

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

export default function ProductDetail() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState(null);
    const [categoryChart, setCategoryChart] = useState(null);
    const [storeInfo, setStoreInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeImage, setActiveImage] = useState(0);
    const [selectedColor, setSelectedColor] = useState(null);
    const [selectedSize, setSelectedSize] = useState(null);
    const [openSection, setOpenSection] = useState('bahan');

    useEffect(() => {
        setLoading(true);
        setError(null);
        window.scrollTo({ top: 0 });
        getProduct(slug)
            .then((res) => {
                const p = res.data;
                setProduct(p);
                setSelectedColor(uniqueColors(p.variants || [])[0]?.name || null);
                setSelectedSize(null);
                setActiveImage(0);
            })
            .catch((e) => setError(e.message))
            .finally(() => setLoading(false));
    }, [slug]);

    useEffect(() => {
        getStoreInfo().then((r) => setStoreInfo(r.data)).catch(() => {});
    }, []);

    useEffect(() => {
        if (!product?.category) return;
        getSizeCharts({ category: product.category.id })
            .then((res) => setCategoryChart((res.data || [])[0] || null))
            .catch(() => setCategoryChart(null));
        setRelated(null);
        getProducts({ category: product.category.slug, per_page: 5 })
            .then((res) => setRelated((res.data || []).filter((p) => p.id !== product.id).slice(0, 4)))
            .catch(() => setRelated([]));
    }, [product]);

    const colors = useMemo(() => uniqueColors(product?.variants || []), [product]);
    const variantsForColor = useMemo(() => {
        const list = (product?.variants || []).filter((v) => v.is_active);
        if (!selectedColor) return list;
        return list.filter((v) => (v.color_name || null) === selectedColor);
    }, [product, selectedColor]);

    const sizes = useMemo(() => {
        const map = new Map();
        for (const v of variantsForColor) {
            const key = v.size || '-';
            if (!map.has(key)) map.set(key, { size: key, stock: 0 });
            map.get(key).stock += v.stock || 0;
        }
        return [...map.values()].sort((a, b) => sizeRank(a.size) - sizeRank(b.size));
    }, [variantsForColor]);

    if (loading) return <DetailSkeleton />;
    if (error || !product) {
        return (
            <div>
                <Navbar variant="simple" />
                <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
                    <p className="text-5xl">🧥</p>
                    <h1 className="mt-4 text-2xl font-bold">Produk tidak ditemukan</h1>
                    <p className="mt-2 text-gray-500">Produk ini mungkin sudah tidak dijual atau tautannya salah.</p>
                    <Link to="/" className="mt-6 rounded-full bg-[#1A1A1A] px-6 py-3 text-sm font-medium text-white">Kembali ke katalog</Link>
                </main>
            </div>
        );
    }

    const images = product.images || [];
    const mainImage = images[activeImage];
    const materialName = product.material?.name;
    const materialDesc = product.material?.description;
    const care = product.care_instructions || product.material?.care_instructions;
    const chart = (product.size_charts || [])[0] || categoryChart;
    const totalStock = sizes.reduce((s, x) => s + x.stock, 0);
    const selectedStock = sizes.find((s) => s.size === selectedSize)?.stock;

    const waNumber = storeInfo?.whatsapp_number ? storeInfo.whatsapp_number.replace(/\D/g, '') : '';
    const waDigits = waNumber.startsWith('0') ? `62${waNumber.slice(1)}` : waNumber;
    const pilihan = [selectedColor && `warna ${selectedColor}`, selectedSize && `ukuran ${selectedSize}`].filter(Boolean).join(', ');
    const waMessage = `Halo, saya tertarik dengan ${product.name} (${formatRupiah(product.price)})${pilihan ? `, ${pilihan}` : ''}. Apakah masih tersedia?`;
    const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(waMessage)}`;

    function step(dir) {
        if (images.length < 2) return;
        setActiveImage((i) => (i + dir + images.length) % images.length);
    }

    return (
        <div>
            <Navbar variant="simple" />
            <main className="mx-auto max-w-7xl px-4 pt-4 pb-28 md:px-8 md:pb-12">
                <nav className="mb-6 flex items-center gap-1.5 text-sm text-gray-500">
                    <Link to="/" className="hover:text-gray-900">Katalog</Link>
                    <span>/</span>
                    <Link to={`/?kategori=${product.category?.slug}`} className="hover:text-gray-900">{product.category?.name}</Link>
                    <span>/</span>
                    <span className="truncate font-medium text-gray-900">{product.name}</span>
                </nav>

                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-14">
                    {/* Galeri */}
                    <div className="md:sticky md:top-24 md:self-start">
                        <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#e8e6df]">
                            {mainImage ? (
                                <img key={mainImage.id} src={mainImage.url} alt={mainImage.alt || product.name} className="h-full w-full object-cover" />
                            ) : (
                                <ProductPlaceholder className="p-16" />
                            )}
                            {product.is_featured && <span className="absolute top-4 left-4 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">Unggulan</span>}
                            {images.length > 1 && (
                                <>
                                    <button onClick={() => step(-1)} className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow transition md:opacity-0 md:group-hover:opacity-100" aria-label="Foto sebelumnya">‹</button>
                                    <button onClick={() => step(1)} className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow transition md:opacity-0 md:group-hover:opacity-100" aria-label="Foto berikutnya">›</button>
                                    <span className="absolute right-4 bottom-4 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">{activeImage + 1} / {images.length}</span>
                                </>
                            )}
                        </div>
                        {images.length > 1 && (
                            <div className="hide-scroll mt-3 flex gap-3 overflow-x-auto">
                                {images.map((img, i) => (
                                    <button
                                        key={img.id}
                                        onClick={() => setActiveImage(i)}
                                        className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl ring-2 transition ${i === activeImage ? 'ring-gray-900' : 'opacity-70 ring-transparent hover:opacity-100'}`}
                                    >
                                        <img src={img.url} alt="" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Detail */}
                    <div>
                        <p className="mb-2 text-xs tracking-[0.2em] text-gray-500 uppercase">
                            {product.category?.name}{materialName ? ` · ${materialName}` : ''}
                        </p>
                        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{product.name}</h1>
                        <div className="mt-3 flex items-center gap-3">
                            <p className="text-2xl font-bold">{formatRupiah(product.price)}</p>
                            {totalStock <= 0 ? (
                                <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-medium text-gray-600">Stok habis</span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Tersedia</span>
                            )}
                        </div>

                        {product.description && <p className="mt-5 leading-relaxed text-gray-600">{product.description}</p>}

                        <div className="my-6 h-px bg-gray-200" />

                        {colors.length > 0 && (
                            <div className="mb-6">
                                <p className="mb-3 text-sm font-semibold">Warna: <span className="font-normal text-gray-600">{selectedColor}</span></p>
                                <div className="flex flex-wrap gap-3">
                                    {colors.map((c) => (
                                        <button
                                            key={c.name}
                                            onClick={() => {
                                                setSelectedColor(c.name);
                                                setSelectedSize(null);
                                            }}
                                            title={c.name}
                                            aria-label={c.name}
                                            className={`h-9 w-9 rounded-full ring-1 ring-black/15 transition ${selectedColor === c.name ? 'ring-2 ring-gray-900 ring-offset-2' : 'hover:scale-110'}`}
                                            style={{ background: c.hex || '#fff' }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="mb-6">
                            <div className="mb-3 flex items-center justify-between">
                                <p className="text-sm font-semibold">Ukuran{selectedSize && <span className="font-normal text-gray-600">: {selectedSize}</span>}</p>
                                {chart?.rows?.length > 0 && (
                                    <button onClick={() => setOpenSection('size')} className="text-sm text-gray-500 underline underline-offset-4 hover:text-gray-900">
                                        Lihat size chart
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                                {sizes.length === 0 && <span className="col-span-full text-sm text-gray-500">Stok belum tersedia.</span>}
                                {sizes.map((s) => {
                                    const habis = s.stock <= 0;
                                    const sisa = s.stock > 0 && s.stock <= 2;
                                    const active = selectedSize === s.size;
                                    return (
                                        <button
                                            key={s.size}
                                            disabled={habis}
                                            onClick={() => setSelectedSize(active ? null : s.size)}
                                            className={`rounded-xl border px-2 py-2.5 text-center transition ${
                                                active ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white hover:border-gray-900'
                                            } ${habis ? 'cursor-not-allowed border-gray-200 bg-gray-100 opacity-50 hover:border-gray-200' : ''}`}
                                        >
                                            <span className={`block font-semibold ${habis ? 'text-gray-400 line-through' : ''}`}>{s.size}</span>
                                            <span className={`text-[10px] ${active ? 'text-gray-300' : sisa ? 'font-medium text-orange-600' : 'text-gray-500'}`}>
                                                {habis ? 'habis' : sisa ? `sisa ${s.stock}` : `stok ${s.stock}`}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            {selectedStock > 0 && selectedStock <= 2 && <p className="mt-2 text-sm text-orange-600">Tinggal {selectedStock} lagi untuk ukuran ini — segera pesan.</p>}
                        </div>

                        <div className="hidden flex-col gap-3 sm:flex-row md:flex">
                            <a href={waHref} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-4 font-semibold text-white transition hover:bg-[#1fb857]">
                                <WhatsAppIcon /> Pesan via WhatsApp
                            </a>
                            <button onClick={() => navigate(`/chat?product=${product.slug}`)} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1A1A1A] py-4 font-semibold text-white transition hover:bg-black">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px]">E</span> Tanya Elle soal ukuran
                            </button>
                        </div>
                        {!selectedSize && sizes.some((s) => s.stock > 0) && <p className="mt-3 hidden text-xs text-gray-500 md:block">Tip: pilih ukuran dulu agar pesan WhatsApp otomatis berisi pilihan Anda.</p>}

                        <div className="mt-8 divide-y divide-gray-200 border-y border-gray-200">
                            {(materialName || care) && (
                                <Accordion title="Bahan & perawatan" open={openSection === 'bahan'} onToggle={() => setOpenSection(openSection === 'bahan' ? null : 'bahan')}>
                                    {materialName && <p className="font-medium text-gray-900">{materialName}</p>}
                                    {materialDesc && <p className="mt-1">{materialDesc}</p>}
                                    {care && <p className="mt-3"><span className="font-medium text-gray-900">Perawatan:</span> {care}</p>}
                                </Accordion>
                            )}
                            {chart?.rows?.length > 0 && (
                                <Accordion title={`Size chart (${chart.unit || 'cm'})`} open={openSection === 'size'} onToggle={() => setOpenSection(openSection === 'size' ? null : 'size')}>
                                    <div className="overflow-x-auto rounded-xl ring-1 ring-gray-200">
                                        <table className="w-full text-center text-sm">
                                            <thead className="bg-[#F1EFEA] text-xs text-gray-600 uppercase">
                                                <tr><th className="px-3 py-2">Ukuran</th><th className="px-3 py-2">Lebar dada</th><th className="px-3 py-2">Panjang</th><th className="px-3 py-2">Rekomendasi</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 bg-white">
                                                {chart.rows.map((r) => (
                                                    <tr key={r.id} className={selectedSize === r.size ? 'bg-amber-50' : ''}>
                                                        <td className="px-3 py-2 font-semibold">{r.size}</td>
                                                        <td className="px-3 py-2">{r.chest_width ?? '-'}</td>
                                                        <td className="px-3 py-2">{r.length ?? '-'}</td>
                                                        <td className="px-3 py-2 text-gray-600">{r.recommendation ?? '-'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <p className="mt-2 text-xs text-gray-500">Masih ragu? Tanya Elle dengan tinggi & berat badan Anda untuk rekomendasi ukuran.</p>
                                </Accordion>
                            )}
                            <Accordion title="Pemesanan & pengiriman" open={openSection === 'order'} onToggle={() => setOpenSection(openSection === 'order' ? null : 'order')}>
                                <p>Pemesanan dilayani admin via WhatsApp{storeInfo?.hours ? ` (${storeInfo.hours})` : ''}. Info lengkap pengiriman dan penukaran ada di <Link to="/info-toko" className="font-medium text-gray-900 underline underline-offset-2">Info Toko</Link>.</p>
                            </Accordion>
                        </div>
                    </div>
                </div>

                {(related === null || related.length > 0) && (
                    <section className="mt-16">
                        <div className="mb-5 flex items-end justify-between">
                            <h2 className="text-xl font-bold md:text-2xl">Produk serupa</h2>
                            <Link to={`/?kategori=${product.category?.slug}`} className="text-sm text-gray-500 hover:text-gray-900">Lihat semua →</Link>
                        </div>
                        <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
                            {related === null ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />) : related.map((p) => <ProductCard key={p.id} product={p} />)}
                        </div>
                    </section>
                )}
            </main>

            <Footer />

            {/* Bar aksi mobile */}
            <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-gray-200 bg-white/95 p-3 backdrop-blur md:hidden">
                <button onClick={() => navigate(`/chat?product=${product.slug}`)} className="flex items-center justify-center gap-2 rounded-xl bg-[#1A1A1A] px-4 py-3.5 text-sm font-semibold text-white" aria-label="Tanya Elle">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px]">E</span> Tanya
                </button>
                <a href={waHref} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3.5 text-sm font-semibold text-white">
                    <WhatsAppIcon /> Pesan{selectedSize ? ` (${selectedSize})` : ''} via WhatsApp
                </a>
            </div>
        </div>
    );
}

function Accordion({ title, open, onToggle, children }) {
    return (
        <div>
            <button onClick={onToggle} className="flex w-full items-center justify-between py-4 text-left font-semibold text-gray-900">
                {title}
                <span className={`text-xl leading-none text-gray-400 transition ${open ? 'rotate-45' : ''}`}>+</span>
            </button>
            {open && <div className="pb-5 text-sm leading-relaxed text-gray-600">{children}</div>}
        </div>
    );
}

function WhatsAppIcon() {
    return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.44-9.44 9.44Zm8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.33 11.33 0 0 0 5.37 1.37h.01c6.26 0 11.36-5.1 11.36-11.37 0-3.03-1.18-5.89-3.33-8.04Z" />
        </svg>
    );
}

function DetailSkeleton() {
    return (
        <div>
            <Navbar variant="simple" />
            <main className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 pt-14 md:grid-cols-2 md:px-8 lg:gap-14">
                <div className="aspect-[4/5] animate-pulse rounded-3xl bg-gray-200/70" />
                <div className="space-y-4">
                    <div className="h-3 w-1/4 animate-pulse rounded bg-gray-200" />
                    <div className="h-9 w-3/4 animate-pulse rounded bg-gray-200" />
                    <div className="h-7 w-1/3 animate-pulse rounded bg-gray-200" />
                    <div className="h-20 animate-pulse rounded bg-gray-200/70" />
                    <div className="grid grid-cols-5 gap-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-gray-200/70" />)}</div>
                </div>
            </main>
        </div>
    );
}

function uniqueColors(variants) {
    const map = new Map();
    for (const v of variants) {
        if (!v.is_active) continue;
        const name = v.color_name || null;
        if (!name) continue;
        if (!map.has(name)) map.set(name, { name, hex: v.color_hex || null });
    }
    return [...map.values()];
}

function sizeRank(size) {
    const i = SIZE_ORDER.indexOf(size);
    return i === -1 ? 99 : i;
}
