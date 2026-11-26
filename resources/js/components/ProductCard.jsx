import { Link } from 'react-router-dom';
import { formatRupiah, stockBadge } from '../lib/format';
import ProductPlaceholder from './ProductPlaceholder';

export default function ProductCard({ product }) {
    const totalStock = product.total_stock ?? (product.variants || []).reduce((sum, v) => sum + (v.stock || 0), 0);
    const badge = stockBadge(totalStock);
    const image = (product.images || []).find((i) => i.is_primary) || (product.images || [])[0];
    const categoryName = product.category?.name || '';
    const soldOut = totalStock <= 0;

    return (
        <Link to={`/produk/${product.slug}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/[0.03] transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#e8e6df]">
                {image ? (
                    <img src={image.url} alt={image.alt || product.name} className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${soldOut ? 'opacity-60 grayscale' : ''}`} loading="lazy" />
                ) : (
                    <ProductPlaceholder className="transition duration-500 group-hover:scale-105" />
                )}
                <div className="absolute top-3 left-3 flex gap-1.5">
                    {product.is_featured && <span className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase">Unggulan</span>}
                </div>
                <span className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur ${badge.cls}`}>{badge.label}</span>
            </div>
            <div className="p-4">
                <p className="mb-1 text-[11px] tracking-wider text-gray-500 uppercase">{categoryName}</p>
                <h3 className="line-clamp-1 font-semibold text-gray-900">{product.name}</h3>
                <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="font-bold">{formatRupiah(product.price)}</p>
                    <span className="text-xs font-medium text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-gray-900">Lihat →</span>
                </div>
            </div>
        </Link>
    );
}

export function ProductCardSkeleton() {
    return (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="aspect-[4/5] animate-pulse bg-gray-200/70" />
            <div className="space-y-2 p-4">
                <div className="h-2.5 w-1/3 animate-pulse rounded bg-gray-100" />
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-gray-100" />
                <div className="h-3.5 w-1/4 animate-pulse rounded bg-gray-100" />
            </div>
        </div>
    );
}
