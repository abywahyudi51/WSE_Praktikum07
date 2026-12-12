# Pengujian integrasi

12 Desember 2026 · HTTPS localhost port 3543 · 34/34 PASS

[Laporan PDF](Laporan_Praktikum07_240104040190_Aby_Wahyudi.pdf) · [34 respons dan alasan hasil uji](respons-api.md) · [Analisis dan refleksi](refleksi.md)

Bukti antarmuka berasal dari sesi port 3543. Perekaman ulang body respons memakai proses terpisah pada port 13543 dengan data awal yang sama. Nomor uji sesuai dengan matriks di bawah.

## Alur di Microsoft Edge

| Kondisi | Hasil |
|---|---|
| [Pembaca dengan REST](screenshots/01-pembaca-rest.png) | Dua buku awal terlihat. Form admin tersembunyi. |
| [Pencarian GraphQL](screenshots/02-pembaca-graphql.png) | Pencarian Kotlin memberi satu judul setelah berpindah dari REST. |
| [Pencarian kosong](screenshots/03-kosong.png) | Pencarian tidakada memberi pesan kosong dan daftar lama dibersihkan. |
| [Admin dengan GraphQL](screenshots/04-admin-graphql.png) | Arsitektur Web Modern yang ditambah melalui REST muncul di daftar. |
| [Admin dengan REST](screenshots/05-admin-rest.png) | Integrasi Frontend yang ditambah melalui GraphQL terlihat dengan status Tidak tersedia. |

Pada lebar 390 piksel halaman muat tanpa gulir horizontal. Sesudah logout tombol muat dinonaktifkan. Setelah login ulang dan penyegaran halaman, browser kembali ke formulir login.

## Matriks API

Setiap baris menampilkan status HTTP dan kode kesalahan jika ada. PASS berarti nilai sesuai harapan dan pemeriksaan isi pada [skrip](../tests/test-api.cjs) berhasil. [Log uji](hasil-uji.txt)

| No. | Skenario | Harapan | Aktual | Hasil |
|---:|---|---|---|---|
| 1 | Health | 200 | 200 | PASS |
| 2 | REST tanpa token | 401 TOKEN_REQUIRED | 401 TOKEN_REQUIRED | PASS |
| 3 | GraphQL tanpa token | 401 TOKEN_REQUIRED | 401 TOKEN_REQUIRED | PASS |
| 4 | Login pembaca | 200 | 200 | PASS |
| 5 | REST baca pembaca | 200 | 200 | PASS |
| 6 | REST tambah pembaca | 403 FORBIDDEN | 403 FORBIDDEN | PASS |
| 7 | GraphQL sama dengan REST | 200 | 200 | PASS |
| 8 | Mutation pembaca | 200 FORBIDDEN | 200 FORBIDDEN | PASS |
| 9 | Data tetap setelah penolakan | 200 | 200 | PASS |
| 10 | Login admin | 200 | 200 | PASS |
| 11 | GraphQL tambah admin | 200 | 200 | PASS |
| 12 | REST baca hasil GraphQL | 200 | 200 | PASS |
| 13 | REST hapus admin | 204 | 204 | PASS |
| 14 | Detail setelah dihapus | 200 | 200 | PASS |
| 15 | REST tambah dan Location | 201 | 201 | PASS |
| 16 | REST ubah ketersediaan | 200 | 200 | PASS |
| 17 | GraphQL baca hasil REST | 200 | 200 | PASS |
| 18 | GraphQL ubah | 200 | 200 | PASS |
| 19 | GraphQL hapus | 200 | 200 | PASS |
| 20 | REST setelah dihapus | 404 BOOK_NOT_FOUND | 404 BOOK_NOT_FOUND | PASS |
| 21 | Variabel GraphQL salah | 400 GRAPHQL_ERROR | 400 GRAPHQL_ERROR | PASS |
| 22 | Dokumen terlalu panjang | 400 INVALID_GRAPHQL_REQUEST | 400 INVALID_GRAPHQL_REQUEST | PASS |
| 23 | Batas jumlah field | 400 QUERY_TOO_COMPLEX | 400 QUERY_TOO_COMPLEX | PASS |
| 24 | Judul kosong | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS |
| 25 | Tipe string | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS |
| 26 | ID tambahan | 400 INVALID_BOOK | 400 INVALID_BOOK | PASS |
| 27 | JSON rusak | 400 INVALID_JSON | 400 INVALID_JSON | PASS |
| 28 | Body di atas 10 KB | 413 PAYLOAD_TOO_LARGE | 413 PAYLOAD_TOO_LARGE | PASS |
| 29 | ID tidak valid | 400 INVALID_ID | 400 INVALID_ID | PASS |
| 30 | Katalog kembali seperti awal | 200 | 200 | PASS |
| 31 | Logout pembaca | 204 | 204 | PASS |
| 32 | Token lama pembaca | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS |
| 33 | Logout admin | 204 | 204 | PASS |
| 34 | Token lama admin | 401 INVALID_TOKEN | 401 INVALID_TOKEN | PASS |

## Interpretasi hasil

Kedua pembacaan mengembalikan daftar yang sama setelah normalisasi ID. Untuk pembaca, mutation menghasilkan data null dan kode FORBIDDEN di dalam errors. Pembacaan ulang membuktikan kedua upaya menulis ditolak tanpa menambah buku.

Untuk admin, REST mengembalikan Location sesuai ID baru. Setelah PUT melalui REST, daftar GraphQL menunjukkan tersedia bernilai false. Setelah penghapusan melalui REST, detailBuku menghasilkan null. Penghapusan melalui GraphQL menghasilkan true dan pembacaan REST berikutnya mendapat 404.

Uji variabel mengirim angka ke parameter pencarian String yang benar-benar digunakan dalam query. Hasilnya HTTP 400. Pengujian logout memeriksa body kosong pada 204 dan mencoba kembali token yang sudah dicabut untuk kedua peran.
