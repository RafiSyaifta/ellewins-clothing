export function formatRupiah(value) {
    const n = Number(value) || 0;
    return 'Rp' + n.toLocaleString('id-ID');
}

export function stockBadge(variantStockTotal) {
    if (variantStockTotal <= 0) return { label: 'Habis', cls: 'bg-gray-100 text-gray-500' };
    if (variantStockTotal <= 2) return { label: `Sisa ${variantStockTotal}`, cls: 'bg-yellow-100 text-yellow-700' };
    return { label: 'Stok tersedia', cls: 'bg-green-100 text-green-700' };
}
