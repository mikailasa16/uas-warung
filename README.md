# Warung POS

Aplikasi kasir & stok untuk warung kelontong. Berjalan di **Web, Android, dan iOS** (satu kode, Expo).

- `server/` : Node.js + Express + Prisma + **MySQL** (JWT + RBAC)
- `client/` : React Native (Expo Router) + React Native Web

## Akun pemilik awal
Tidak ada akun atau data demo bawaan. Sebelum setup, isi `INITIAL_ADMIN_USERNAME` dan
`INITIAL_ADMIN_PASSWORD` pada `server/.env` untuk membuat akun pemilik pertama. Semua
password awal minimal 12 karakter; `INITIAL_ADMIN_NAME` opsional (default: `Pemilik Warung`).
Untuk akun kasir, isi juga pasangan `INITIAL_OPERATOR_USERNAME` dan
`INITIAL_OPERATOR_PASSWORD`; `INITIAL_OPERATOR_NAME` opsional (default: `Kasir Warung`).
Akun kasir bersifat opsional, dan setiap pasangan username/password harus diisi bersama.

Contoh isi `server/.env` untuk lokal saja:
```dotenv
INITIAL_ADMIN_USERNAME=admin
INITIAL_ADMIN_PASSWORD=ContohAdmin!2026
INITIAL_ADMIN_NAME=Pemilik Warung
INITIAL_OPERATOR_USERNAME=kasir
INITIAL_OPERATOR_PASSWORD=ContohKasir!2026
INITIAL_OPERATOR_NAME=Kasir Warung
```

Masukkan nilai tersebut ke `server/.env` hanya untuk pengujian lokal. Untuk VPS, ganti
dengan username dan password unik milik pemilik warung/kasir; jangan commit kredensial ke Git.

## Cara menjalankan (Windows / PowerShell, dari folder ini)

### 1. Nyalakan MySQL
XAMPP -> klik **Start** pada MySQL. (Konfigurasi bawaan `server/.env`: user `root`, tanpa password.
Jika MySQL Anda memakai password, ubah `DATABASE_URL` di `server/.env`.)

### 2. Pasang dependensi (sekali saja)
```powershell
npm run install:all
```

### 3. Buat tabel dan akun pemilik awal
```powershell
npm run setup:db
```
Tabel database dibuat sesuai skema aplikasi, tetapi kategori, produk, supplier, pembelian,
dan transaksi tetap kosong. Akun admin dan kasir dibuat sesuai variabel awal yang diisi.
Setelah login, buat kategori terlebih dahulu. Barang awal bisa dimasukkan melalui menu
Pembelian; supplier boleh dikosongkan dan barang akan masuk setelah nota diterima.

> `db:push` dan `seed` tidak menghapus data yang sudah ada. Untuk instalasi warung baru,
> gunakan database kosong yang baru.

### 4. Jalankan (butuh 2 terminal)
```powershell
npm run server     # terminal 1 -> http://localhost:4000/api/health
npm run web        # terminal 2 -> buka http://localhost:8081
```
HP (Android/iOS): `npm start` atau `npm run mobile`, lalu scan QR dengan Expo Go (HP & laptop satu WiFi).
Izinkan Node.js di Windows Firewall (jaringan privat) agar HP bisa menjangkau server port 4000.

### Koneksi server
Aplikasi menggunakan server API dan database yang dikonfigurasi. Jika server tidak tersedia,
login akan menampilkan kegagalan koneksi dan tidak beralih ke data lokal/demo.

## Fitur
- Login JWT, tampilan & rute dibatasi per peran (kasir hanya melihat menu Kasir)
- Kategori & Produk: tambah/ubah/hapus, cari nama/barcode, filter kategori, badge stok menipis (< 5)
- Kasir: grid produk, cari, input/simulasi scan barcode, keranjang, bayar tunai + kembalian otomatis,
  stok berkurang otomatis, struk (cetak / simpan PDF)
- Pembelian & Supplier (khusus admin): data supplier, nota pembelian ke supplier (supplier opsional),
  tambah barang lama atau barang baru, harga beli bisa diisi manual per nota, status dipesan → diterima.
  Mencentang "Barang sudah datang" otomatis menambah stok, memperbarui harga pokok, dan membuat produk baru.
  Nota bisa dicetak / disimpan PDF.
- Dashboard: penjualan, modal, untung hari ini, jumlah transaksi, stok menipis, grafik 7 hari
- Laporan: filter harian/bulanan, ringkasan penjualan/modal/untung, untung per nota dan per barang,
  produk paling menguntungkan

## Untung (laba kotor)
- **Untung = penjualan − modal**, yaitu harga jual dikurangi harga beli barang yang terjual.
  Pembelian stok tidak dikurangkan lagi agar tidak terhitung dua kali.
- Harga beli disimpan per baris transaksi (`transaction_details.unit_cost`) saat checkout,
  sehingga mengubah harga beli produk tidak mengubah untung transaksi lama.
- Transaksi lama yang belum punya snapshot diisi dengan harga beli produk saat ini
  (sekali saja, aman diulang):

```powershell
npm --prefix server run db:push
npm --prefix server run backfill:cost
```


## Deploy ke AWS EC2 (ringkas)
- Salin `server/.env.example` menjadi `server/.env`; isi `DATABASE_URL` (RDS), `JWT_SECRET` acak, `CORS_ORIGINS` (URL web), `NODE_ENV=production`, serta variabel `INITIAL_ADMIN_*` dan `INITIAL_OPERATOR_*` dengan kredensial unik
- Set zona waktu server: `TZ=Asia/Jakarta`
- Jalankan `npm --prefix server run setup` pada database baru, lalu hapus password awal dari environment setelah akun dibuat
- Jalankan `npm --prefix server start` (disarankan pakai pm2 + nginx/HTTPS)
- Web: set `EXPO_PUBLIC_API_URL` lalu `npx expo export --platform web`

## Catatan versi Expo
`client/package.json` memakai Expo SDK 53. Jika versi Expo Go di HP Anda lebih baru dan menolak proyek,
jalankan di folder `client`: `npx expo install expo@latest --fix`. Versi web tidak terpengaruh.
