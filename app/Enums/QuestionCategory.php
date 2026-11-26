<?php

namespace App\Enums;

/**
 * Taksonomi kategori pertanyaan pelanggan (K1..K8), mengikuti prototype admin.
 */
enum QuestionCategory: string
{
    case Katalog = 'K1';
    case Stok = 'K2';
    case Harga = 'K3';
    case Ukuran = 'K4';
    case Bahan = 'K5';
    case KonsultasiGaya = 'K6';
    case InfoToko = 'K7';
    case Transaksi = 'K8';

    public function label(): string
    {
        return match ($this) {
            self::Katalog => 'Katalog',
            self::Stok => 'Stok',
            self::Harga => 'Harga',
            self::Ukuran => 'Ukuran',
            self::Bahan => 'Bahan & Perawatan',
            self::KonsultasiGaya => 'Konsultasi Gaya',
            self::InfoToko => 'Info Toko',
            self::Transaksi => 'Transaksi',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Katalog => 'Pertanyaan produk apa saja yang tersedia / minta katalog.',
            self::Stok => 'Ketersediaan stok per ukuran/warna.',
            self::Harga => 'Harga, diskon, promo.',
            self::Ukuran => 'Size chart, rekomendasi ukuran, tinggi/berat.',
            self::Bahan => 'Jenis bahan, kualitas, perawatan/cuci.',
            self::KonsultasiGaya => 'Konsultasi outfit / panduan gaya.',
            self::InfoToko => 'Jam buka, lokasi, ongkir, kebijakan toko.',
            self::Transaksi => 'Pemesanan, pembayaran, status pesanan, resi, komplain — perlu admin.',
        };
    }

    /**
     * Klasifikasi heuristik sederhana (fallback bila AI tidak memberi kategori).
     */
    public static function classify(string $message): self
    {
        $text = mb_strtolower($message);

        $keywords = [
            self::Transaksi->value => ['pesanan', 'pesanan saya', 'order', 'resi', 'kirim', 'ongkir', 'pembayaran', 'bayar', 'refund', 'retur', 'komplain', 'belum sampai', 'status pesanan', 'invoice', 'tagihan'],
            self::Stok->value => ['ready', 'stok', 'stock', 'tersedia', 'habis', 'sisa', 'ada nggak', 'ada ga', 'ada gak', 'kosong', 'restock'],
            self::Ukuran->value => ['size', 'ukuran', 'size chart', 'tinggi', 'berat', 'tb ', 'bb ', 'kilo', 'cm', 'lebar dada', 'panjang', 'fitting', 'fit', 'cocok size'],
            self::Harga->value => ['harga', 'berapa', 'diskon', 'promo', 'murah', 'ongkir', 'gratis ongkir', 'voucher'],
            self::Bahan->value => ['bahan', 'linen', 'katun', 'rayon', 'sutra', 'kain', 'cuci', 'setrika', 'perawatan', 'wangi', 'menyusut', 'tipis', 'tebal'],
            self::KonsultasiGaya->value => ['outfit', 'gaya', 'kombinasi', 'kondangan', 'nikah', 'kerja', 'kuliah', 'acara', 'rekomendasi', 'styling', 'padu', 'pakai apa', 'cocok sama'],
            self::InfoToko->value => ['jam buka', 'jam tutup', 'lokasi', 'alamat', 'toko', 'store', 'rekening', 'wa', 'whatsapp', 'kontak', 'cs', 'garansi', 'kebijakan', 'tukar', 'mengembalikan'],
            self::Katalog->value => ['katalog', 'produk', 'lihat', 'ada apa', 'koleksi', 'model', 'warna', 'foto'],
        ];

        foreach ($keywords as $category => $terms) {
            foreach ($terms as $term) {
                if (str_contains($text, $term)) {
                    return self::from($category);
                }
            }
        }

        return self::Katalog;
    }

    /**
     * Apakah kategori ini perlu dialihkan ke admin manusia?
     */
    public function requiresHumanHandoff(): bool
    {
        return $this === self::Transaksi;
    }
}
