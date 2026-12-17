import { memo, useState, useMemo, useRef } from 'react';
import {
  CalendarCheck,
  Plus,
  CheckCircle2,
  Clock,
  Camera,
  ImagePlus,
  X,
  Trash2,
  Printer,
  ArrowLeft,
  Users,
  Loader2,
  BarChart3
} from 'lucide-react';
import { generateId } from '../lib/helpers';
import { compressImage } from '../lib/imageHelper';

const getCurrentBulanTahun = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const formatBulanLabel = (ym) => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
};

const JurnalGWSection = memo(
  ({
    dataSiswa = [],
    dataGuru = [],
    kopSurat,
    profile,
    listJurnalGW = [],
    addJurnalGW,
    deleteJurnalGW,
    showModal
  }) => {
    const isMonitor = Boolean(profile?.is_kepsek || profile?.is_kesiswaan || profile?.is_admin);
    const isGW = Boolean(profile?.is_gw);

    const [mode, setMode] = useState('list'); // 'list' | 'form' | 'detail'
    const [viewScope, setViewScope] = useState(isGW ? 'saya' : 'monitoring'); // 'saya' | 'monitoring'
    const [selectedBulan, setSelectedBulan] = useState(getCurrentBulanTahun());
    const [selectedJurnal, setSelectedJurnal] = useState(null);

    // Form State
    const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
    const [topik, setTopik] = useState('');
    const [catatan, setCatatan] = useState('');
    const [absensiMap, setAbsensiMap] = useState({});
    const [fotoBase64, setFotoBase64] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const cameraRef = useRef(null);
    const galleryRef = useRef(null);

    // Daftar siswa binaan milik Guru Wali yang sedang login
    const siswaBinaanSaya = useMemo(() => {
      if (!profile?.nama) return [];
      return dataSiswa
        .filter(
          (s) =>
            s.guru_wali?.trim().toLowerCase() === profile.nama.trim().toLowerCase()
        )
        .sort((a, b) => a.nama.localeCompare(b.nama));
    }, [dataSiswa, profile]);

    // Daftar seluruh guru berstatus Guru Wali
    const allGuruWali = useMemo(() => dataGuru.filter((g) => g.is_gw), [dataGuru]);

    // Jurnal saya
    const jurnalSaya = useMemo(() => {
      if (!profile?.nama) return [];
      return listJurnalGW.filter(
        (j) => j.guru_wali?.trim().toLowerCase() === profile.nama.trim().toLowerCase()
      );
    }, [listJurnalGW, profile]);

    const sudahBulanIni = useMemo(
      () => jurnalSaya.some((j) => j.bulan_tahun === getCurrentBulanTahun()),
      [jurnalSaya]
    );

    // Rekap Monitoring per bulan terpilih
    const monitoringData = useMemo(() => {
      return allGuruWali.map((gw) => {
        const jurnal = listJurnalGW.find(
          (j) =>
            j.bulan_tahun === selectedBulan &&
            j.guru_wali?.trim().toLowerCase() === gw.nama?.trim().toLowerCase()
        );
        return { gw, jurnal: jurnal || null };
      });
    }, [allGuruWali, listJurnalGW, selectedBulan]);

    const totalSudahMonitoring = monitoringData.filter((m) => m.jurnal).length;
    const persenMonitoring =
      allGuruWali.length > 0
        ? Math.round((totalSudahMonitoring / allGuruWali.length) * 100)
        : 0;

    const handleOpenForm = () => {
      const initialAbsensi = {};
      siswaBinaanSaya.forEach((s) => {
        initialAbsensi[s.id] = 'H';
      });
      setTanggal(new Date().toISOString().slice(0, 10));
      setTopik('');
      setCatatan('');
      setFotoBase64('');
      setAbsensiMap(initialAbsensi);
      setMode('form');
    };

    const handlePickFoto = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { dataUrl } = await compressImage(file, 900, 0.78);
        setFotoBase64(dataUrl);
      } catch (err) {
        console.error(err);
        showModal('Gagal memproses foto dokumentasi.', true);
      } finally {
        e.target.value = '';
      }
    };

    const handleSaveJurnal = async () => {
      if (!topik.trim()) {
        showModal('Isi topik atau tema diskusi terlebih dahulu.', true);
        return;
      }
      setIsSaving(true);
      try {
        const absensiList = siswaBinaanSaya.map((s) => ({
          id: s.id,
          nama: s.nama,
          kelas: s.kelas,
          status: absensiMap[s.id] || 'H'
        }));

        const payload = {
          id: generateId(),
          guru_wali: profile?.nama || 'Guru Wali',
          tanggal,
          bulan_tahun: tanggal.slice(0, 7),
          topik: topik.trim(),
          catatan: catatan.trim(),
          absensi_siswa: absensiList,
          foto_dokumentasi: fotoBase64 || null
        };

        const ok = await addJurnalGW(payload);
        if (ok) {
          showModal('Jurnal pertemuan Guru Wali berhasil disimpan.');
          setMode('list');
        } else {
          showModal('Gagal menyimpan jurnal ke database.', true);
        }
      } finally {
        setIsSaving(false);
      }
    };

    const handleDelete = async (id) => {
      const ok = await deleteJurnalGW(id);
      if (ok) {
        showModal('Jurnal pertemuan berhasil dihapus.');
        setMode('list');
        setSelectedJurnal(null);
      } else {
        showModal('Gagal menghapus jurnal.', true);
      }
    };

    const handlePrint = (jurnal) => {
      const kopHtml = kopSurat?.masterKopImage
        ? `<img src="${kopSurat.masterKopImage}" style="width:100%;max-height:130px;object-fit:contain;margin-bottom:12px;" />`
        : `<div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:16px;">
             <div style="font-size:12px;">${kopSurat?.instansi || ''}</div>
             <div style="font-size:13px;">${kopSurat?.dinas || ''}</div>
             <div style="font-size:18px;font-weight:bold;">${kopSurat?.sekolah || ''}</div>
             <div style="font-size:10px;">${kopSurat?.alamat || ''}</div>
           </div>`;

      const rows = (jurnal.absensi_siswa || [])
        .map(
          (s, idx) => `
          <tr>
            <td style="border:1px solid #333;padding:6px;text-align:center;">${idx + 1}</td>
            <td style="border:1px solid #333;padding:6px;">${s.nama}</td>
            <td style="border:1px solid #333;padding:6px;text-align:center;">${s.kelas}</td>
            <td style="border:1px solid #333;padding:6px;text-align:center;font-weight:bold;">${
              s.status === 'H'
                ? 'Hadir'
                : s.status === 'I'
                ? 'Izin'
                : s.status === 'S'
                ? 'Sakit'
                : 'Alfa'
            }</td>
          </tr>`
        )
        .join('');

      const tglStr = new Date(jurnal.tanggal).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });

      const win = window.open('', '_blank');
      win.document.write(`
        <html>
          <head><title>Berita Acara Pertemuan Guru Wali</title></head>
          <body style="font-family:Arial,sans-serif;padding:24px;color:#111;">
            ${kopHtml}
            <h3 style="text-align:center;margin:8px 0 16px;">JURNAL PERTEMUAN BULANAN GURU WALI</h3>
            <table style="width:100%;font-size:12px;margin-bottom:14px;">
              <tr><td style="width:140px;"><b>Guru Wali</b></td><td>: ${jurnal.guru_wali}</td></tr>
              <tr><td><b>Tanggal</b></td><td>: ${tglStr}</td></tr>
              <tr><td><b>Topik / Diskusi</b></td><td>: ${jurnal.topik}</td></tr>
            </table>
            <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th style="border:1px solid #333;padding:6px;width:40px;">No</th>
                  <th style="border:1px solid #333;padding:6px;text-align:left;">Nama Siswa Binaan</th>
                  <th style="border:1px solid #333;padding:6px;width:80px;">Kelas</th>
                  <th style="border:1px solid #333;padding:6px;width:90px;">Kehadiran</th>
                </tr>
              </thead>
              <tbody>${rows || '<tr><td colspan="4" style="text-align:center;padding:10px;border:1px solid #333;">Tidak ada data siswa binaan</td></tr>'}</tbody>
            </table>
            ${
              jurnal.catatan
                ? `<div style="font-size:12px;margin-bottom:16px;"><b>Catatan / Tindak Lanjut:</b><br/><p style="margin:4px 0;white-space:pre-line;">${jurnal.catatan}</p></div>`
                : ''
            }
            ${
              jurnal.foto_dokumentasi
                ? `<div style="margin-bottom:20px;"><b style="font-size:12px;">Dokumentasi Kegiatan:</b><br/><img src="${jurnal.foto_dokumentasi}" style="max-width:340px;max-height:220px;border-radius:8px;margin-top:6px;border:1px solid #ccc;" /></div>`
                : ''
            }
            <div style="display:flex;justify-content:flex-end;margin-top:32px;font-size:12px;">
              <div style="text-align:center;width:200px;">
                <p>Guru Wali,</p><br/><br/><br/>
                <p style="font-weight:bold;text-decoration:underline;">${jurnal.guru_wali}</p>
              </div>
            </div>
            <script>window.onload = () => window.print();</script>
          </body>
        </html>
      `);
      win.document.close();
    };

    // === MODE FORM INPUT ===
    if (mode === 'form') {
      return (
        <div className="space-y-4 animate-in pb-8">
          <button
            onClick={() => setMode('list')}
            className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 px-3.5 py-2 rounded-xl"
          >
            <ArrowLeft size={14} /> Kembali ke Jurnal GW
          </button>

          <div className="bg-white p-5 rounded-[2rem] border border-indigo-100 shadow-sm space-y-4">
            <h4 className="text-sm font-black text-slate-900">Catat Pertemuan Bulanan GW</h4>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">Tanggal Pertemuan</label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full bg-slate-50 p-3 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-indigo-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">Topik / Tema Diskusi</label>
              <input
                type="text"
                placeholder="Misal: Refleksi Kedisiplinan & Motivasi Belajar..."
                value={topik}
                onChange={(e) => setTopik(e.target.value)}
                className="w-full bg-slate-50 p-3 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-indigo-400"
              />
            </div>

            {/* Daftar Hadir Siswa Binaan */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-500 flex items-center justify-between">
                <span>Absensi Siswa Binaan ({siswaBinaanSaya.length})</span>
                <span className="normal-case font-semibold text-slate-400">H / I / S / A</span>
              </label>

              {siswaBinaanSaya.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl font-bold">
                  Belum ada siswa binaan yang ditetapkan untuk Anda di Settings.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {siswaBinaanSaya.map((s) => {
                    const st = absensiMap[s.id] || 'H';
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-slate-800 truncate">{s.nama}</p>
                          <p className="text-[10px] font-bold text-slate-400">{s.kelas}</p>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {['H', 'I', 'S', 'A'].map((kode) => (
                            <button
                              key={kode}
                              type="button"
                              onClick={() =>
                                setAbsensiMap((prev) => ({ ...prev, [s.id]: kode }))
                              }
                              className={`w-7 h-7 rounded-lg text-[10px] font-black transition-all ${
                                st === kode
                                  ? kode === 'H'
                                    ? 'bg-emerald-600 text-white'
                                    : kode === 'A'
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-amber-500 text-white'
                                  : 'bg-white text-slate-400 border border-slate-200'
                              }`}
                            >
                              {kode}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Catatan / Dinamika / Tindak Lanjut
              </label>
              <textarea
                rows={3}
                placeholder="Ringkasan hasil diskusi atau siswa yang perlu perhatian khusus..."
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="w-full bg-slate-50 p-3 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-indigo-400 resize-none"
              />
            </div>

            {/* Foto Dokumentasi */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Foto Dokumentasi (Opsional)
              </label>
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePickFoto} />
              <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={handlePickFoto} />
              {!fotoBase64 ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cameraRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 p-3 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-black border border-indigo-100"
                  >
                    <Camera size={15} /> Ambil Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 p-3 bg-slate-50 text-slate-700 rounded-xl text-xs font-black border border-slate-200"
                  >
                    <ImagePlus size={15} /> Upload Galeri
                  </button>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden border border-indigo-200">
                  <img src={fotoBase64} alt="Dokumentasi GW" className="w-full max-h-48 object-cover" />
                  <button
                    type="button"
                    onClick={() => setFotoBase64('')}
                    className="absolute top-2 right-2 w-7 h-7 bg-rose-600 text-white rounded-full flex items-center justify-center"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={handleSaveJurnal}
              disabled={isSaving}
              className="w-full bg-indigo-600 text-white p-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 active:scale-95 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="animate-spin mx-auto" size={18} /> : 'Simpan Jurnal Pertemuan'}
            </button>
          </div>
        </div>
      );
    }

    // === MODE DETAIL JURNAL ===
    if (mode === 'detail' && selectedJurnal) {
      const absen = selectedJurnal.absensi_siswa || [];
      const h = absen.filter((s) => s.status === 'H').length;
      const i = absen.filter((s) => s.status === 'I').length;
      const s = absen.filter((s) => s.status === 'S').length;
      const a = absen.filter((s) => s.status === 'A').length;

      return (
        <div className="space-y-4 animate-in pb-8">
          <button
            onClick={() => {
              setMode('list');
              setSelectedJurnal(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 px-3.5 py-2 rounded-xl"
          >
            <ArrowLeft size={14} /> Kembali
          </button>

          <div className="bg-white p-5 rounded-[2rem] border border-indigo-100 shadow-sm space-y-4">
            <div>
              <p className="text-[10px] font-black uppercase text-indigo-600">
                {new Date(selectedJurnal.tanggal).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
              <h4 className="text-base font-black text-slate-900 mt-0.5">{selectedJurnal.topik}</h4>
              <p className="text-xs font-bold text-slate-400">GW: {selectedJurnal.guru_wali}</p>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 bg-emerald-50 rounded-xl"><p className="text-sm font-black text-emerald-700">{h}</p><p className="text-[9px] font-bold text-emerald-600">Hadir</p></div>
              <div className="p-2 bg-amber-50 rounded-xl"><p className="text-sm font-black text-amber-700">{i}</p><p className="text-[9px] font-bold text-amber-600">Izin</p></div>
              <div className="p-2 bg-sky-50 rounded-xl"><p className="text-sm font-black text-sky-700">{s}</p><p className="text-[9px] font-bold text-sky-600">Sakit</p></div>
              <div className="p-2 bg-rose-50 rounded-xl"><p className="text-sm font-black text-rose-700">{a}</p><p className="text-[9px] font-bold text-rose-600">Alfa</p></div>
            </div>

            {selectedJurnal.catatan && (
              <div className="p-3 bg-slate-50 rounded-xl text-xs font-bold text-slate-700 whitespace-pre-line">
                {selectedJurnal.catatan}
              </div>
            )}

            {selectedJurnal.foto_dokumentasi && (
              <img
                src={selectedJurnal.foto_dokumentasi}
                alt="Dokumentasi"
                className="w-full rounded-2xl border border-slate-200 max-h-60 object-cover"
              />
            )}

            <div className="flex gap-2">
              <button
                onClick={() => handlePrint(selectedJurnal)}
                className="flex-1 bg-sky-600 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Printer size={14} /> Cetak PDF
              </button>
              {(selectedJurnal.guru_wali === profile?.nama || profile?.is_admin) && (
                <button
                  onClick={() => handleDelete(selectedJurnal.id)}
                  className="px-4 bg-rose-50 text-rose-600 py-3 rounded-xl text-[10px] font-black uppercase flex items-center gap-1 border border-rose-100"
                >
                  <Trash2 size={14} /> Hapus
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    // === MODE LIST / MONITORING ===
    return (
      <div className="space-y-4 animate-in">
        {isGW && isMonitor && (
          <div className="grid grid-cols-2 gap-1.5 bg-slate-200/60 p-1 rounded-xl">
            <button
              onClick={() => setViewScope('saya')}
              className={`py-2 rounded-lg text-[10px] font-black uppercase ${
                viewScope === 'saya' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              Jurnal Saya
            </button>
            <button
              onClick={() => setViewScope('monitoring')}
              className={`py-2 rounded-lg text-[10px] font-black uppercase ${
                viewScope === 'monitoring' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
              }`}
            >
              Monitoring GW
            </button>
          </div>
        )}

        {viewScope === 'saya' && isGW ? (
          <>
            {/* Kartu Status Bulan Ini */}
            <div
              className={`p-4 rounded-[1.8rem] border flex items-center justify-between gap-3 ${
                sudahBulanIni
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  {formatBulanLabel(getCurrentBulanTahun())}
                </p>
                <p className={`text-xs font-black flex items-center gap-1.5 mt-0.5 ${sudahBulanIni ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {sudahBulanIni ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                  {sudahBulanIni ? 'Pertemuan Bulan Ini Selesai' : 'Belum Melaksanakan Pertemuan'}
                </p>
              </div>
              <button
                onClick={handleOpenForm}
                className="px-3.5 py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase flex items-center gap-1 shrink-0 shadow-sm active:scale-95"
              >
                <Plus size={14} /> Catat
              </button>
            </div>

            {/* Riwayat Jurnal Saya */}
            <div className="space-y-2.5">
              {jurnalSaya.length === 0 ? (
                <div className="bg-white p-8 rounded-[2rem] border border-slate-100 text-center">
                  <CalendarCheck className="mx-auto text-slate-300 mb-2" size={32} />
                  <p className="text-xs font-black text-slate-600">Belum ada jurnal pertemuan</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                    Klik tombol "Catat" untuk mendokumentasikan pertemuan bulanan Anda.
                  </p>
                </div>
              ) : (
                jurnalSaya.map((j) => {
                  const hadir = (j.absensi_siswa || []).filter((s) => s.status === 'H').length;
                  const total = (j.absensi_siswa || []).length;
                  return (
                    <div
                      key={j.id}
                      onClick={() => {
                        setSelectedJurnal(j);
                        setMode('detail');
                      }}
                      className="p-4 bg-white rounded-2xl border border-indigo-100 shadow-sm cursor-pointer hover:border-indigo-300 transition-all space-y-1.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-indigo-600 uppercase">
                          {new Date(j.tanggal).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg flex items-center gap-1">
                          <Users size={10} /> {hadir}/{total} Hadir
                        </span>
                      </div>
                      <p className="text-xs font-black text-slate-900">{j.topik}</p>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          /* Mode Monitoring Kesiswaan / Kepsek / Admin */
          <div className="space-y-3">
            <div className="bg-white p-4 rounded-2xl border border-indigo-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-700">
                  <BarChart3 size={16} />
                  <span className="text-xs font-black uppercase">Progres {formatBulanLabel(selectedBulan)}</span>
                </div>
                <input
                  type="month"
                  value={selectedBulan}
                  onChange={(e) => setSelectedBulan(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-bold"
                />
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${persenMonitoring}%` }}
                  className="h-full bg-indigo-600 transition-all"
                />
              </div>
              <p className="text-[11px] font-bold text-slate-500">
                {totalSudahMonitoring} dari {allGuruWali.length} Guru Wali sudah melapor ({persenMonitoring}%)
              </p>
            </div>

            <div className="space-y-2">
              {monitoringData.map(({ gw, jurnal }) => (
                <div
                  key={gw.id}
                  onClick={() => {
                    if (jurnal) {
                      setSelectedJurnal(jurnal);
                      setMode('detail');
                    }
                  }}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
                    jurnal
                      ? 'bg-white border-emerald-200 cursor-pointer hover:border-emerald-400'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-800 truncate">{gw.nama}</p>
                    <p className="text-[10px] font-bold text-slate-400 truncate">
                      {jurnal ? jurnal.topik : 'Belum ada laporan pertemuan'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase shrink-0 ${
                      jurnal
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {jurnal ? 'Sudah' : 'Belum'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

JurnalGWSection.displayName = 'JurnalGWSection';
export default JurnalGWSection;