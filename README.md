# Praktikum 07 · Katalog Perpustakaan Kampus

**Aby Wahyudi** · 240104040190 · TI 24B  
Web Service Engineering · Muhayat, M.IT

[Laporan PDF](docs/Laporan_Praktikum07_240104040190_Aby_Wahyudi.pdf) · [Body respons API](docs/respons-api.md) · [Refleksi 19–28](docs/refleksi.md)

Pembaca mencari judul dan melihat ketersediaan buku. Admin juga dapat menambah buku dari halaman katalog. REST dan GraphQL mendukung perubahan serta penghapusan lewat API.

![Katalog admin dalam mode REST](docs/screenshots/05-admin-rest.png)

## Menjalankan proyek di Windows

Pengujian menggunakan Node.js 24.21.0, npm 11.16.0, OpenSSL 3.2.0, Express 5.3.0 dan GraphQL.js 16.15.0. Jalankan dari direktori proyek menggunakan PowerShell. Pada instalasi pertama, buat dua kata sandi lokal yang berbeda. Perintah ini menjaga berkas yang sudah ada.

```powershell
npm.cmd ci
node -e "const secret=()=>require('node:crypto').randomBytes(18).toString('hex');require('node:fs').writeFileSync('.env','ADMIN_PASSWORD='+secret()+'\nREADER_PASSWORD='+secret()+'\nPORT=3543\n',{flag:'wx'})"
New-Item -ItemType Directory -Force -Path certs | Out-Null
openssl req -x509 -newkey rsa:2048 -sha256 -days 7 -nodes -keyout certs/localhost.key -out certs/localhost.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
npm.cmd run docs
npm.cmd start
```

Sebagai alternatif, salin `.env.example` ke `.env` lalu isi dua kata sandi lokal, masing-masing 12–200 karakter. Untuk sesi berikutnya jalankan `npm.cmd start`. Jika sertifikat kedaluwarsa, hentikan server, ulangi perintah OpenSSL dan jalankan kembali server.

Buka [katalog lokal](https://localhost:3543/). Untuk browser, gunakan prosedur kepercayaan sertifikat localhost yang disetujui laboratorium. Akun **Pembaca** memakai nilai READER_PASSWORD dan **Admin** memakai ADMIN_PASSWORD di berkas lokal. Mode REST dan GraphQL dapat diganti tanpa login ulang.

### Pengujian dari terminal kedua

```powershell
$env:NODE_EXTRA_CA_CERTS = (Resolve-Path .\certs\localhost.crt).Path
npm.cmd run testapi
```

Gunakan server lokal yang sedang berjalan dan biarkan katalog tanpa perubahan dari pengguna lain selama uji. Skrip memeriksa status HTTP, isi respons dan kesamaan katalog sebelum serta sesudah pengujian. Setiap kegagalan menghasilkan kode keluar non-nol. [Keluaran pengujian aktual](docs/hasil-uji.txt) · [Matriks dan bukti antarmuka](docs/pengujian.md)

## Arsitektur

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| E[Express]
  E -->|Login dan logout| A[auth.cjs]
  A --> S[(Sesi dalam Map)]
  E -->|Bearer| V[requireAuth]
  V --> R[REST /api/buku]
  V --> G[POST /graphql]
  R --> L[books.cjs]
  G --> L
  L --> D[(Array buku)]
  L --> I[Validasi errors.cjs]
```

Frontend dan API menggunakan origin HTTPS yang sama. Permintaan browser memakai path relatif. Kedua antarmuka memakai validasi dan penyimpanan buku yang sama, sehingga operasi tulis langsung terlihat dari jalur lainnya. REST mengirim ID sebagai angka dan GraphQL mengembalikan tipe ID sebagai string. Tes menormalkan kedua bentuk sebelum membandingkan data.

## Kontrak API

[OpenAPI 3.1](docs/openapi.json) tersedia di `GET /openapi.json`. [Schema SDL](docs/schema.graphql) tersedia di `GET /graphql-schema`. Keduanya dihasilkan melalui `npm.cmd run docs`.

| Operasi | Akses | Hasil utama |
|---|---|---|
| GET /health | Publik | 200, status ok |
| POST /auth/login | Publik | 200, data.access_token dan role |
| POST /auth/logout | Pengguna aktif | 204, sesi dicabut |
| GET /api/buku?q=Kotlin | Pembaca dan admin | 200, array data |
| GET /api/buku/{id} | Pembaca dan admin | 200 atau 404 |
| POST /api/buku | Admin | 201 dan header Location |
| PUT /api/buku/{id} | Admin | 200, buku hasil perubahan |
| DELETE /api/buku/{id} | Admin | 204 |
| POST /graphql | Pengguna aktif | Query untuk kedua peran, mutation khusus admin |

Kirim `POST /auth/login` dengan body JSON berisi `username` (admin atau pembaca) dan `password` dari konfigurasi lokal. Untuk operasi terproteksi, kirim header `Authorization: Bearer <token>`. Gunakan `Content-Type: application/json` untuk body. Contoh body REST untuk tambah atau ubah buku:

```json
{"judul":"Integrasi Frontend","tersedia":true}
```

### Contoh GraphQL

Kirim contoh berikut satu per satu ke `POST /graphql`. Variabel dikirim terpisah dari dokumen operasi.

```json
{"query":"query Katalog($q:String){buku(q:$q){id judul tersedia}}","variables":{"q":"Kotlin"}}
```

```json
{"query":"mutation Tambah($input:BukuInput!){tambahBuku(input:$input){id judul tersedia}}","variables":{"input":{"judul":"Integrasi Frontend","tersedia":true}}}
```

Dengan data awal, query mengembalikan `{"data":{"buku":[{"id":"1","judul":"Dasar Pemrograman Kotlin","tersedia":true}]}}`. Operasi lain meliputi `detailBuku`, `ubahBuku` dan `hapusBuku`. REST memakai metode dan URL untuk memilih operasi. GraphQL memakai dokumen untuk memilih field. Jumlah field yang diminta dan kerja resolver memengaruhi waktu respons. Pengujian ini mengukur kebenaran fungsi, tanpa tolok ukur performa.

### Izin dan batas latihan

- Tanpa token, middleware mengembalikan HTTP 401. Ketika pembaca menulis, REST memberi 403 dan resolver GraphQL mengembalikan HTTP 200 dengan `errors[0].extensions.code` bernilai `FORBIDDEN`. Dokumen atau variabel GraphQL yang gagal divalidasi menghasilkan 400.
- Server memverifikasi kata sandi dengan scrypt dan salt acak. Sesi menyimpan digest token dan kedaluwarsa dalam 15 menit. Pembatasan login berlaku per IP dalam satu proses.
- Token hanya ada di memori halaman. Reload menghapus salinan token di browser. Logout juga mencabut sesi di server. Kode browser dapat diperiksa pengguna, sehingga rahasia aplikasi tetap berada di server. Judul dirender dengan `textContent` agar isi judul diperlakukan sebagai teks.
- Batas input meliputi judul 1–120 karakter setelah trim, tersedia bertipe boolean, pencarian 80 karakter, JSON 10 KB, dokumen GraphQL 2.000 karakter, 25 field dan kedalaman 5 pada AST.
- Saat server dimulai ulang, semua sesi hilang dan katalog kembali ke dua buku awal. Untuk produksi diperlukan basis data persisten, pengelolaan identitas dan rahasia, sertifikat tepercaya, pembatasan terdistribusi, pemantauan serta pengukuran biaya operasi GraphQL.
