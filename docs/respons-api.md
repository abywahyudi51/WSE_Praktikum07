# Body respons API · Praktikum 07

12 Desember 2026 · HTTPS localhost port 13543 · 34 pemeriksaan lulus. Nomor uji mengikuti [matriks pengujian](pengujian.md).

Respons direkam dari proses uji terpisah menggunakan skrip proyek. Nilai token login disamarkan. HTTP 204 memiliki body kosong. Format spasi JSON disesuaikan agar mudah dibaca.

## 01 · Layanan tersedia

`GET /health` · HTTP 200 · **PASS**

Nilai status adalah ok.

```json
{
  "status": "ok"
}
```

## 02 · REST tanpa token

`GET /api/buku` · HTTP 401 · **PASS**

Middleware meminta token sebelum membaca katalog.

```json
{
  "success": false,
  "error": {
    "code": "TOKEN_REQUIRED",
    "message": "Bearer token diperlukan."
  }
}
```

## 03 · GraphQL tanpa token

`POST /graphql` · HTTP 401 · **PASS**

Permintaan berhenti sebelum resolver dijalankan.

```json
{
  "success": false,
  "error": {
    "code": "TOKEN_REQUIRED",
    "message": "Bearer token diperlukan."
  }
}
```

## 04 · Login pembaca

`POST /auth/login` · HTTP 200 · **PASS**

Peran reader dan masa berlaku 900 detik diterima.

```json
{
  "success": true,
  "data": {
    "access_token": "[disamarkan]",
    "token_type": "Bearer",
    "expires_in": 900,
    "role": "reader"
  }
}
```

## 05 · Daftar melalui REST

`GET /api/buku` · HTTP 200 · **PASS**

Array data berisi dua buku awal.

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "judul": "Dasar Pemrograman Kotlin",
      "tersedia": true
    },
    {
      "id": 2,
      "judul": "Dasar Web Service",
      "tersedia": false
    }
  ]
}
```

## 06 · Pembaca menambah via REST

`POST /api/buku` · HTTP 403 · **PASS**

Server membatasi operasi tambah untuk admin.

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Hanya admin dapat mengubah katalog."
  }
}
```

## 07 · Daftar melalui GraphQL

`POST /graphql` · HTTP 200 · **PASS**

Kedua buku cocok setelah tipe ID disamakan.

```json
{
  "data": {
    "buku": [
      {
        "id": "1",
        "judul": "Dasar Pemrograman Kotlin",
        "tersedia": true
      },
      {
        "id": "2",
        "judul": "Dasar Web Service",
        "tersedia": false
      }
    ]
  }
}
```

## 08 · Pembaca menjalankan mutation

`POST /graphql` · HTTP 200 · **PASS**

data bernilai null dan kode FORBIDDEN muncul pada errors.

```json
{
  "errors": [
    {
      "message": "Hanya admin dapat mengubah katalog.",
      "locations": [
        {
          "line": 1,
          "column": 36
        }
      ],
      "path": [
        "tambahBuku"
      ],
      "extensions": {
        "code": "FORBIDDEN"
      }
    }
  ],
  "data": null
}
```

## 09 · Data setelah penolakan

`GET /api/buku` · HTTP 200 · **PASS**

Judul dan ketersediaan sama dengan uji 05.

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "judul": "Dasar Pemrograman Kotlin",
      "tersedia": true
    },
    {
      "id": 2,
      "judul": "Dasar Web Service",
      "tersedia": false
    }
  ]
}
```

## 10 · Login admin

`POST /auth/login` · HTTP 200 · **PASS**

Sesi memuat peran admin dan berlaku 900 detik.

```json
{
  "success": true,
  "data": {
    "access_token": "[disamarkan]",
    "token_type": "Bearer",
    "expires_in": 900,
    "role": "admin"
  }
}
```

## 11 · Tambah melalui GraphQL

`POST /graphql` · HTTP 200 · **PASS**

tambahBuku menghasilkan ID 3.

```json
{
  "data": {
    "tambahBuku": {
      "id": "3",
      "judul": "Buku Uji Integrasi",
      "tersedia": true
    }
  }
}
```

## 12 · Baca ID 3 melalui REST

`GET /api/buku/3` · HTTP 200 · **PASS**

Judul Buku Uji Integrasi dan status tersedia sesuai.

```json
{
  "success": true,
  "data": {
    "id": 3,
    "judul": "Buku Uji Integrasi",
    "tersedia": true
  }
}
```

## 13 · Hapus ID 3 melalui REST

`DELETE /api/buku/3` · HTTP 204 · **PASS**

Server menyelesaikan penghapusan dengan body kosong.

Body kosong (0 byte).

## 14 · Cari lagi ID 3 melalui GraphQL

`POST /graphql` · HTTP 200 · **PASS**

detailBuku bernilai null setelah penghapusan.

```json
{
  "data": {
    "detailBuku": null
  }
}
```

## 15 · Tambah melalui REST

`POST /api/buku` · HTTP 201 · **PASS**

Header Location menunjuk /api/buku/4.

`Location: /api/buku/4`

```json
{
  "success": true,
  "data": {
    "id": 4,
    "judul": "Buku Uji Integrasi",
    "tersedia": true
  }
}
```

## 16 · Ubah ID 4 melalui REST

`PUT /api/buku/4` · HTTP 200 · **PASS**

Nilai tersedia berubah menjadi false.

```json
{
  "success": true,
  "data": {
    "id": 4,
    "judul": "Buku Uji Integrasi",
    "tersedia": false
  }
}
```

## 17 · Cari hasil PUT di GraphQL

`POST /graphql` · HTTP 200 · **PASS**

Pencarian uji integrasi menemukan ID 4 dengan nilai false.

```json
{
  "data": {
    "buku": [
      {
        "id": "4",
        "judul": "Buku Uji Integrasi",
        "tersedia": false
      }
    ]
  }
}
```

## 18 · Ubah ID 4 melalui GraphQL

`POST /graphql` · HTTP 200 · **PASS**

ubahBuku mengembalikan tersedia bernilai true.

```json
{
  "data": {
    "ubahBuku": {
      "tersedia": true
    }
  }
}
```

## 19 · Hapus ID 4 melalui GraphQL

`POST /graphql` · HTTP 200 · **PASS**

hapusBuku mengembalikan true.

```json
{
  "data": {
    "hapusBuku": true
  }
}
```

## 20 · Baca ulang ID 4 melalui REST

`GET /api/buku/4` · HTTP 404 · **PASS**

Server menyatakan buku sudah tidak ditemukan.

```json
{
  "success": false,
  "error": {
    "code": "BOOK_NOT_FOUND",
    "message": "Buku tidak ditemukan."
  }
}
```

## 21 · Tipe variabel GraphQL

`POST /graphql` · HTTP 400 · **PASS**

Variabel q bertipe String menerima angka 42 dan ditolak.

```json
{
  "errors": [
    {
      "message": "Variable \"$q\" got invalid value 42; String cannot represent a non string value: 42",
      "locations": [
        {
          "line": 1,
          "column": 15
        }
      ],
      "extensions": {
        "code": "GRAPHQL_ERROR"
      }
    }
  ]
}
```

## 22 · Panjang dokumen

`POST /graphql` · HTTP 400 · **PASS**

Dokumen 2.001 karakter melebihi batas 2.000.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_GRAPHQL_REQUEST",
    "message": "Body GraphQL tidak valid."
  }
}
```

## 23 · Jumlah field

`POST /graphql` · HTTP 400 · **PASS**

Satu field buku dan 26 field id melampaui batas 25.

```json
{
  "success": false,
  "error": {
    "code": "QUERY_TOO_COMPLEX",
    "message": "Query melampaui batas kelas."
  }
}
```

## 24 · Judul kosong

`POST /api/buku` · HTTP 400 · **PASS**

Sesudah spasi dipangkas, judul berisi nol karakter.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_BOOK",
    "message": "Isi judul dan tersedia tidak valid."
  }
}
```

## 25 · Tipe ketersediaan

`POST /api/buku` · HTTP 400 · **PASS**

String "true" melanggar syarat boolean.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_BOOK",
    "message": "Isi judul dan tersedia tidak valid."
  }
}
```

## 26 · Field id tambahan

`POST /api/buku` · HTTP 400 · **PASS**

Server menentukan ID saat membuat buku.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_BOOK",
    "message": "Isi judul dan tersedia tidak valid."
  }
}
```

## 27 · JSON rusak

`POST /api/buku` · HTTP 400 · **PASS**

Parser menolak objek yang hanya berisi kurung buka.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_JSON",
    "message": "JSON tidak valid."
  }
}
```

## 28 · Body melebihi 10 KB

`POST /api/buku` · HTTP 413 · **PASS**

Parser membatasi ukuran sebelum validasi buku.

```json
{
  "success": false,
  "error": {
    "code": "PAYLOAD_TOO_LARGE",
    "message": "Body terlalu besar."
  }
}
```

## 29 · ID dengan nol di depan

`GET /api/buku/01` · HTTP 400 · **PASS**

Parameter 01 gagal memenuhi pola ID positif.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_ID",
    "message": "ID buku tidak valid."
  }
}
```

## 30 · Katalog akhir

`GET /api/buku` · HTTP 200 · **PASS**

Kedua buku awal beserta nilainya tetap utuh.

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "judul": "Dasar Pemrograman Kotlin",
      "tersedia": true
    },
    {
      "id": 2,
      "judul": "Dasar Web Service",
      "tersedia": false
    }
  ]
}
```

## 31 · Logout pembaca

`POST /auth/logout` · HTTP 204 · **PASS**

Sesi pembaca dicabut dan body kosong.

Body kosong (0 byte).

## 32 · Token lama pembaca

`GET /api/buku` · HTTP 401 · **PASS**

Akses katalog dengan token tadi ditolak.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Token salah atau kedaluwarsa."
  }
}
```

## 33 · Logout admin

`POST /auth/logout` · HTTP 204 · **PASS**

Sesi admin dicabut dan body kosong.

Body kosong (0 byte).

## 34 · Token lama admin

`GET /api/buku` · HTTP 401 · **PASS**

Token yang telah dicabut gagal mengakses katalog.

```json
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Token salah atau kedaluwarsa."
  }
}
```
