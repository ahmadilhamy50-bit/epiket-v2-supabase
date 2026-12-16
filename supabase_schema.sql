-- ============================================================
-- SKEMA DATABASE SUPABASE UNTUK APLIKASI E-PIKET V2.0
-- Jalankan script ini di SQL Editor pada Dashboard Supabase Anda
-- ============================================================

-- 1. Tabel Master Guru
CREATE TABLE IF NOT EXISTS public.epiket_guru (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Master Siswa
CREATE TABLE IF NOT EXISTS public.epiket_siswa (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Master Jenis Pelanggaran
CREATE TABLE IF NOT EXISTS public.epiket_pelanggaran (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Laporan Harian (Absensi, Pelanggaran, Kasus)
CREATE TABLE IF NOT EXISTS public.epiket_laporan (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  tipe TEXT NOT NULL,
  detail TEXT,
  tindak_lanjut TEXT,
  total_denda INTEGER DEFAULT 0,
  timestamp BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabel Konfigurasi Aplikasi (Key-Value JSONB)
CREATE TABLE IF NOT EXISTS public.epiket_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- Mengizinkan akses baca/tulis aplikasi dengan Anon Key
-- (Dapat diperketat menggunakan Supabase Auth di tahap berikutnya)
-- ============================================================
ALTER TABLE public.epiket_guru ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epiket_siswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epiket_pelanggaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epiket_laporan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epiket_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access epiket_guru" ON public.epiket_guru FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access epiket_siswa" ON public.epiket_siswa FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access epiket_pelanggaran" ON public.epiket_pelanggaran FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access epiket_laporan" ON public.epiket_laporan FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access epiket_config" ON public.epiket_config FOR ALL USING (true) WITH CHECK (true);
