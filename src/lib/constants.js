import { LayoutGrid, ClipboardList, HeartHandshake, History, Settings } from 'lucide-react';

export const DEFAULT_FINE_AMOUNT = 2000;
export const DEFAULT_PIN = "123456";

export const INITIAL_GURU = [];

export const INITIAL_SISWA = [];

export const INITIAL_PELANGGARAN = [];

export const INITIAL_KOP_SURAT = {
  instansi: "PEMERINTAH KABUPATEN KOTABARU",
  dinas: "DINAS PENDIDIKAN DAN KEBUDAYAAN",
  sekolah: "SMP NEGERI 3 PULAU LAUT TENGAH",
  alamat: "Jl. Tj. Serdang KM. 19,5 Desa Pantai Baru Kec. Pulaulaut Tengah, Email: smpn3pulaulauttengah@gmail.com"
};

export const INITIAL_JADWAL = {
  "Senin": ["Ahmad Zaki Ilhamy, S.Pd.I", "Andan Nafarien, S. Pd", "Altriyanda, SE"],
  "Selasa": ["Kusyairin, S. Pd", "Leny Muntiah, S. Pd"],
  "Rabu": ["Herawati, S.Pd.I", "Siti Kamariah, S.Pd"],
  "Kamis": ["Anggi Sofia Ningsih, S. Pd", "Widya Nanda Tajuddin, S. Pd"],
  "Jumat": ["Topan Atrendy Junior, S. Pd", "Sulaiman, S. Pd"],
  "Sabtu": ["H. Muhmaad Rizhan, M. Pd", "Hariani Olpah, S. Pd", "Asmah Damayanti, S. Pd"]
};

export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const TABS = [
  { id: 'home', Icon: LayoutGrid, label: 'Home' },
  { id: 'piket', Icon: ClipboardList, label: 'Piket' },
  { id: 'bina', Icon: HeartHandshake, label: 'Bina' },
  { id: 'rekap', Icon: History, label: 'Rekap' },
  { id: 'settings', Icon: Settings, label: 'Setel' },
];
