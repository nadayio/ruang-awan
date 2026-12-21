# Ruang Awan · To-do List Full-Stack

Aplikasi web **To-do List** bertema pixel art retro dengan maskot **Si Kucing Awan**, dibangun menggunakan **HTML, CSS, dan JavaScript murni** di sisi frontend serta **Java 21, Spring Boot, dan PostgreSQL** di sisi backend.

Tampilan web dan REST API disajikan langsung dari satu server Spring Boot sehingga tidak perlu menjalankan server frontend terpisah.

- **Demo Live (SnapDeploy):** https://ruang-awan-1b07f.containers.snapdeploy.app
- **Database Produksi:** PostgreSQL (Neon)
- **Identitas:** Mufidah Nada Hashifah · NIM 1251440078

## Fitur Utama

- **Autentikasi & Sesi Aman:** Daftar, masuk, keluar, serta mode **Coba aplikasi** (demo tanpa menyimpan data ke server).
- **Manajemen Tugas:** Tambah, edit, cari, filter, tandai selesai/belum, dan hapus tugas (termasuk *Hapus yang selesai*).
- **Kategori, Prioritas & Tenggat:** Mengelompokkan tugas *Kuliah*, *Organisasi*, dan *Pribadi* lengkap dengan indikator prioritas dan tenggat waktu.
- **Dasbor & Profil:** Ringkasan progres, grafik penyelesaian 7 hari terakhir, level Si Kucing Awan, 4 tema warna, avatar/foto profil, dan efek suara 8-bit.
- **Isolasi & Persistensi Data:** Setiap pengguna hanya dapat mengakses datanya sendiri; seluruh data tersimpan di PostgreSQL dan tidak hilang meski data browser dihapus.

## Arsitektur & Alur Data

```text
Klik "Tambah tugas"
  → aplikasi.js memeriksa judul dan tenggat
  → api.js mengirim POST /api/tugas (JSON + token CSRF)
  → TugasController → TugasService → TugasRepository → PostgreSQL
  → Server mengembalikan data tugas tersimpan → Tampilan diperbarui
