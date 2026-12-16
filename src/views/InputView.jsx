import { memo, useState, useEffect, useCallback } from 'react';
import {
  Search,
  X,
  ChevronRight,
  UserMinus,
  ClipboardCheck,
  Loader2,
  FileWarning,
  ShieldAlert,
  ChevronUp,
  ChevronDown,
  Check,
  CheckCircle2,
  Wallet
} from 'lucide-react';
import { generateId, formatRupiah } from '../lib/helpers';
import { evaluateTrigger } from '../lib/triggerRules';

const KATEGORI_OPTIONS = [
  {
    id: 'ringan',
    label: 'Ringan',
    active: 'bg-amber-100 border-amber-400 text-amber-800',
    desc: 'Gangguan ketertiban pribadi, selesai dibina di tempat.'
  },
  {
    id: 'sedang',
    label: 'Sedang',
    active: 'bg-orange-100 border-orange-500 text-orange-800',
    desc: 'Mengganggu KBM, bolos jam pelajaran, atau tidak sopan (2x = Notif Bina).'
  },
  {
    id: 'berat',
    label: 'Berat',
    active: 'bg-rose-100 border-rose-500 text-rose-800',
    desc: 'Perkelahian fisik, bullying, rokok/barang terlarang (Langsung Notif Bina).'
  }
];

const InputView = memo(
  ({
    dataSiswa,
    listPelanggaran,
    nominalDendaPerPoin,
    addLaporan,
    showModal,
    profile,
    laporanHarian = []
  }) => {
    const [piketSubTab, setPiketSubTab] = useState('absen');
    const [searchSiswa, setSearchSiswa] = useState("");
    const [selectedSiswa, setSelectedSiswa] = useState(null);
    const [filteredSiswa, setFilteredSiswa] = useState([]);
    const [alasanAbsen, setAlasanAbsen] = useState("");
    const [isCustomAbsen, setIsCustomAbsen] = useState(false);
    const [pembayaranTab, setPembayaranTab] = useState('lunas');
    const [pelanggaranTerpilih, setPelanggaranTerpilih] = useState([]);
    const [showDropdownPelanggaran, setShowDropdownPelanggaran] = useState(false);
    const [deskripsiKejadian, setDeskripsiKejadian] = useState("");
    const [tindakLanjut, setTindakLanjut] = useState("");
    const [kategoriKasus, setKategoriKasus] = useState("ringan");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [jumlahBayar, setJumlahBayar] = useState("");

    useEffect(() => {
      if (searchSiswa.trim().length > 0 && !selectedSiswa) {
        const res = dataSiswa.filter(
          (s) =>
            s.nama.toLowerCase().includes(searchSiswa.toLowerCase()) ||
            s.kelas.toLowerCase().includes(searchSiswa.toLowerCase())
        );
        setFilteredSiswa(res);
      } else {
        setFilteredSiswa([]);
      }
    }, [searchSiswa, dataSiswa, selectedSiswa]);

    const resetForm = useCallback(() => {
      setSelectedSiswa(null);
      setSearchSiswa("");
      setPelanggaranTerpilih([]);
      setShowDropdownPelanggaran(false);
      setAlasanAbsen("");
      setIsCustomAbsen(false);
      setDeskripsiKejadian("");
      setTindakLanjut("");
      setKategoriKasus("ringan");
      setJumlahBayar("");
    }, []);

    const totalDendaKalkulasi = pelanggaranTerpilih.length * nominalDendaPerPoin;

    const handleSave = useCallback(
      async (type) => {
        if (!selectedSiswa) {
          showModal("Pilih siswa terlebih dahulu.", true);
          return;
        }

        setIsSubmitting(true);

        try {
          let detail = "",
            denda = 0,
            tLanjut = "",
            kategori = "ringan";

          if (type === 'Absensi') {
            if (!alasanAbsen) {
              showModal("Masukkan keterangan absensi.", true);
              setIsSubmitting(false);
              return;
            }
            detail = alasanAbsen;
          }

          if (type === 'Pelanggaran') {
            if (pelanggaranTerpilih.length === 0) {
              showModal("Pilih setidaknya satu pelanggaran.", true);
              setIsSubmitting(false);
              return;
            }
            const listDetail = pelanggaranTerpilih.join(', ');
            if (pembayaranTab === 'lunas') {
              detail = listDetail;
              denda = totalDendaKalkulasi;
            } else {
              const bayar = parseInt(jumlahBayar, 10) || 0;
              const hutang = totalDendaKalkulasi - bayar;
              detail = `${listDetail} (Hutang: Rp${hutang.toLocaleString()} - Bayar: Rp${bayar.toLocaleString()})`;
              denda = bayar;
            }
          }

          if (type === 'Kasus') {
            if (!deskripsiKejadian) {
              showModal("Masukkan deskripsi kejadian.", true);
              setIsSubmitting(false);
              return;
            }
            detail = deskripsiKejadian;
            tLanjut = tindakLanjut;
            kategori = kategoriKasus;
          }

          const baseLog = {
            id: generateId(),
            nama: selectedSiswa.nama,
            kelas: selectedSiswa.kelas,
            tipe: type,
            detail,
            tindakLanjut: tLanjut,
            totalDenda: denda,
            timestamp: Date.now(),
            kategori,
            dicatatOleh: profile?.nama || 'Guru Piket',
          };

          const { statusTl, pemicuTl } = evaluateTrigger(baseLog, laporanHarian);
          const log = { ...baseLog, statusTl, pemicuTl };

          const success = await addLaporan(log);
          if (success) {
            if (statusTl === 'menunggu') {
              showModal(
                `Data ${type} tersimpan & masuk ke antrean Bina (${pemicuTl}).`,
                true
              );
            } else {
              showModal(`Data ${type} berhasil disimpan.`);
            }
            resetForm();
          } else {
            showModal(`Gagal menyimpan data ${type}.`, true);
          }
        } catch (error) {
          console.error('Error saving:', error);
          showModal('Terjadi kesalahan saat menyimpan.', true);
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        selectedSiswa,
        alasanAbsen,
        pelanggaranTerpilih,
        pembayaranTab,
        jumlahBayar,
        totalDendaKalkulasi,
        deskripsiKejadian,
        tindakLanjut,
        kategoriKasus,
        profile,
        laporanHarian,
        addLaporan,
        showModal,
        resetForm
      ]
    );

    const togglePelanggaran = useCallback((label) => {
      setPelanggaranTerpilih((prev) =>
        prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
      );
    }, []);

    const selectSiswa = useCallback((siswa) => {
      setSelectedSiswa(siswa);
      setSearchSiswa(`${siswa.nama} (${siswa.kelas})`);
      setFilteredSiswa([]);
    }, []);

    const selectedKategoriObj = KATEGORI_OPTIONS.find((k) => k.id === kategoriKasus);

    return (
      <div className="space-y-4 animate-in">
        {/* Judul Halaman Piket */}
        <div className="flex items-center gap-2.5 px-1">
          <ClipboardCheck className="text-sky-700" size={20} strokeWidth={2} />
          <div>
            <h3 className="text-lg font-black text-slate-900 leading-none">Catatan Piket</h3>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">
              Input absensi, pelanggaran tata tertib, atau kasus khusus siswa
            </p>
          </div>
        </div>

        {/* 3 Sub-Tab Utama Menu Piket */}
        <div className="bg-slate-200/70 p-1.5 rounded-2xl grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => setPiketSubTab('absen')}
            className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              piketSubTab === 'absen'
                ? 'bg-white text-rose-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UserMinus size={14} /> Absen
          </button>
          <button
            type="button"
            onClick={() => setPiketSubTab('pelanggaran')}
            className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              piketSubTab === 'pelanggaran'
                ? 'bg-white text-sky-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileWarning size={14} /> Pelanggaran
          </button>
          <button
            type="button"
            onClick={() => setPiketSubTab('kasus')}
            className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              piketSubTab === 'kasus'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldAlert size={14} /> Kasus
          </button>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] border border-sky-100 shadow-sm space-y-6">
          {/* Pencarian Siswa (Berlaku untuk ketiga tab) */}
          <div className="space-y-1 relative">
            <label className="text-[12px] font-black text-slate-800 uppercase tracking-tighter ml-1">
              Cari Siswa
            </label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input
                type="text"
                placeholder="Ketik nama atau kelas..."
                className={`w-full bg-slate-50 p-4 pl-11 rounded-2xl text-sm font-bold outline-none border border-transparent focus:border-sky-200 ${
                  selectedSiswa ? 'text-sky-600 bg-sky-50 font-black' : ''
                }`}
                value={searchSiswa}
                onChange={(e) => setSearchSiswa(e.target.value)}
                disabled={!!selectedSiswa}
              />
              {selectedSiswa && (
                <button
                  onClick={resetForm}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Hapus pilihan siswa"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {filteredSiswa.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-[100] mt-2 bg-white rounded-2xl shadow-xl border border-sky-100 overflow-hidden max-h-44 overflow-y-auto">
                {filteredSiswa.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => selectSiswa(s)}
                    className="w-full text-left p-3.5 hover:bg-sky-50 flex justify-between items-center border-b border-slate-50 last:border-0"
                  >
                    <div>
                      <span className="text-sm font-bold text-slate-800">
                        {s.nama} ({s.kelas})
                      </span>
                      {s.guru_wali && (
                        <p className="text-[10px] font-semibold text-slate-400">
                          GW: {s.guru_wali}
                        </p>
                      )}
                    </div>
                    <ChevronRight size={16} className="text-slate-300" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* TAB 1: ABSENSI */}
          {piketSubTab === 'absen' && (
            <div className="space-y-4 pt-1 animate-in">
              <label className="text-[12px] font-black text-slate-800 uppercase tracking-tighter ml-1">
                Keterangan Absensi
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['Sakit', 'Izin', 'Alpa'].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAlasanAbsen(a);
                      setIsCustomAbsen(false);
                    }}
                    className={`p-3.5 rounded-xl text-sm font-black transition-all ${
                      !isCustomAbsen && alasanAbsen === a
                        ? 'bg-rose-500 text-white shadow-lg shadow-rose-200'
                        : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {a}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setAlasanAbsen("");
                    setIsCustomAbsen(true);
                  }}
                  className={`p-3.5 rounded-xl text-sm font-black transition-all ${
                    isCustomAbsen
                      ? 'bg-rose-500 text-white shadow-lg shadow-rose-200'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  Lainnya
                </button>
              </div>

              {isCustomAbsen && (
                <div className="relative animate-in">
                  <textarea
                    placeholder="Tulis alasan ketidakhadiran..."
                    className="w-full bg-slate-50 p-4 rounded-xl text-xs font-bold outline-none border border-slate-200 focus:border-rose-300 mt-2 resize-none h-24"
                    value={alasanAbsen}
                    onChange={(e) => setAlasanAbsen(e.target.value)}
                    autoFocus
                  />
                </div>
              )}

              <button
                onClick={() => handleSave('Absensi')}
                disabled={!selectedSiswa || !alasanAbsen || isSubmitting}
                className="w-full bg-rose-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-200 active:scale-95 disabled:opacity-50 mt-2"
              >
                {isSubmitting ? (
                  <Loader2 className="animate-spin mx-auto" size={20} />
                ) : (
                  'Simpan Absensi'
                )}
              </button>
            </div>
          )}

          {/* TAB 2: PELANGGARAN */}
          {piketSubTab === 'pelanggaran' && (
            <div className="animate-in space-y-4">
              <label className="text-[12px] font-black text-slate-800 uppercase tracking-tighter ml-1">
                Pilih Jenis Pelanggaran
              </label>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedSiswa) {
                      showModal("Pilih siswa terlebih dahulu.", true);
                      return;
                    }
                    setShowDropdownPelanggaran(!showDropdownPelanggaran);
                  }}
                  className={`w-full p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    !selectedSiswa
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-100'
                      : showDropdownPelanggaran
                      ? 'bg-slate-50 border-sky-500 ring-4 ring-sky-50'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex flex-col items-start min-w-0">
                    {!selectedSiswa ? (
                      <span className="text-xs font-bold text-slate-400 italic">
                        Pilih siswa dulu...
                      </span>
                    ) : pelanggaranTerpilih.length === 0 ? (
                      <span className="text-xs font-bold text-slate-400">
                        Pilih pelanggaran...
                      </span>
                    ) : (
                      <span className="text-xs font-black text-sky-900 truncate">
                        {pelanggaranTerpilih.length} Terpilih ({pelanggaranTerpilih.join(', ')})
                      </span>
                    )}
                  </div>
                  {showDropdownPelanggaran ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {showDropdownPelanggaran && selectedSiswa && (
                  <div className="absolute top-full left-0 right-0 z-[120] mt-2 bg-white rounded-[1.5rem] shadow-2xl border border-sky-50 p-2 space-y-1 animate-in max-h-56 overflow-y-auto">
                    {listPelanggaran.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => togglePelanggaran(p.label)}
                        className={`w-full p-3 rounded-xl text-left flex justify-between items-center ${
                          pelanggaranTerpilih.includes(p.label)
                            ? 'bg-sky-50 text-sky-700 font-bold'
                            : 'text-slate-700'
                        }`}
                      >
                        <span className="text-sm">{p.label}</span>
                        {pelanggaranTerpilih.includes(p.label) && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setPembayaranTab('lunas')}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      pembayaranTab === 'lunas'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <CheckCircle2 size={12} /> Lunas
                  </button>
                  <button
                    type="button"
                    onClick={() => setPembayaranTab('hutang')}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      pembayaranTab === 'hutang'
                        ? 'bg-orange-500 text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <Wallet size={12} /> Hutang
                  </button>
                </div>

                {pembayaranTab === 'hutang' && (
                  <div className="animate-in space-y-1">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">
                      Jumlah Bayar Saat Ini
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">
                        Rp
                      </span>
                      <input
                        type="number"
                        placeholder="0"
                        className="w-full bg-orange-50/50 p-4 pl-10 rounded-2xl text-sm font-black text-orange-700 outline-none border border-orange-100 focus:border-orange-300"
                        value={jumlahBayar}
                        onChange={(e) => setJumlahBayar(e.target.value)}
                      />
                    </div>
                    <p className="text-[9px] font-bold text-slate-400 px-1 italic">
                      * Sisa denda akan tercatat sebagai hutang di rekap.
                    </p>
                  </div>
                )}
              </div>

              <div className="border border-sky-100 bg-sky-50 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 flex justify-between items-center">
                  <span className="text-[12px] font-black text-slate-500 tracking-wide">
                    Tagihan Denda
                  </span>
                  <span className="text-sm font-black text-sky-900">
                    {formatRupiah(totalDendaKalkulasi)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleSave('Pelanggaran')}
                disabled={!selectedSiswa || pelanggaranTerpilih.length === 0 || isSubmitting}
                className="w-full bg-sky-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-sky-200 active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="animate-spin mx-auto" size={20} />
                ) : (
                  'Simpan Pelanggaran'
                )}
              </button>
            </div>
          )}

          {/* TAB 3: KASUS KHUSUS */}
          {piketSubTab === 'kasus' && (
            <div className="animate-in space-y-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-black text-slate-800 uppercase tracking-tighter ml-1">
                  Kategori Kasus
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {KATEGORI_OPTIONS.map((kat) => (
                    <button
                      key={kat.id}
                      type="button"
                      onClick={() => setKategoriKasus(kat.id)}
                      className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition-all ${
                        kategoriKasus === kat.id
                          ? `${kat.active} shadow-sm`
                          : 'bg-slate-50 border-slate-100 text-slate-500'
                      }`}
                    >
                      {kat.label}
                    </button>
                  ))}
                </div>
                {selectedKategoriObj && (
                  <p className="text-[10px] font-bold text-slate-500 px-1 pt-0.5">
                    * {selectedKategoriObj.desc}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-black text-slate-800 uppercase tracking-tighter ml-1">
                  Kronologi Kejadian
                </label>
                <textarea
                  placeholder="Ceritakan detail kejadian..."
                  className="w-full bg-slate-50 p-4 rounded-2xl text-xs font-bold outline-none border border-slate-100 focus:border-indigo-200 h-24 resize-none"
                  value={deskripsiKejadian}
                  onChange={(e) => setDeskripsiKejadian(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-black text-slate-800 uppercase tracking-tighter ml-1">
                  Penanganan Awal di Tempat
                </label>
                <textarea
                  placeholder="Tindakan awal oleh guru piket (opsional)..."
                  className="w-full bg-slate-50 p-4 rounded-2xl text-xs font-bold outline-none border border-slate-100 focus:border-indigo-200 h-16 resize-none"
                  value={tindakLanjut}
                  onChange={(e) => setTindakLanjut(e.target.value)}
                />
              </div>

              <button
                onClick={() => handleSave('Kasus')}
                disabled={!selectedSiswa || !deskripsiKejadian || isSubmitting}
                className="w-full bg-indigo-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="animate-spin mx-auto" size={20} />
                ) : (
                  'Simpan Kasus'
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);

InputView.displayName = 'InputView';
export default InputView;