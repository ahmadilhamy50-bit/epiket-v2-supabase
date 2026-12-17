import { memo, useState, useMemo, useRef } from 'react';
import {
  HeartHandshake,
  Clock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Loader2,
  ShieldAlert,
  ArrowLeft,
  Copy,
  Check,
  MessageSquareWarning,
  Camera,
  ImagePlus,
  X,
  ZoomIn
} from 'lucide-react';
import { uploadDokumentasiTl } from '../lib/imageHelper';
import JurnalGWSection from '../components/JurnalGWSection';

const TINDAKAN_GW = ['Konseling Individu', 'Pembinaan Karakter', 'Konseling Lanjutan'];
const TINDAKAN_WALAS = [
  'Panggilan Orang Tua',
  'Surat Peringatan 1 (SP1)',
  'Surat Peringatan 2 (SP2)',
  'Surat Peringatan 3 (SP3)',
  'Pembinaan Kelas'
];
const TINDAKAN_KESISWAAN = [
  'Panggilan Orang Tua / Wali',
  'Surat Peringatan 1 (SP1)',
  'Surat Peringatan 2 (SP2)',
  'Surat Peringatan 3 (SP3)',
  'Konseling BK / Kesiswaan',
  'Konferensi Kasus',
  'Home Visit / Kunjungan Rumah'
];

// Helper memecah string fotoTl (bisa 1 URL atau beberapa URL dipisah '|')
const parseFotoList = (fotoStr) => {
  if (!fotoStr || typeof fotoStr !== 'string') return [];
  return fotoStr
    .split('|')
    .map((u) => u.trim())
    .filter(Boolean);
};

const BinaView = memo(({
  binaList = [],
  dataSiswa = [],
  dataGuru = [],
  kopSurat,
  profile,
  onSaveTl,
  listJurnalGW = [],
  addJurnalGW,
  deleteJurnalGW,
  showModal
}) => {
  const [mainTab, setMainTab] = useState('tl'); // 'tl' | 'jurnal_gw'
  const [filterTab, setFilterTab] = useState('perlu_tl');
  const [selectedItem, setSelectedItem] = useState(null);
  const [jenisTindakan, setJenisTindakan] = useState('');
  const [statusBaru, setStatusBaru] = useState('proses');
  const [catatanTl, setCatatanTl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const isKepsekOrAdmin = Boolean(profile?.is_kepsek || profile?.is_admin);
  const isKepsekOnly = Boolean(
    profile?.is_kepsek &&
      !profile?.is_admin &&
      !profile?.is_kesiswaan &&
      !profile?.is_walas &&
      !profile?.is_gw
  );
  const canSubmitTl = Boolean(
    profile?.is_walas || profile?.is_gw || profile?.is_kesiswaan || profile?.is_admin
  );

  // Daftar pilihan tindakan sesuai peran user
  const opsiTindakan = useMemo(() => {
    if (profile?.is_kesiswaan) return TINDAKAN_KESISWAAN;
    if (profile?.is_walas && profile?.is_gw) return [...TINDAKAN_GW, ...TINDAKAN_WALAS];
    if (profile?.is_walas) return TINDAKAN_WALAS;
    if (profile?.is_gw) return TINDAKAN_GW;
    return [...TINDAKAN_KESISWAAN, ...TINDAKAN_GW, ...TINDAKAN_WALAS];
  }, [profile]);

  // Perkaya data dengan info Guru Wali & status Overdue (> 7 hari)
  const enrichedList = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    return binaList
      .map((item) => {
        const siswaInfo = dataSiswa.find(
          (s) =>
            s.nama?.trim().toLowerCase() === item.nama?.trim().toLowerCase() &&
            s.kelas?.trim().toLowerCase() === item.kelas?.trim().toLowerCase()
        );
        const ageMs = now - (item.timestamp || now);
        const daysElapsed = Math.floor(ageMs / (24 * 60 * 60 * 1000));
        const isOverdue =
          (item.statusTl === 'menunggu' || item.statusTl === 'proses') &&
          ageMs > sevenDaysMs;

        return {
          ...item,
          guruWaliNama: siswaInfo?.guru_wali || '-',
          daysElapsed,
          isOverdue
        };
      })
      .sort((a, b) => {
        if (a.isOverdue && !b.isOverdue) return -1;
        if (!a.isOverdue && b.isOverdue) return 1;
        return (b.timestamp || 0) - (a.timestamp || 0);
      });
  }, [binaList, dataSiswa]);

  const filteredList = useMemo(() => {
    if (filterTab === 'perlu_tl') {
      return enrichedList.filter((i) => i.statusTl === 'menunggu');
    }
    if (filterTab === 'proses') {
      return enrichedList.filter((i) => i.statusTl === 'proses');
    }
    if (filterTab === 'selesai') {
      return enrichedList.filter((i) => i.statusTl === 'selesai');
    }
    return enrichedList;
  }, [enrichedList, filterTab]);

  const counts = useMemo(
    () => ({
      perlu_tl: enrichedList.filter((i) => i.statusTl === 'menunggu').length,
      proses: enrichedList.filter((i) => i.statusTl === 'proses').length,
      selesai: enrichedList.filter((i) => i.statusTl === 'selesai').length,
      semua: enrichedList.length
    }),
    [enrichedList]
  );

  const resetFotoState = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleSelectItem = (item) => {
    setSelectedItem(item);
    setJenisTindakan(opsiTindakan[0] || 'Konseling Individu');
    setStatusBaru(item.statusTl === 'menunggu' ? 'proses' : item.statusTl || 'proses');
    setCatatanTl('');
    resetFotoState();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showModal('File yang dipilih harus berupa gambar/foto.', true);
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCopyReminderWa = (e, item) => {
    e.stopPropagation();
    const tanggal = new Date(item.timestamp).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const peranTarget =
      item.guruWaliNama && item.guruWaliNama !== '-'
        ? `Wali Kelas ${item.kelas} & Guru Wali (${item.guruWaliNama})`
        : `Wali Kelas ${item.kelas}`;

    const text = `Assalamu'alaikum Bapak/Ibu ${peranTarget}, mengingatkan terdapat catatan pembinaan siswa *${item.nama} (${item.kelas})* terkait *${item.detail}* sejak ${tanggal} (${item.isOverdue ? `Overdue ${item.daysElapsed} hari` : 'Menunggu Tindak Lanjut'}). Mohon segera ditindaklanjuti melalui menu *Bina* di aplikasi e-Piket. Terima kasih.`;

    navigator.clipboard.writeText(text);
    setCopiedId(item.id);
    showModal('Teks pengingat WhatsApp berhasil disalin ke clipboard.');
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleSubmitTl = async () => {
    if (!selectedItem) return;
    if (!catatanTl.trim()) {
      showModal('Isi keterangan hasil pembinaan terlebih dahulu.', true);
      return;
    }

    setIsSaving(true);
    try {
      let uploadedFotoUrl = '';
      if (selectedFile) {
        uploadedFotoUrl = await uploadDokumentasiTl(selectedFile, selectedItem.id);
      }

      const existingFotos = parseFotoList(selectedItem.fotoTl);
      const allFotos = uploadedFotoUrl
        ? [...existingFotos, uploadedFotoUrl]
        : existingFotos;

      const tgl = new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short'
      });
      const roleLabel = profile?.is_kesiswaan
        ? 'Kesiswaan'
        : profile?.is_walas && profile?.is_gw
        ? 'Walas/GW'
        : profile?.is_walas
        ? 'Walas'
        : profile?.is_gw
        ? 'GW'
        : 'Admin';

      const lampiranTag = uploadedFotoUrl ? ' [📷 Terlampir Dokumentasi]' : '';
      const entryBaru = `[${tgl} • ${roleLabel} ${profile?.nama || ''} • ${jenisTindakan}]: ${catatanTl.trim()}${lampiranTag}`;
      const catatanGabungan = selectedItem.catatanTl
        ? `${selectedItem.catatanTl}\n${entryBaru}`
        : entryBaru;

      const payloadTl = {
        statusTl: statusBaru,
        tindakanTl: jenisTindakan,
        catatanTl: catatanGabungan,
        ditanganiOleh: profile?.nama || 'Guru Pembina',
        waktuTl: Date.now()
      };

      if (allFotos.length > 0) {
        payloadTl.fotoTl = allFotos.join('|');
      }

      const success = await onSaveTl(selectedItem.id, payloadTl);

      if (success) {
        showModal('Catatan & dokumentasi pembinaan berhasil disimpan.');
        resetFotoState();
        setSelectedItem(null);
        setCatatanTl('');
      } else {
        showModal('Gagal menyimpan catatan pembinaan.', true);
      }
    } catch (err) {
      console.error(err);
      showModal('Terjadi kesalahan saat mengunggah foto atau menyimpan data.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (item) => {
    if (item.isOverdue) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-rose-600 text-white flex items-center gap-1 shrink-0 animate-pulse">
          <AlertTriangle size={10} /> Overdue {item.daysElapsed}h
        </span>
      );
    }
    switch (item.statusTl) {
      case 'menunggu':
        return (
          <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-rose-100 text-rose-700 flex items-center gap-1 shrink-0">
            <AlertTriangle size={10} /> Perlu TL
          </span>
        );
      case 'proses':
        return (
          <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-amber-100 text-amber-700 flex items-center gap-1 shrink-0">
            <Clock size={10} /> Proses
          </span>
        );
      case 'selesai':
        return (
          <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-700 flex items-center gap-1 shrink-0">
            <CheckCircle2 size={10} /> Selesai
          </span>
        );
      default:
        return null;
    }
  };

  // TAMPILAN DETAIL & FORM TINDAK LANJUT
  if (selectedItem) {
    const riwayatBaris = selectedItem.catatanTl
      ? selectedItem.catatanTl.split('\n').filter(Boolean)
      : [];
    const dokumentasiList = parseFotoList(selectedItem.fotoTl);

    return (
      <div className="space-y-4 pb-10 animate-in">
        {/* Lightbox Pratinjau Foto Layar Penuh */}
        {lightboxUrl && (
          <div
            onClick={() => setLightboxUrl('')}
            className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl('')}
              className="absolute top-5 right-5 h-10 w-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
              aria-label="Tutup foto"
            >
              <X size={20} />
            </button>
            <img
              src={lightboxUrl}
              alt="Dokumentasi Pembinaan"
              className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}

        <button
          onClick={() => {
            resetFotoState();
            setSelectedItem(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-black text-sky-700 bg-sky-50 px-3.5 py-2 rounded-xl hover:bg-sky-100 transition-colors"
        >
          <ArrowLeft size={14} /> Kembali ke Daftar Bina
        </button>

        {/* Kartu Ringkasan Kasus */}
        <div className="bg-white p-5 rounded-[2rem] border border-sky-100 shadow-sm space-y-3">
          <div className="flex justify-between items-start gap-2">
            <div>
              <h3 className="text-base font-black text-slate-900">
                {selectedItem.nama} ({selectedItem.kelas})
              </h3>
              <p className="text-[11px] font-bold text-slate-400">
                Guru Wali: <span className="text-slate-700">{selectedItem.guruWaliNama}</span>
              </p>
            </div>
            {getStatusBadge(selectedItem)}
          </div>

          {selectedItem.pemicuTl && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-[11px] font-black text-rose-700 flex items-center gap-1.5">
              <ShieldAlert size={14} className="shrink-0" />
              <span>Pemicu: {selectedItem.pemicuTl}</span>
            </div>
          )}

          <div className="bg-slate-50 p-3.5 rounded-2xl space-y-1">
            <p className="text-[10px] font-black uppercase text-slate-400">
              Laporan Piket ({selectedItem.tipe})
            </p>
            <p className="text-xs font-bold text-slate-700">{selectedItem.detail}</p>
            <p className="text-[10px] font-semibold text-slate-400 pt-1">
              Dicatat oleh {selectedItem.dicatatOleh || 'Guru Piket'} &bull;{' '}
              {new Date(selectedItem.timestamp).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </p>
          </div>

          {/* Linimasa Riwayat Tindakan Walas & GW */}
          <div className="space-y-2 pt-1">
            <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
              Linimasa Pembinaan ({riwayatBaris.length})
            </p>
            {riwayatBaris.length > 0 ? (
              <div className="space-y-2">
                {riwayatBaris.map((baris, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs font-bold text-emerald-950 leading-relaxed"
                  >
                    {baris}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs font-bold text-slate-400 italic bg-slate-50 p-3 rounded-xl">
                Belum ada tindakan pembinaan yang dicatat.
              </p>
            )}
          </div>

          {/* Galeri Dokumentasi Foto Pembinaan */}
          {dokumentasiList.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                Dokumentasi Pembinaan ({dokumentasiList.length} Foto)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {dokumentasiList.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    className="group relative aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100 focus:outline-none"
                  >
                    <img
                      src={url}
                      alt={`Dokumentasi ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="p-1.5 rounded-full bg-white/90 text-slate-800 shadow">
                        <ZoomIn size={14} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Form Input Tindak Lanjut (Untuk Walas / GW / Admin) */}
        {canSubmitTl ? (
          <div className="bg-white p-5 rounded-[2rem] border border-sky-100 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase text-sky-900 tracking-wider">
              Tambah Catatan Pembinaan
            </h4>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-700 uppercase">
                Jenis Tindakan (
                {profile?.is_walas && !profile?.is_gw
                  ? 'Wali Kelas'
                  : profile?.is_gw && !profile?.is_walas
                  ? 'Guru Wali'
                  : 'Pembina'}
                )
              </label>
              <select
                value={jenisTindakan}
                onChange={(e) => setJenisTindakan(e.target.value)}
                className="w-full bg-slate-50 p-3.5 rounded-2xl text-xs font-black text-slate-800 border border-slate-200 outline-none focus:border-sky-400"
              >
                {opsiTindakan.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-700 uppercase">
                Status Setelah Tindakan Ini
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'proses', label: 'Masih Proses' },
                  { id: 'selesai', label: 'Selesai Dibina' }
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusBaru(st.id)}
                    className={`p-3 rounded-xl text-xs font-black border transition-all ${
                      statusBaru === st.id
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-slate-50 text-slate-500 border-slate-100'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-700 uppercase">
                Keterangan Hasil Pembinaan / Konseling
              </label>
              <textarea
                rows={3}
                placeholder="Tuliskan hasil konseling, kesepakatan siswa, atau komunikasi dengan orang tua..."
                className="w-full bg-slate-50 p-3.5 rounded-2xl text-xs font-bold outline-none border border-slate-200 focus:border-sky-400 resize-none"
                value={catatanTl}
                onChange={(e) => setCatatanTl(e.target.value)}
              />
            </div>

            {/* Lampiran Foto Dokumentasi (Kamera atau Galeri) */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-700 uppercase flex items-center justify-between">
                <span>Lampiran Foto Dokumentasi</span>
                <span className="text-[9px] font-bold text-slate-400 normal-case">Opsional</span>
              </label>

              {/* Hidden File Inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {!previewUrl ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-black transition-all active:scale-95"
                  >
                    <Camera size={16} className="text-sky-600 shrink-0" />
                    <span>Ambil Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-black transition-all active:scale-95"
                  >
                    <ImagePlus size={16} className="text-slate-500 shrink-0" />
                    <span>Upload Galeri</span>
                  </button>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden border border-sky-200 bg-slate-50">
                  <img
                    src={previewUrl}
                    alt="Pratinjau Dokumentasi"
                    className="w-full max-h-56 object-cover"
                  />
                  <button
                    type="button"
                    onClick={resetFotoState}
                    className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-md hover:bg-rose-700 active:scale-90"
                    title="Hapus foto"
                  >
                    <X size={15} />
                  </button>
                  <div className="px-3 py-2 bg-white/95 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-600">
                    <span className="truncate pr-2">
                      {selectedFile?.name || 'Foto siap diunggah'}
                    </span>
                    <span className="text-sky-600 font-black shrink-0">Siap Simpan</span>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleSubmitTl}
              disabled={isSaving}
              className="w-full bg-sky-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-sky-200 active:scale-95 disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="animate-spin mx-auto" size={18} />
              ) : (
                'Simpan Tindak Lanjut'
              )}
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-800 text-xs font-bold">
            Mode Pemantauan Kepala Sekolah: Anda dapat menyalin pengingat WhatsApp di daftar utama
            untuk mengingatkan Wali Kelas atau Guru Wali terkait.
          </div>
        )}
      </div>
    );
  }

  // TAMPILAN DAFTAR ANTREAN BINA
  return (
    <div className="space-y-4 animate-in">
      <div className="flex items-center gap-2.5 px-1">
        <HeartHandshake className="text-rose-600" size={20} strokeWidth={2} />
        <div>
          <h3 className="text-lg font-black text-slate-900 leading-none">
            Pembinaan & Tindak Lanjut
          </h3>
          <p className="text-[10px] font-bold text-slate-400 mt-0.5">
            {isKepsekOrAdmin
              ? 'Monitoring seluruh tindak lanjut Wali Kelas & Guru Wali'
              : 'Daftar siswa tanggung jawab Anda yang memerlukan pembinaan'}
          </p>
        </div>
      </div>

      {/* Switcher Sub-Tab: Tindak Lanjut vs Jurnal Pertemuan GW */}
      <div className="bg-slate-200/70 p-1 rounded-2xl grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setMainTab('tl')}
          className={`py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
            mainTab === 'tl' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-500'
          }`}
        >
          Tindak Lanjut ({counts.perlu_tl})
        </button>
        <button
          type="button"
          onClick={() => setMainTab('jurnal_gw')}
          className={`py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
            mainTab === 'jurnal_gw' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
          }`}
        >
          Jurnal GW
        </button>
      </div>

      {mainTab === 'jurnal_gw' ? (
        <JurnalGWSection
          dataSiswa={dataSiswa}
          dataGuru={dataGuru}
          kopSurat={kopSurat}
          profile={profile}
          listJurnalGW={listJurnalGW}
          addJurnalGW={addJurnalGW}
          deleteJurnalGW={deleteJurnalGW}
          showModal={showModal}
        />
      ) : (
        <>
          {/* Tab Filter Status */}
          <div className="bg-slate-200/70 p-1 rounded-2xl grid grid-cols-4 gap-1">
            {[
              { id: 'perlu_tl', label: `Perlu (${counts.perlu_tl})` },
              { id: 'proses', label: `Proses (${counts.proses})` },
              { id: 'selesai', label: `Selesai (${counts.selesai})` },
              { id: 'semua', label: `Semua (${counts.semua})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`py-2 px-1.5 rounded-xl text-[10px] font-black transition-all ${
                  filterTab === tab.id
                    ? 'bg-white text-sky-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Daftar Kartu */}
          <div className="space-y-3">
            {filteredList.length === 0 ? (
              <div className="bg-white p-10 rounded-[2rem] border border-slate-100 text-center space-y-2">
                <UserCheck className="mx-auto text-emerald-500" size={36} />
                <p className="text-sm font-black text-slate-700">Tidak ada data pada tab ini</p>
                <p className="text-xs font-bold text-slate-400">
                  Seluruh pembinaan siswa pada kategori ini sudah terkendali.
                </p>
              </div>
            ) : (
              filteredList.map((item) => {
                const fotoCount = parseFotoList(item.fotoTl).length;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectItem(item)}
                    className={`p-4 rounded-[1.8rem] border transition-all cursor-pointer space-y-2 shadow-sm ${
                      item.isOverdue
                        ? 'bg-rose-50/60 border-rose-200 hover:border-rose-400'
                        : 'bg-white border-sky-100 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-900 truncate">
                          {item.nama} ({item.kelas})
                        </p>
                        <p className="text-[10px] font-bold text-slate-400">
                          GW: {item.guruWaliNama} &bull;{' '}
                          {item.daysElapsed === 0 ? 'Hari ini' : `${item.daysElapsed} hari lalu`}
                        </p>
                      </div>
                      {getStatusBadge(item)}
                    </div>

                    {item.pemicuTl && (
                      <p className="text-[11px] font-black text-rose-600 flex items-center gap-1">
                        <MessageSquareWarning size={12} /> {item.pemicuTl}
                      </p>
                    )}

                    <p className="text-xs font-bold text-slate-600 line-clamp-2">{item.detail}</p>

                    {item.catatanTl && (
                      <div className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100 line-clamp-2 whitespace-pre-line">
                        {item.catatanTl}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-0.5">
                      {fotoCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100">
                          <Camera size={11} /> {fotoCount} Foto Dokumentasi
                        </span>
                      ) : (
                        <span />
                      )}

                      {/* Tombol Reminder WA Khusus Kepsek & Admin */}
                      {isKepsekOrAdmin && item.statusTl !== 'selesai' && (
                        <button
                          type="button"
                          onClick={(e) => handleCopyReminderWa(e, item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider shadow-sm active:scale-95"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check size={12} /> Tersalin
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> Ingatkan via WA
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
});

BinaView.displayName = 'BinaView';
export default BinaView;