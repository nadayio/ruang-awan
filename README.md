# Ruang Awan · To-do List full-stack

**HTML, CSS, dan JavaScript murni → REST API Spring Boot → PostgreSQL.** Desain piksel, Si Kucing Awan, empat tema, dan suara 8-bit tetap dipakai. Spring Boot menyajikan tampilan dan API dari alamat yang sama. Tidak perlu menjalankan server frontend terpisah.

## 1. Jalankan di laptop

1. Siapkan **JDK 21** dan **Docker Desktop**, lalu nyalakan Docker. Kalau PostgreSQL sudah terpasang, Docker tidak wajib (lihat alternatif di bawah).
2. Ekstrak ZIP dan buka terminal di folder **`ruang-awan-fullstack`**, tempat `compose.yaml` berada.
3. Pilih perintah sesuai sistem operasi. Unduhan dependensi Maven pada saat pertama dapat memakan waktu beberapa menit.

**Windows · PowerShell**

```powershell
Copy-Item .env.contoh .env
docker compose up -d --wait postgres
cd backend
.\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=lokal'
```

**macOS / Linux**

```bash
cp .env.contoh .env
docker compose up -d --wait postgres
cd backend
./mvnw -Dspring-boot.run.profiles=lokal spring-boot:run
```

4. Tunggu `Started RuangAwanApplication`, lalu buka **[http://localhost:8080/](http://localhost:8080/)**. Pilih **Daftar** untuk membuat akun baru, atau **Coba aplikasi** untuk demo yang tidak menyimpan data. Halaman `/api/kesehatan` adalah cek koneksi database, bukan tampilan To-do List.

Gunakan `Ctrl+C` untuk menghentikan Spring Boot. Dari folder `ruang-awan-fullstack`, `docker compose stop` menghentikan PostgreSQL **tanpa menghapus datanya**. Jangan tambahkan `-v` ke `docker compose down` kalau ingin mempertahankan data.

### Jika PostgreSQL sudah terpasang (tanpa Docker)

Buat database `ruang_awan` dan role login database yang memiliki database itu, misalnya dengan pgAdmin. Role ini bukan akun pengguna To-do List. Di terminal yang juga dipakai untuk menjalankan Maven, isi pengaturan sesuai servermu:

```powershell
# Windows · PowerShell
$env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://127.0.0.1:5432/ruang_awan'
$env:SPRING_DATASOURCE_USERNAME = 'ruang_awan'
$env:SPRING_DATASOURCE_PASSWORD = 'GANTI_DENGAN_SANDI_DATABASE_LOKAL'
```

```bash
# macOS / Linux
export SPRING_DATASOURCE_URL='jdbc:postgresql://127.0.0.1:5432/ruang_awan'
export SPRING_DATASOURCE_USERNAME='ruang_awan'
export SPRING_DATASOURCE_PASSWORD='GANTI_DENGAN_SANDI_DATABASE_LOKAL'
```

Jalankan Maven dengan profil `lokal` seperti di atas. Compose memakai port `55432` pada laptop; PostgreSQL bawaan biasanya memakai `5432`. Jika mengganti nilai `.env` untuk Compose, cocokkan variabel `SPRING_DATASOURCE_*` juga: `.env` tidak dibaca Maven. Jika port web 8080 sudah dipakai, tambahkan argumen `-Dspring-boot.run.arguments=--server.port=8081` pada perintah Maven (beri tanda kutip di PowerShell), lalu buka `localhost:8081`. Jangan unggah `.env` atau kredensial asli ke GitHub.

## 2. Coba skenario untuk presentasi

1. **Simpan dari tampilan asli.** Daftar sebagai akun A, tambah tugas dengan tenggat, edit, dan centang. Di kaki halaman tertulis **Tersimpan di server**.
2. **Baca dari sesi lain.** Buka jendela samaran, masuk sebagai A, lalu cek tugas dan status centang. Ubah tema atau foto di salah satu sesi dan muat ulang sesi lainnya. Perubahan juga dimuat saat kembali ke tab. Ini bukan sinkronisasi langsung per detik.
3. **Pisahkan akun.** Buka sesi lain sebagai B. Tugas, tema, dan riwayat akun A tidak ikut muncul. Untuk percobaan dua akun, gunakan jendela samaran atau profil browser terpisah; tab biasa pada browser yang sama berbagi cookie sesi.
4. **Buktikan persistensi.** Hentikan Spring Boot tanpa menghapus database, jalankan lagi, lalu masuk sebagai A. Tugas dan pengaturan tetap ada. Sesi login sendiri disimpan server dan berakhir saat Spring Boot dimatikan.
5. **Buktikan level.** Selesaikan tiga tugas, lalu pilih **Hapus yang selesai**. Daftar bersih, tetapi grafik tujuh hari dan level tetap menyimpan pencapaian pertama setiap tugas.

**Catatan:** akun dari versi frontend lama masih tersimpan di browser dan **tidak otomatis pindah ke PostgreSQL**. Akun yang sudah dibuat di backend Spring Boot tahap sebelumnya tetap bisa dipakai pada database yang sama. **Coba aplikasi** tidak membuat akun atau mengirim tugas demo ke server. Bila cookie diblokir di pratinjau, buka aplikasinya di tab browser biasa.

## 3. Kenali kodenya sesuai panduan semester

| Bagian panduan | Yang bisa dibuka di proyek |
|---|---|
| Hlm. 58–62 · Mulai Spring Boot | `backend/pom.xml`, `RuangAwanApplication.java`, Java 21 dan Maven Wrapper. |
| Hlm. 63–76 · REST API | `akun/AkunController.java`, `tugas/TugasController.java`, dan permintaan `fetch()` di `static/api.js`. |
| Hlm. 77–96 · JPA dan lapisan aplikasi | `model/`, `repository/`, `AkunService`, `TugasService`, dan PostgreSQL. Flyway menerapkan SQL di `db/migration/`; JPA memeriksa skemanya. |
| Hlm. 110–128 · Keamanan dan pengujian | `KonfigurasiKeamanan`, cookie sesi `HttpOnly`, CSRF, hash sandi, dan pengujian PostgreSQL. |
| Hlm. 167–196 · Studi kasus Daftar Tugas | `static/index.html`, `gaya.css`, `suara.js`, dan `aplikasi.js` mempertahankan tampilan dan interaksi. `api.js` menggantikan modul penyimpanan browser. |

```text
Klik “Tambah tugas”
  → aplikasi.js memeriksa judul dan tenggat
  → api.js mengirim POST /api/tugas (JSON + token CSRF)
  → TugasController → TugasService → TugasRepository → PostgreSQL
  → server mengirim tugas yang tersimpan → tampilan diperbarui
```

Pemilik tugas selalu diambil dari sesi login, bukan dari input browser. Profil dan preferensi tersimpan di `pengguna`; tugas tersimpan di `tugas`; `riwayat_selesai` tidak ikut terhapus saat tugasnya dihapus. Foto dikonversi menjadi PNG 160 × 160 di browser sebelum disimpan. Bunyi dan animasi tetap dibuat browser, bukan oleh server.

### Ringkasan API

| Metode dan rute | Fungsi |
|---|---|
| `GET /api/kesehatan` | Cek kueri ke PostgreSQL. |
| `GET /api/akun/csrf` | Ambil nama header dan token keamanan. |
| `POST /api/akun/daftar`, `POST /api/akun/masuk` | Buat akun, lalu mulai sesi dengan `identitas` dan `sandi`. |
| `GET /api/akun/sesi` | Muat akun, tugas, dan riwayat dari sesi yang sama. Status `204` jika belum masuk. |
| `PUT /api/akun/profil`, `PATCH /api/akun/preferensi` | Ubah nama, identitas, avatar/foto, tema, dan setelan suara. Mengubah identitas meminta sandi saat ini. |
| `GET /api/tugas`, `POST /api/tugas` | Daftar atau tambah tugas pribadi. |
| `GET /api/tugas/{id}`, `PUT /api/tugas/{id}` | Baca satu tugas atau ganti detailnya tanpa mengubah status centang. |
| `PATCH /api/tugas/{id}/status` | Tandai dengan `{"selesai":true}` atau `{"selesai":false}`. |
| `DELETE /api/tugas/{id}`, `DELETE /api/tugas/selesai` | Hapus satu tugas atau semua tugas selesai milik akun aktif. |
| `POST /api/akun/keluar` | Akhiri sesi. |

Kalau mencoba via Postman, gunakan satu alamat agar cookie tersimpan. Untuk `POST`, `PUT`, `PATCH`, dan `DELETE`, kirim token dari `/api/akun/csrf` pada header yang dikembalikan. Ambil token baru setelah berhasil masuk. Contoh JSON tambah tugas: `{"judul":"Baca jurnal","kategori":"KULIAH","prioritas":"TINGGI","tenggat":null}`. Tanggal diisi dalam format `YYYY-MM-DD` atau `null` jika tidak ada.

## 4. Uji dan batas tahap ini

- **Unit test:** dari `backend/`, jalankan `./mvnw test` atau `.\mvnw.cmd test`.
- **Uji integrasi PostgreSQL:** buat database terpisah `ruang_awan_uji`, misalnya `docker compose exec postgres createdb -U ruang_awan ruang_awan_uji` dari root untuk pengaturan Compose contoh. Lalu dari `backend/`, jalankan `./mvnw -Ppostgres-it verify` atau `.\mvnw.cmd '-Ppostgres-it' verify`. Jika port/nama database uji berbeda, set `DATABASE_TEST_JDBC_URL` ke database **uji**. Jika kredensial berubah, set juga `SPRING_DATASOURCE_USERNAME` dan `SPRING_DATASOURCE_PASSWORD`.
- **Belum deployment publik.** Pratinjau adalah lingkungan uji. Agar orang lain bisa memakai satu tautan dari perangkat masing-masing, host Spring Boot dan sambungkan ke PostgreSQL terkelola. Gunakan HTTPS, kredensial dari environment, pembatasan login/pendaftaran, dan cadangan database. Jangan aktifkan profil `lokal` atau opsi `ruang-awan.pratinjau` di produksi. Upload frontend statis saja ke Vercel tidak menjalankan backend ini.
