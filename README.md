# e-Piket SMP v2.0 (Modular React + Supabase)

Aplikasi manajemen piket sekolah (SMP Negeri 3 Pulau Laut Tengah) yang telah dipecah menjadi struktur modular dan terintegrasi langsung dengan database cloud **Supabase**.

## Langkah Instalasi & Jalankan

1. **Siapkan Tabel Supabase:**
   - Buka proyek Anda di [Supabase Dashboard](https://supabase.com/dashboard).
   - Masuk ke menu **SQL Editor** -> **New query**.
   - Salin seluruh isi file `supabase_schema.sql`, tempel ke editor, lalu klik **Run**.

2. **Konfigurasi Environment:**
   - Salin file `.env.example` menjadi `.env`:
     ```bash
     cp .env.example .env
     ```
   - Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari menu **Project Settings -> API** di Supabase.

3. **Instal Dependensi & Jalankan:**
   ```bash
   npm install
   npm run dev
   ```

> **Catatan:** Saat pertama kali dijalankan dengan tabel Supabase yang masih kosong, aplikasi akan otomatis mengisi data awal (Guru, Siswa contoh, Jenis Pelanggaran, dan Konfigurasi Kop Surat/Jadwal). PIN default menu Settings adalah `123456`.
