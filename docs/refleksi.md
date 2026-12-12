# Analisis dan refleksi Praktikum 07

## 19. Mengapa REST dan GraphQL memakai fungsi yang sama di books.cjs?

Kedua API mengelola katalog yang sama. Fungsi `create`, `update` dan `remove` mengubah satu array. Keduanya memakai aturan judul, tipe ketersediaan, serta ID yang sama. Bila masing-masing menyimpan salinan sendiri, pencarian dapat menghasilkan daftar yang berbeda.

Pada uji 11–12, GraphQL membuat buku dengan ID 3 dan REST langsung menemukannya. Arah sebaliknya terlihat pada uji 16–17 saat GraphQL membaca perubahan ketersediaan yang dilakukan melalui REST.

## 20. Apa yang berbeda pada URL, body permintaan, dan format respons?

Untuk mencari Kotlin, REST memakai `GET /api/buku?q=Kotlin`. Kata kunci dikirim dalam URL tanpa body. Respons memuat `success` dan array `data`. Setiap buku membawa ID numerik, judul, dan ketersediaan.

GraphQL memakai `POST /graphql`. Body JSON memuat dokumen query dan objek `variables`. Klien memilih field pada `buku(q: $q)` dan membaca hasil dari `data.buku`. Tipe ID GraphQL diserialisasi sebagai string. Klien juga perlu memeriksa `errors`.

## 21. Apakah GraphQL otomatis lebih cepat atau lebih aman?

Keuntungan bergantung pada kebutuhan klien. Jika halaman hanya memerlukan judul, GraphQL dapat memperkecil respons dengan memilih field tersebut. Untuk dua buku dengan tiga field, penghematan bisa kecil karena server tetap harus mengurai dan memvalidasi dokumen. Pengujian ini memeriksa fungsi, tanpa mengukur latensi.

Keamanan bergantung pada pemeriksaan akses dan batas sumber daya. Proyek membatasi panjang dokumen, jumlah field dan kedalaman. Resolver juga memeriksa peran sebelum mengubah data.

## 22. Mengapa menyembunyikan form admin belum cukup?

Pengguna dapat mengirim permintaan langsung ke API tanpa menggunakan form. Karena itu, REST menjalankan `adminOnly` dan resolver mutation memanggil `onlyAdmin` dengan identitas dari sesi server. Uji 06 dan 08 membuktikan kedua jalur menolak pembaca. Uji 09 memastikan isi katalog tetap sama.

## 23. Mengapa API key di JavaScript frontend tidak dapat dirahasiakan?

Browser menerima kode dan dapat menampilkan isi berkas serta permintaan melalui alat pengembang. Kunci yang ditanam di bundel bisa disalin oleh pengguna. Pada proyek ini, server memverifikasi akun dari konfigurasi lokal. Setelah login, browser memperoleh token sesi terbatas waktu yang dapat dicabut.

## 24. Apa perbedaan HTTP 401 dan execution error FORBIDDEN?

HTTP 401 menunjukkan server belum dapat menerima identitas pemanggil. Pada uji 03, middleware menghentikan permintaan GraphQL tanpa token dengan kode `TOKEN_REQUIRED`. Token lama sesudah logout menghasilkan `INVALID_TOKEN`.

Pada uji 08, identitas pembaca sudah valid. Resolver menolak hak tambah dan menghasilkan HTTP 200 dengan `data: null` serta `errors[0].extensions.code` bernilai `FORBIDDEN`. Frontend perlu membaca isi JSON sebelum menyatakan operasi berhasil. Jalur REST mengembalikan HTTP 403 untuk penolakan izin yang sama.

## 25. Mengapa judul buku dirender dengan textContent?

Judul berasal dari masukan pengguna. Dengan `textContent`, judul seperti `<b>Kotlin</b>` ditampilkan sebagai teks lengkap beserta tanda kurung sudutnya. Browser tidak memproses isinya sebagai elemen HTML. Pendekatan ini mengurangi risiko penyisipan markup pada daftar buku.

## 26. Apa yang terjadi saat server dimulai ulang?

Array buku dan Map sesi berada di memori proses. Saat proses baru berjalan, katalog kembali ke Dasar Pemrograman Kotlin dan Dasar Web Service, ID berikutnya kembali ke 3, dan semua sesi sebelumnya hilang. Pengguna perlu login kembali.

Memuat ulang halaman hanya menghapus token dari memori tab. Sesi server masih bisa berlaku sampai kedaluwarsa. Tombol Logout secara eksplisit meminta server mencabut sesi.

## 27. Apa keuntungan frontend dan backend berada pada origin yang sama?

Halaman, REST, dan GraphQL memakai skema HTTPS, host, serta port yang sama. Frontend cukup memanggil path relatif seperti `/api/buku` atau `/graphql`. Konfigurasi alamat lebih sederhana dan permintaan ini tidak memerlukan izin CORS lintas origin. Server tetap memeriksa token serta peran untuk setiap operasi yang dilindungi.

## 28. Bagaimana mengembangkannya untuk penggunaan produksi?

Pertama, pindahkan operasi di `books.cjs` ke repositori basis data dengan ID unik, validasi kolom, transaksi, dan migrasi. Pertahankan kontrak REST dan GraphQL agar klien tetap dapat memakai keduanya. Perbarui pemanggil untuk menunggu operasi basis data asinkron.

Berikutnya, gunakan pengelola identitas atau simpan hash kata sandi dengan salt individual. Gunakan penyimpanan sesi bersama dengan masa berlaku dan pencabutan, serta kelola rahasia di sisi server. Tambahkan sertifikat tepercaya, pembatasan permintaan lintas proses, audit tanpa token, dan pengujian persistensi serta izin per objek.
