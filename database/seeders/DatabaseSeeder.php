<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\ChatSession;
use App\Models\KnowledgeArticle;
use App\Models\Material;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Setting;
use App\Models\SizeChart;
use App\Models\SizeChartRow;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     *
     * Data contoh mengikuti prototype Ellewins. Semua konten bisa diubah via Admin.
     */
    public function run(): void
    {
        // ===== Admin =====
        User::query()->updateOrCreate(
            ['email' => 'admin@ellewins.test'],
            ['name' => 'Admin Ellewins', 'password' => Hash::make('password'), 'is_admin' => true],
        );

        // ===== Kategori =====
        $categoryData = [
            ['name' => 'Kemeja', 'sort_order' => 1],
            ['name' => 'Dress', 'sort_order' => 2],
            ['name' => 'Outer', 'sort_order' => 3],
            ['name' => 'Celana', 'sort_order' => 4],
            ['name' => 'Kaos', 'sort_order' => 5],
        ];

        $categories = [];
        foreach ($categoryData as $data) {
            $categories[$data['name']] = Category::query()->updateOrCreate(
                ['slug' => Str::slug($data['name'])],
                ['name' => $data['name'], 'sort_order' => $data['sort_order'], 'is_active' => true],
            );
        }

        // ===== Bahan =====
        $linenRayon = Material::query()->updateOrCreate(
            ['slug' => 'linen-rayon'],
            [
                'name' => 'Linen-rayon',
                'description' => 'Ringan, menyerap keringat, adem untuk acara siang/outdoor.',
                'care_instructions' => 'Cuci tangan atau mesin mode lembut, jangan diperas kuat, setrika suhu sedang.',
                'is_active' => true,
            ],
        );

        $katun = Material::query()->updateOrCreate(
            ['slug' => 'katun-combed'],
            ['name' => 'Katun Combed', 'description' => 'Halus, lembut di kulit, adem.', 'care_instructions' => 'Cuci mesin mode normal, warna dipisah, jangan pakai pemutih.', 'is_active' => true],
        );

        // ===== Produk (mengikuti prototype) =====
        $products = [
            [
                'name' => 'Kemeja Linen Putih',
                'category' => 'Kemeja',
                'material' => $linenRayon,
                'price' => 189000,
                'description' => 'Kemeja linen putih yang ringan dan adem, cocok untuk acara siang, kerja, atau outfit kondangan.',
                'care_instructions' => null,
                'is_featured' => true,
                'colors' => [['Putih', '#FFFFFF'], ['Sage', '#96a58a'], ['Hitam', '#1b2430']],
                'sizes' => ['S' => 4, 'M' => 6, 'L' => 3, 'XL' => 1, 'XXL' => 0],
                'size_chart' => true,
            ],
            [
                'name' => 'Dress Linen Sage',
                'category' => 'Dress',
                'material' => $linenRayon,
                'price' => 249000,
                'description' => 'Dress linen warna sage yang rileks dan nyaman, cocok untuk kondangan siang atau jalan-jalan.',
                'is_featured' => true,
                'colors' => [['Sage', '#96a58a'], ['Putih', '#FFFFFF']],
                'sizes' => ['S' => 3, 'M' => 5, 'L' => 4, 'XL' => 2, 'XXL' => 1],
            ],
            [
                'name' => 'Jaket Track Hitam',
                'category' => 'Outer',
                'material' => $katun,
                'price' => 210000,
                'description' => 'Jaket track hitam ringan untuk outer sehari-hari.',
                'colors' => [['Hitam', '#1a1a1a']],
                'sizes' => ['S' => 1, 'M' => 1, 'L' => 0, 'XL' => 0], // "Sisa 2" total di prototype
            ],
            [
                'name' => 'Kaos Basic Hitam',
                'category' => 'Kaos',
                'material' => $katun,
                'price' => 35000,
                'description' => 'Kaos basic hitam polos, bahan katun adem.',
                'colors' => [['Hitam', '#1a1a1a']],
                'sizes' => ['S' => 10, 'M' => 12, 'L' => 8, 'XL' => 6, 'XXL' => 4],
            ],
            [
                'name' => 'Celana Kulot Hitam',
                'category' => 'Celana',
                'material' => $katun,
                'price' => 159000,
                'description' => 'Celana kulot hitam berpotongan longgar.',
                'colors' => [['Hitam', '#1a1a1a']],
                'sizes' => ['S' => 3, 'M' => 4, 'L' => 3, 'XL' => 2, 'XXL' => 1],
            ],
            [
                'name' => 'Celana Chino Sage',
                'category' => 'Celana',
                'material' => $katun,
                'price' => 175000,
                'description' => 'Celana chino warna sage, rapi untuk kerja atau kampus.',
                'colors' => [['Sage', '#96a58a']],
                'sizes' => ['S' => 2, 'M' => 3, 'L' => 3, 'XL' => 2, 'XXL' => 1],
            ],
        ];

        // Jaket Track Hitam di prototype total "Sisa 2"
        $products[2]['sizes'] = ['S' => 1, 'M' => 1, 'L' => 0, 'XL' => 0];

        foreach ($products as $data) {
            $product = Product::query()->updateOrCreate(
                ['slug' => Str::slug($data['name'])],
                [
                    'category_id' => $categories[$data['category']]->id,
                    'material_id' => $data['material']->id,
                    'name' => $data['name'],
                    'description' => $data['description'],
                    'care_instructions' => $data['care_instructions'] ?? null,
                    'price' => $data['price'],
                    'status' => 'active',
                    'is_featured' => $data['is_featured'] ?? false,
                ],
            );

            // Reset varian lalu isi ulang.
            $product->variants()->delete();

            foreach ($data['colors'] as [$colorName, $colorHex]) {
                foreach ($data['sizes'] as $size => $stock) {
                    ProductVariant::query()->create([
                        'product_id' => $product->id,
                        'color_name' => $colorName,
                        'color_hex' => $colorHex,
                        'size' => $size,
                        // Stok diberikan pada warna pertama; warna lain minim nol -> buat realistis.
                        'stock' => $colorName === $data['colors'][0][0] ? $stock : 0,
                        'sku' => Str::upper(Str::slug($data['name']).'-'.Str::slug($colorName).'-'.$size),
                        'is_active' => true,
                    ]);
                }
            }

            // Beri stok pada warna lain sedikit agar variasi warna bisa dicoba.
            if (count($data['colors']) > 1) {
                $otherColors = array_slice($data['colors'], 1);
                foreach ($otherColors as [$colorName, $colorHex]) {
                    foreach ($data['sizes'] as $size => $stock) {
                        ProductVariant::query()
                            ->where('product_id', $product->id)
                            ->where('color_name', $colorName)
                            ->where('size', $size)
                            ->update(['stock' => max(0, intdiv($stock, 2))]);
                    }
                }
            }

            // Size chart khusus produk Kemeja Linen Putih (mengikuti prototype).
            if (! empty($data['size_chart'])) {
                $chart = SizeChart::query()->updateOrCreate(
                    ['product_id' => $product->id],
                    ['name' => 'Size Chart '.$product->name, 'category_id' => $product->category_id, 'unit' => 'cm'],
                );
                $chart->rows()->delete();
                $rows = [
                    ['S', 96, 70, 'TB 155-163, BB 45-55', 1],
                    ['M', 102, 72, 'TB 160-168, BB 52-62', 2],
                    ['L', 108, 74, 'TB 166-174, BB 60-70', 3],
                    ['XL', 114, 76, 'TB 172-180, BB 68-80', 4],
                ];
                foreach ($rows as [$size, $chest, $length, $recommendation, $order]) {
                    SizeChartRow::query()->create([
                        'size_chart_id' => $chart->id, 'size' => $size, 'chest_width' => $chest, 'length' => $length,
                        'recommendation' => $recommendation, 'sort_order' => $order,
                    ]);
                }
            }
        }

        // Size chart umum kategori Kemeja.
        $kemejaChart = SizeChart::query()->updateOrCreate(
            ['category_id' => $categories['Kemeja']->id, 'name' => 'Size Chart Kemeja', 'product_id' => null],
            ['unit' => 'cm'],
        );
        $kemejaChart->rows()->delete();
        $rows = [
            ['S', 96, 70, 'TB 155-163, BB 45-55', 1],
            ['M', 102, 72, 'TB 160-168, BB 52-62', 2],
            ['L', 108, 74, 'TB 166-174, BB 60-70', 3],
            ['XL', 114, 76, 'TB 172-180, BB 68-80', 4],
        ];
        foreach ($rows as [$size, $chest, $length, $recommendation, $order]) {
            SizeChartRow::query()->create([
                'size_chart_id' => $kemejaChart->id, 'size' => $size, 'chest_width' => $chest, 'length' => $length,
                'recommendation' => $recommendation, 'sort_order' => $order,
            ]);
        }

        // ===== Info toko (Settings) — data contoh, ubah via Admin =====
        $storeSettings = [
            'store_name' => 'Ellewins Clothing',
            'tagline' => 'Katalog lengkap dalam satu halaman.',
            'whatsapp_number' => '6281234567890',
            'whatsapp_url' => 'https://wa.me/6281234567890',
            'address' => 'Jl. Contoh No. 1',
            'city' => 'Bandung',
            'hours' => 'Senin-Sabtu 10.00-20.00, Minggu 11.00-18.00',
            'email' => 'halo@ellewins.example',
            'instagram' => '@ellewins',
            'currency' => 'IDR',
        ];
        foreach ($storeSettings as $key => $value) {
            Setting::set($key, $value, 'store');
        }

        // ===== Knowledge Base =====
        $articles = [
            // FAQ
            ['Cara memilih ukuran', 'faq', 'Ukuran', 'Cek size chart per kategori. Bila ragu antara dua ukuran, ambil ukuran yang lebih besar. Beri tinggi (TB) & berat (BB) ke Elle untuk rekomendasi.', 1],
            ['Bagaimana cara mencuci produk?', 'faq', 'Perawatan', 'Ikuti label bahan. Umumnya cuci mesin mode lembut, jangan pakai pemutih, jangan diperas kuat, setrika suhu sedang. Lihat kolom Bahan & Perawatan tiap produk.', 2],
            ['Apakah bisa tukar ukuran?', 'faq', 'Pengembalian', 'Bisa, selama tag belum dilepas, belum dipakai, dan dalam 7 hari. Hubungi admin via WhatsApp.', 3],
            ['Apakah ada diskon atau promo?', 'faq', 'Harga', 'Promo berubah. Harga yang tampil di katalog adalah harga resmi; konfirmasi promo terbaru ke admin.', 4],
            // Kebijakan
            ['Kebijakan pengiriman', 'policy', 'Pengiriman', 'Pengiriman ke seluruh Indonesia. Ongkir dihitung saat checkout berdasarkan lokasi & berat. Estimasi 2-5 hari kerja untuk Jawa, 3-7 hari untuk luar Jawa.', 1],
            ['Kebijakan pembayaran', 'policy', 'Pembayaran', 'Pembayaran diproses admin. Detail rekening/virtual account akan disampaikan admin saat pemesanan. Pesanan dikonfirmasi setelah pembayaran diverifikasi.', 2],
            ['Kebijakan pengembalian & retur', 'policy', 'Pengembalian', 'Retur diterima 7 hari sejak barang diterima bila barang cacat/rusak atau salah kirim. Barang harus dalam kondisi baru & tag masih ada.', 3],
            // Panduan gaya
            ['Tips outfit kondangan outdoor', 'style_guide', 'Kondangan', 'Untuk kondangan siang/outdoor pilih bahan adem seperti linen-rayon, warna terang. Kemeja Linen Putih & Dress Linen Sage cocok dipadukan sandal atau sepatu.', 1],
            ['Tips outfit kerja/kampus', 'style_guide', 'Kerja', 'Untuk kerja/kampus pilih warna netral (putih, hitam, sage), bahan rapi. Celana Chino + Kemeja Linen + Kaos Basic Hitam di bawahnya adalah kombinasi aman.', 2],
            ['Panduan padu warna', 'style_guide', 'Gaya', 'Mulai dari warna netral (putih, hitam, sage). Satu elemen berani cukup. Linen cocok padu dengan warna dasar.', 3],
            // Info toko
            ['Jam buka & lokasi', 'store_info', 'Toko', 'Toko buka Senin-Sabtu 10.00-20.00, Minggu 11.00-18.00. Pemesanan online 24 jam lewat katalog; admin membalas pada jam kerja.', 1],
            ['Cara pemesanan', 'store_info', 'Pemesanan', 'Pilih produk, lalu "Pesan via WhatsApp" atau tanya Elle. Admin akan konfirmasi ketersediaan, ongkir, dan pembayaran.', 2],
        ];

        foreach ($articles as [$title, $type, $category, $content, $order]) {
            KnowledgeArticle::query()->updateOrCreate(
                ['slug' => Str::slug($title)],
                ['title' => $title, 'type' => $type, 'category' => $category, 'content' => $content, 'is_active' => true, 'sort_order' => $order],
            );
        }
    }
}
