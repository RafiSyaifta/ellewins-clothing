# Ellewins Clothing

Katalog online toko pakaian **Ellewins** dengan asisten fashion AI bernama **Elle**, plus admin panel untuk mengelola seluruh isi toko.

Pelanggan bisa melihat harga, stok per warna & ukuran, bahan, dan size chart tanpa menunggu balasan chat. Bila masih ragu, mereka bisa bertanya ke Elle; pertanyaan yang tidak bisa dijawab AI otomatis diteruskan ke admin.

---

## Daftar isi

1. [Fitur](#fitur)
2. [Teknologi](#teknologi)
3. [Persyaratan](#persyaratan)
4. [Instalasi langkah demi langkah](#instalasi-langkah-demi-langkah)
5. [Menjalankan aplikasi](#menjalankan-aplikasi)
6. [Masuk ke admin panel](#masuk-ke-admin-panel)
7. [Panduan pemakaian admin](#panduan-pemakaian-admin)
8. [Mengaktifkan asisten AI (DeepSeek)](#mengaktifkan-asisten-ai-deepseek)
9. [Menjalankan test](#menjalankan-test)
10. [Build untuk produksi](#build-untuk-produksi)
11. [Struktur proyek](#struktur-proyek)
12. [Ringkasan API](#ringkasan-api)
13. [Troubleshooting](#troubleshooting)

---

## Fitur

### Untuk pelanggan
- **Katalog** dengan pencarian, filter kategori, label stok (tersedia / sisa sedikit / habis), dan produk unggulan.
- **Detail produk**: galeri foto, pilihan warna & ukuran dengan stok real-time, bahan & perawatan, size chart, dan produk serupa.
- **Pesan via WhatsApp** — pesan otomatis berisi nama produk, harga, warna, dan ukuran yang dipilih.
- **Tanya Elle** — chat dengan asisten AI yang menjawab berdasarkan data katalog & kebijakan toko. Bisa minta dihubungkan ke admin, dan balasan admin muncul langsung di chat.
- Halaman **Size Chart** dan **Info Toko** (kontak, jam buka, kebijakan, FAQ).
- Tampilan responsif untuk HP dan desktop.

### Untuk admin
- **Dasbor**: jumlah percakapan, persentase dijawab AI, yang dialihkan ke admin, umpan balik positif, dan sebaran kategori pertanyaan.
- **CRUD lengkap**: Produk (termasuk upload foto), Kategori, Stok & Varian, Size Chart, Bahan, Knowledge Base (FAQ, kebijakan, panduan gaya), Info Toko.
- **Log Percakapan**: baca riwayat chat, ambil alih, balas pelanggan, dan tutup percakapan.
- **Umpan Balik**: rekap penilaian 👍/👎 dari pelanggan.
- **Akun Admin**: tambah, edit, hapus akun admin, dan ganti password.

---

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Backend | Laravel 13, PHP 8.3, Laravel Sanctum (token API admin) |
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite 8 |
| Database | MySQL / MariaDB atau SQLite |
| AI | DeepSeek API (format kompatibel OpenAI) |
| Test | PHPUnit 12 |

Laravel melayani API (`/api/v1/...`) dan satu halaman shell; seluruh tampilan adalah aplikasi React (SPA).

---

## Persyaratan

Pastikan sudah terpasang:

- **PHP 8.3** atau lebih baru, dengan ekstensi `pdo_mysql` (atau `pdo_sqlite`), `mbstring`, `openssl`, `fileinfo`, dan `gd` (untuk upload foto)
- **Composer** 2.x
- **Node.js** 20 atau lebih baru beserta **npm**
- **MySQL / MariaDB** (opsional — bisa pakai SQLite)
- **Git**

> 💡 Pengguna Windows paling mudah memakai [Laragon](https://laragon.org/), yang sudah menyertakan PHP, MySQL, Composer, dan Node.js.

Cek versi:

```bash
php -v
composer -V
node -v
npm -v
```

---

## Instalasi langkah demi langkah

### 1. Clone repository

```bash
git clone https://github.com/<username-anda>/ellewins.git
cd ellewins
```

### 2. Install dependensi PHP

```bash
composer install
```

### 3. Siapkan file `.env`

```bash
cp .env.example .env
php artisan key:generate
```

> Di PowerShell Windows gunakan `copy .env.example .env`.

### 4. Atur database

**Pilihan A — MySQL (disarankan)**

Buat database kosong bernama `ellewins` (lewat phpMyAdmin, HeidiSQL, atau perintah `CREATE DATABASE ellewins;`), lalu ubah bagian database di `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ellewins
DB_USERNAME=root
DB_PASSWORD=
```

**Pilihan B — SQLite (tanpa server database)**

Biarkan `DB_CONNECTION=sqlite` di `.env`, lalu buat file database-nya:

```bash
touch database/database.sqlite
```

> Di PowerShell: `New-Item database/database.sqlite -ItemType File`

### 5. Buat tabel & isi data contoh

```bash
php artisan migrate --seed
```

Perintah ini membuat semua tabel lalu mengisi data contoh: kategori, bahan, produk beserta varian stok, size chart, knowledge base, info toko, dan **akun admin**.

### 6. Hubungkan folder upload foto

```bash
php artisan storage:link
```

Tanpa langkah ini, foto produk yang diupload dari admin tidak akan tampil.

### 7. Install dependensi frontend

```bash
npm install
```

### 8. (Opsional) Isi API key DeepSeek

Lihat bagian [Mengaktifkan asisten AI](#mengaktifkan-asisten-ai-deepseek). Aplikasi tetap bisa dijalankan tanpa API key, tetapi Elle tidak bisa menjawab dengan AI.

---

## Menjalankan aplikasi

Cara paling mudah — satu perintah untuk menjalankan server Laravel, Vite, dan queue sekaligus:

```bash
composer run dev
```

Atau jalankan manual di **dua terminal terpisah**:

```bash
# Terminal 1 — server Laravel
php artisan serve
```

```bash
# Terminal 2 — Vite (hot reload untuk React)
npm run dev
```

Buka **http://localhost:8000** di browser.

| Halaman | URL |
| --- | --- |
| Katalog | http://localhost:8000/ |
| Size Chart | http://localhost:8000/size-chart |
| Info Toko | http://localhost:8000/info-toko |
| Chat dengan Elle | http://localhost:8000/chat |
| Admin panel | http://localhost:8000/admin/login |

---

## Masuk ke admin panel

Seeder membuat satu akun admin bawaan:

| Email | Password |
| --- | --- |
| `admin@ellewins.test` | `password` |

> ⚠️ **Segera ganti password ini** lewat menu **Pengaturan → Akun Admin** setelah login pertama, terutama sebelum aplikasi dipakai online.

Membuat admin baru lewat terminal (opsional):

```bash
php artisan tinker --execute 'App\Models\User::create(["name" => "Nama Admin", "email" => "admin2@ellewins.test", "password" => "password-kuat", "is_admin" => true]);'
```

---

## Panduan pemakaian admin

### Menambah produk baru
1. Buka **Katalog → Produk**, klik **+ Tambah Produk**.
2. Isi nama, kategori, bahan, harga, dan status (**Aktif** agar tampil di katalog).
3. Klik **Simpan & Lanjut ke Foto**, lalu klik **Tambah foto** untuk mengupload satu atau beberapa foto. Arahkan kursor ke foto lalu klik **Jadikan utama** untuk memilih foto sampul.
4. Buka **Stok & Varian**, pilih produknya, lalu **+ Tambah Varian** untuk setiap kombinasi warna & ukuran beserta jumlah stoknya.

### Mengubah stok dengan cepat
Di **Stok & Varian**, pilih produk lalu klik tombol **−** / **+** atau ketik angka langsung di kolom stok. Perubahan tersimpan otomatis.

### Mengatur kategori
Di **Katalog → Kategori** Anda bisa menambah, mengubah urutan tampil, atau menyembunyikan kategori. Kategori yang masih dipakai produk tidak bisa dihapus — pindahkan produknya dulu.

### Melatih jawaban Elle
Elle menjawab berdasarkan **Knowledge Base**, data produk, size chart, bahan, dan **Info Toko**. Untuk menambah pengetahuan Elle:
1. Buka **Knowledge Base → FAQ & Kebijakan** atau **Panduan Gaya**.
2. Klik **+ Tambah Artikel**, isi judul/pertanyaan dan jawaban yang jelas.
3. Pastikan sakelar **Aktif** menyala. Artikel nonaktif tidak dipakai Elle.

### Membalas pelanggan yang dialihkan ke admin
1. Dasbor menampilkan pengingat kuning bila ada percakapan yang **menunggu admin**.
2. Buka **Asisten AI → Log Percakapan**, pilih filter **Menunggu**.
3. Pilih percakapan, ketik balasan, lalu tekan **Enter**. Balasan langsung muncul di layar chat pelanggan.
4. Klik **Tutup** bila urusannya selesai.

### Mengelola akun admin
Buka **Pengaturan → Akun Admin**. Anda tidak bisa menghapus akun sendiri, dan sistem selalu menyisakan minimal satu admin. Bila password admin lain diganti, sesi login admin tersebut otomatis dikeluarkan.

---

## Mengaktifkan asisten AI (DeepSeek)

1. Daftar dan buat API key di [platform.deepseek.com](https://platform.deepseek.com/).
2. Isi di file `.env`:

   ```env
   DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx
   DEEPSEEK_MODEL=deepseek-chat
   ```

3. Muat ulang konfigurasi:

   ```bash
   php artisan config:clear
   ```

> 🔒 Jangan pernah meng-commit file `.env` atau menaruh API key di kode. File `.env` sudah otomatis diabaikan oleh Git.

Pengaturan lain yang tersedia: `DEEPSEEK_MAX_TOKENS`, `DEEPSEEK_TEMPERATURE`, dan `DEEPSEEK_TIMEOUT` (detik).

---

## Menjalankan test

```bash
php artisan test
```

Test memakai database SQLite di memori, jadi tidak menyentuh data Anda. Test mencakup login admin, kelola akun admin, CRUD kategori & produk, upload foto produk, dan API kategori publik.

Menjalankan satu file test saja:

```bash
php artisan test tests/Feature/Admin/AdminUserManagementTest.php
```

Merapikan format kode PHP:

```bash
vendor/bin/pint
```

---

## Build untuk produksi

```bash
composer install --no-dev --optimize-autoloader
npm ci
npm run build
php artisan migrate --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

Hal penting di `.env` produksi:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://domain-anda.com
```

> Hapus file `public/hot` bila ada. File itu dibuat oleh `npm run dev` dan membuat Laravel mencari aset dari server Vite, bukan dari hasil build.

---

## Struktur proyek

```
app/
├── Http/Controllers/
│   ├── Admin/          # Controller API admin (CRUD, dasbor, akun admin)
│   └── Api/            # Controller API publik (katalog, chat)
├── Http/Requests/      # Validasi input
├── Http/Resources/     # Format respons JSON
├── Models/             # Product, Category, ProductVariant, ChatSession, dll.
└── Services/
    ├── Ai/             # Klien DeepSeek, asisten Elle, pencarian knowledge base
    ├── CatalogService.php
    └── ChatService.php
database/
├── migrations/
├── factories/
└── seeders/DatabaseSeeder.php   # Data contoh + akun admin
resources/js/
├── app.jsx             # Entry point & daftar route React
├── components/         # Navbar, Footer, ProductCard, komponen UI admin
├── lib/                # Helper API, format Rupiah, markdown
└── pages/
    ├── Catalog.jsx, ProductDetail.jsx, Chat.jsx, SizeChart.jsx, InfoToko.jsx
    └── admin/          # Semua halaman admin panel
routes/
├── api.php             # Semua endpoint /api/v1
└── web.php             # Shell SPA
tests/Feature/          # Feature test
```

---

## Ringkasan API

Semua endpoint berawalan `/api/v1`.

**Publik**

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/products`, `/products/{slug}` | Daftar & detail produk |
| GET | `/categories`, `/materials`, `/size-charts` | Data katalog |
| GET | `/knowledge-base`, `/store-info` | FAQ, kebijakan, info toko |
| POST | `/chat/sessions` | Mulai sesi chat |
| POST | `/chat/sessions/{uuid}/messages` | Kirim pesan ke Elle |
| POST | `/chat/sessions/{uuid}/handoff` | Minta dihubungkan ke admin |
| POST | `/chat/sessions/{uuid}/feedback` | Beri penilaian 👍/👎 |

**Admin** (header `Authorization: Bearer <token>`)

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| POST | `/admin/login`, `/admin/logout` | Login / logout, menghasilkan token |
| GET | `/admin/dashboard` | Statistik dasbor |
| CRUD | `/admin/products`, `/admin/categories`, `/admin/materials`, `/admin/size-charts`, `/admin/knowledge-base`, `/admin/users` | Kelola data |
| CRUD | `/admin/products/{id}/variants`, `/admin/products/{id}/images` | Varian stok & foto |
| GET/PUT | `/admin/settings` | Info toko |
| GET/PATCH | `/admin/chat/sessions/{uuid}` | Log percakapan |
| POST | `/admin/chat/sessions/{uuid}/reply` | Balas sebagai admin |

Lihat semua route: `php artisan route:list --path=api`.

---

## Troubleshooting

**`Unable to locate file in Vite manifest`**
Jalankan `npm run dev` (saat pengembangan) atau `npm run build`.

**Halaman putih / blank setelah banyak mengubah file**
Hentikan `npm run dev` (Ctrl+C) lalu jalankan lagi, kemudian refresh browser.

**Foto produk tidak muncul**
Jalankan `php artisan storage:link` dan pastikan `APP_URL` di `.env` sesuai alamat yang Anda buka (mis. `http://localhost:8000`).

**`SQLSTATE[HY000] [2002]` / tidak bisa konek database**
Pastikan MySQL sudah berjalan dan data `DB_*` di `.env` benar, lalu jalankan `php artisan config:clear`.

**Elle selalu menjawab "ada kendala teknis"**
Periksa `DEEPSEEK_API_KEY` di `.env`, saldo akun DeepSeek, lalu lihat log di `storage/logs/laravel.log`.

**Login admin: "Terlalu banyak percobaan"**
Login dibatasi 5 kali per menit. Tunggu satu menit lalu coba lagi.

---

## Lisensi

Proyek ini dibangun di atas framework [Laravel](https://laravel.com) yang berlisensi [MIT](https://opensource.org/licenses/MIT).
