import { memo, useState, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Share2,
  FileText,
  FileDown,
  FileSpreadsheet,
  Loader2,
  ClipboardList,
  Calendar,
  CalendarDays,
  CalendarRange,
  CalendarSearch,
  Search,
  UserRound,
  ChevronRight,
  School,
  UserCheck,
  CheckCircle2,
  Wallet
} from 'lucide-react';
import { formatRupiah, loadScript, copyToClipboard } from '../lib/helpers';
import RekapCard from '../components/RekapCard';
import { exportRekapPDF, exportSuratPanggilanPDF } from '../lib/pdfHelper';

const formatStatusTl = (item) => {
  if (!item.statusTl || item.statusTl === 'none') return '';
  if (item.statusTl === 'menunggu') return 'Menunggu TL';
  if (item.statusTl === 'proses') return 'Proses Pembinaan';
  if (item.statusTl === 'selesai') return 'TL Selesai';
  return item.statusTl;
};

// Ekstrak nominal hutang dari string detail (jika ada format "(Hutang: RpX - Bayar: RpY)")
const parseHutangNominal = (detailStr = '') => {
  const match = detailStr.match(/Hutang:\s*Rp\s*([\d.,]+)/i);
  if (!match) return 0;
  const cleaned = match[1].replace(/[.,]/g, '');
  return parseInt(cleaned, 10) || 0;
};

// Helper format tanggal singkat
const formatTanggalSingkat = (ts) => {
  if (!ts) return '';
  const d = new Date(Number(ts));
  return (
    d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) +
    ' • ' +
    d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    })
  );
};

const RekapView = memo(
  ({
    laporanHarian = [],
    dataSiswa = [],
    kopSurat,
    showModal,
    confirmDelete,
    openEditModal,
    profile
  }) => {
    const [rekapFilter, setRekapFilter] = useState('Harian');
    const [filterDate, setFilterDate] = useState("");
    const [filterMonth, setFilterMonth] = useState("");
    const [rekapSearchSiswa, setRekapSearchSiswa] = useState("");
    const [viewingDetailDate, setViewingDetailDate] = useState(null);
    const [viewingDetailMonth, setViewingDetailMonth] = useState(null);
    const [viewingDetailSiswa, setViewingDetailSiswa] = useState(null);
    // Hanya Kesiswaan, Admin, atau Wali Kelas khusus siswa kelas perwaliannya
    const canPrintSuratPanggilan = useMemo(() => {
      if (!viewingDetailSiswa || !profile) return false;
      if (profile.is_kesiswaan || profile.is_admin) return true;
      if (profile.is_walas && profile.kelas_walas) {
        return (
          viewingDetailSiswa.kelas?.trim().toLowerCase() ===
          profile.kelas_walas.trim().toLowerCase()
        );
      }
      return false;
    }, [viewingDetailSiswa, profile]);

    const [viewingDetailGroup, setViewingDetailGroup] = useState(null);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    const [showSuratModal, setShowSuratModal] = useState(false);
    const [suratForm, setSuratForm] = useState({
      nomorSurat: '',
      tanggalPertemuan: '',
      waktu: '09.00 WITA s.d. selesai',
      tempat: 'Ruang BK / Kesiswaan',
      catatan: ''
    });

    // Susun tab dinamis sesuai peran
    const availableTabs = useMemo(() => {
      const tabs = ['Harian', 'Bulanan'];
      if (profile?.is_kesiswaan || profile?.is_admin || profile?.is_kepsek) {
        tabs.push('Kesiswaan');
      }
      if (profile?.is_walas && profile?.kelas_walas) tabs.push('Kelas Saya');
      if (profile?.is_gw) tabs.push('Bimbingan Saya');
      tabs.push('Per Siswa');
      return tabs;
    }, [profile]);

    const summaryHarian = useMemo(() => {
      const groups = {};
      laporanHarian.forEach((item) => {
        const dateStr = new Date(item.timestamp).toDateString();
        if (!groups[dateStr]) {
          groups[dateStr] = {
            rawDate: dateStr,
            formattedDate: new Date(item.timestamp).toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            }),
            totalKasus: 0,
            totalAbsen: 0,
            totalDenda: 0,
            activeTlCount: 0,
            items: []
          };
        }
        groups[dateStr].totalKasus += 1;
        if (item.tipe === 'Absensi') groups[dateStr].totalAbsen += 1;
        if (item.statusTl === 'menunggu' || item.statusTl === 'proses') {
          groups[dateStr].activeTlCount += 1;
        }
        groups[dateStr].totalDenda += item.totalDenda || 0;
        groups[dateStr].items.push(item);
      });
      return Object.values(groups).sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
    }, [laporanHarian]);

    const summaryBulanan = useMemo(() => {
      const groups = {};
      laporanHarian.forEach((item) => {
        const date = new Date(item.timestamp);
        const monthYear = date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
        if (!groups[monthYear]) {
          groups[monthYear] = {
            namaBulan: monthYear,
            totalKasus: 0,
            totalAbsen: 0,
            totalDenda: 0,
            activeTlCount: 0,
            items: [],
            firstTimestamp: item.timestamp
          };
        }
        groups[monthYear].totalKasus += 1;
        if (item.tipe === 'Absensi') groups[monthYear].totalAbsen += 1;
        if (item.statusTl === 'menunggu' || item.statusTl === 'proses') {
          groups[monthYear].activeTlCount += 1;
        }
        groups[monthYear].totalDenda += item.totalDenda || 0;
        groups[monthYear].items.push(item);
      });
      return Object.values(groups).sort((a, b) => b.firstTimestamp - a.firstTimestamp);
    }, [laporanHarian]);

    // Helper membangun statistik lengkap per daftar siswa master
    const buildStudentSummaries = useCallback(
      (studentMasterList) => {
        return studentMasterList.map((s) => {
          const logs = laporanHarian.filter(
            (l) =>
              l.nama?.trim().toLowerCase() === s.nama?.trim().toLowerCase() &&
              l.kelas?.trim().toLowerCase() === s.kelas?.trim().toLowerCase()
          );
          const totalAbsen = logs.filter((l) => l.tipe === 'Absensi').length;
          const totalPelanggaran = logs.filter((l) => l.tipe !== 'Absensi').length;
          const totalDenda = logs.reduce((acc, l) => acc + (l.totalDenda || 0), 0);
          const latestTimestamp = logs.length > 0 ? Math.max(...logs.map((l) => Number(l.timestamp) || 0)) : 0;
          const totalHutang = logs.reduce((acc, l) => acc + parseHutangNominal(l.detail), 0);
          const activeTlCount = logs.filter(
            (l) => l.statusTl === 'menunggu' || l.statusTl === 'proses'
          ).length;

          return {
            id: s.id,
            nama: s.nama,
            kelas: s.kelas,
            guruWali: s.guru_wali || '-',
            totalKasus: logs.length,
            totalAbsen,
            totalPelanggaran,
            totalDenda,
            totalHutang,
            activeTlCount,
            items: logs
          };
        });
      },
      [laporanHarian]
    );

    // Data Sub-tab Kelas Saya (Wali Kelas)
    const kelasSayaData = useMemo(() => {
      if (!profile?.is_walas || !profile?.kelas_walas) return { list: [], allLogs: [] };
      const targetKelas = profile.kelas_walas.trim().toLowerCase();
      const siswaKelas = dataSiswa.filter(
        (s) => s.kelas?.trim().toLowerCase() === targetKelas
      );
      const list = buildStudentSummaries(siswaKelas).sort(
        (a, b) => b.activeTlCount - a.activeTlCount || b.totalKasus - a.totalKasus || a.nama.localeCompare(b.nama)
      );
      const allLogs = laporanHarian.filter(
        (l) => l.kelas?.trim().toLowerCase() === targetKelas
      );
      return { list, allLogs };
    }, [profile, dataSiswa, laporanHarian, buildStudentSummaries]);

    // Data Sub-tab Bimbingan Saya (Guru Wali)
    const bimbinganSayaData = useMemo(() => {
      if (!profile?.is_gw || !profile?.nama) return { list: [], allLogs: [] };
      const targetGw = profile.nama.trim().toLowerCase();
      const siswaBinaan = dataSiswa.filter(
        (s) => s.guru_wali?.trim().toLowerCase() === targetGw
      );
      const list = buildStudentSummaries(siswaBinaan).sort(
        (a, b) => b.activeTlCount - a.activeTlCount || b.totalKasus - a.totalKasus || a.nama.localeCompare(b.nama)
      );
      const allLogs = list.flatMap((s) => s.items);
      return { list, allLogs };
    }, [profile, dataSiswa, buildStudentSummaries]);
    // Data Sub-tab Kesiswaan (Seluruh Siswa Bermasalah / TL Aktif Lintas Kelas)
    const kesiswaanData = useMemo(() => {
      if (!(profile?.is_kesiswaan || profile?.is_admin || profile?.is_kepsek)) {
        return { list: [], allLogs: [] };
      }
      // Ambil semua siswa yang memiliki catatan kasus/pelanggaran atau TL aktif
      const list = buildStudentSummaries(dataSiswa)
        .filter((s) => s.totalKasus > 0 || s.activeTlCount > 0)
        .sort(
          (a, b) =>
            b.activeTlCount - a.activeTlCount ||
            b.totalPelanggaran - a.totalPelanggaran ||
            b.totalKasus - a.totalKasus
        );
      const allLogs = laporanHarian.filter(
        (l) => l.statusTl === 'menunggu' || l.statusTl === 'proses' || l.tipe !== 'Absensi'
      );
      return { list, allLogs };
    }, [profile, dataSiswa, laporanHarian, buildStudentSummaries]);
    // Data Sub-tab Per Siswa (Semua Siswa Sekolah)
    const summaryPerSiswa = useMemo(() => {
      const groups = {};
      laporanHarian.forEach((item) => {
        const key = `${item.nama}-${item.kelas}`;
        if (!groups[key]) {
          groups[key] = {
            nama: item.nama,
            kelas: item.kelas,
            totalKasus: 0,
            totalAbsen: 0,
            totalPelanggaran: 0,
            totalDenda: 0,
            totalHutang: 0,
            activeTlCount: 0,
            latestTimestamp: 0,
            items: []
          };
        }
        groups[key].totalKasus += 1;
        if (item.tipe === 'Absensi') groups[key].totalAbsen += 1;
        else groups[key].totalPelanggaran += 1;
        if (item.statusTl === 'menunggu' || item.statusTl === 'proses') {
          groups[key].activeTlCount += 1;
        }
        groups[key].totalDenda += item.totalDenda || 0;
        groups[key].totalHutang += parseHutangNominal(item.detail);

        const itemTs = Number(item.timestamp) || 0;
        if (itemTs > groups[key].latestTimestamp) {
          groups[key].latestTimestamp = itemTs;
        }

        groups[key].items.push(item);
      });
      return Object.values(groups).filter(
        (s) =>
          s.nama.toLowerCase().includes(rekapSearchSiswa.toLowerCase()) ||
          s.kelas.toLowerCase().includes(rekapSearchSiswa.toLowerCase())
      );
    }, [laporanHarian, rekapSearchSiswa]);

    const clearDetailViews = useCallback(() => {
      setViewingDetailDate(null);
      setViewingDetailMonth(null);
      setViewingDetailSiswa(null);
      setViewingDetailGroup(null);
      setShowExportMenu(false);
    }, []);

    const handleDelete = useCallback(
      (id, name) => {
        confirmDelete(id, name);
      },
      [confirmDelete]
    );

    const handleEdit = useCallback(
      (item) => {
        openEditModal(item);
      },
      [openEditModal]
    );

    const currentDetail =
      viewingDetailDate || viewingDetailMonth || viewingDetailSiswa || viewingDetailGroup;

    const liveDetailItems = useMemo(() => {
      if (!currentDetail) return [];
      const currentIds = new Set(currentDetail.items.map((i) => i.id));
      return laporanHarian.filter((l) => currentIds.has(l.id));
    }, [currentDetail, laporanHarian]);

    const liveTotalDenda = useMemo(
      () => liveDetailItems.reduce((sum, i) => sum + (i.totalDenda || 0), 0),
      [liveDetailItems]
    );

    const liveTotalHutang = useMemo(
      () => liveDetailItems.reduce((sum, i) => sum + parseHutangNominal(i.detail), 0),
      [liveDetailItems]
    );

    const handleCopyWhatsAppText = useCallback(() => {
      if (!currentDetail || !liveDetailItems.length) {
        showModal("Tidak ada data untuk disalin.", true);
        return;
      }

      let headerText = `*LAPORAN PIKET & PEMBINAAN*\n*${kopSurat.sekolah}*\n`;
      if (currentDetail.formattedDate) headerText += `Tanggal: _${currentDetail.formattedDate}_\n`;
      if (currentDetail.namaBulan) headerText += `Bulan: _${currentDetail.namaBulan}_\n`;
      if (currentDetail.groupTitle) headerText += `Rekap: _${currentDetail.groupTitle}_\n`;
      if (currentDetail.nama) headerText += `Siswa: _${currentDetail.nama} (${currentDetail.kelas})_\n`;
      headerText += `-------------------------------------------\n\n`;

      let contentText = "";
      liveDetailItems.forEach((item, idx) => {
        const statusTlText = formatStatusTl(item);
        contentText += `${idx + 1}. *${item.nama}* (${item.kelas})\n`;
        contentText += `   Tipe: _${item.tipe}_\n`;
        contentText += `   Keterangan: ${item.detail || '-'}\n`;
        if (item.tipe === "Kasus" && item.tindakLanjut) {
          contentText += `   Penanganan Piket: ${item.tindakLanjut}\n`;
        }
        if (statusTlText) {
          contentText += `   Status Pembinaan: *${statusTlText}*${
            item.pemicuTl ? ` (${item.pemicuTl})` : ''
          }\n`;
          if (item.catatanTl) {
            contentText += `   Riwayat Bina: _"${item.catatanTl.replace(/\n/g, ' | ')}"_\n`;
          }
        }
        if (item.totalDenda > 0) {
          contentText += `   Denda Dibayar: Rp ${item.totalDenda.toLocaleString('id-ID')}\n`;
        }
        contentText += `\n`;
      });

      if (liveTotalDenda > 0) {
        contentText += `*Total Denda Lunas:* Rp ${liveTotalDenda.toLocaleString('id-ID')}\n`;
      }
      if (liveTotalHutang > 0) {
        contentText += `*Total Sisa Hutang:* Rp ${liveTotalHutang.toLocaleString('id-ID')}\n`;
      }

      const finalMessage = `${headerText}${contentText}\n_Laporan diunggah otomatis via e-Piket SMP_`;
      copyToClipboard(finalMessage, showModal);
    }, [currentDetail, liveDetailItems, liveTotalDenda, liveTotalHutang, kopSurat, showModal]);

    const handleExportPDF = useCallback(async () => {
      if (!currentDetail || !liveDetailItems.length) return;

      setIsExporting(true);
      try {
        const label =
          currentDetail.formattedDate ||
          currentDetail.namaBulan ||
          currentDetail.groupTitle ||
          `${currentDetail.nama || 'Siswa'} (${currentDetail.kelas || '-'})`;

        await exportRekapPDF({
          items: liveDetailItems,
          title: label,
          kopSurat: kopSurat || {},
          profile: profile || {}
        });
      } catch (error) {
        console.error('PDF Export Error:', error);
        showModal(`Gagal mengekspor PDF: ${error.message || 'Terjadi kesalahan.'}`, true);
      } finally {
        setIsExporting(false);
        setShowExportMenu(false);
      }
    }, [currentDetail, liveDetailItems, kopSurat, profile, showModal]);

    const handleExportExcel = useCallback(async () => {
      if (!currentDetail || !liveDetailItems.length) return;

      setIsExporting(true);
      try {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
        const XLSX = window.XLSX;

        const worksheetData = liveDetailItems.map((i) => ({
          Tanggal: new Date(i.timestamp).toLocaleDateString('id-ID'),
          Nama: i.nama,
          Kelas: i.kelas,
          Tipe: i.tipe,
          Detail: i.detail || '-',
          "Denda Lunas": i.totalDenda || 0,
          "Sisa Hutang": parseHutangNominal(i.detail),
          "Penanganan Piket": i.tindakLanjut || "-",
          "Status Pembinaan": formatStatusTl(i) || "-",
          "Pemicu TL": i.pemicuTl || "-",
          "Riwayat Pembinaan": i.catatanTl || "-",
          "Dicatat Oleh": i.dicatatOleh || "-"
        }));

        const label =
          currentDetail.formattedDate ||
          currentDetail.namaBulan ||
          currentDetail.groupTitle ||
          `${currentDetail.nama}_${currentDetail.kelas}`;

        const worksheet = XLSX.utils.json_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan e-Piket");
        XLSX.writeFile(workbook, `Rekap_${label}.xlsx`);
      } catch (error) {
        console.error('Excel Export Error:', error);
        showModal("Gagal mengekspor Excel.", true);
      } finally {
        setIsExporting(false);
        setShowExportMenu(false);
      }
    }, [currentDetail, liveDetailItems, showModal]);

    const handlePrint = useCallback(() => {
      window.print();
    }, []);

    const handleOpenSuratModal = useCallback(() => {
      if (!viewingDetailSiswa) return;
      const tahun = new Date().getFullYear();
      const ringkasanDefault =
        liveDetailItems.length > 0
          ? liveDetailItems
              .slice(0, 5)
              .map((r) => `${r.detail || r.tipe} (${new Date(r.timestamp).toLocaleDateString('id-ID')})`)
              .join('; ')
          : 'Pembinaan ketertiban dan kedisiplinan siswa';

      setSuratForm({
        nomorSurat: `421.3 / ....... / KES-BK / ${tahun}`,
        tanggalPertemuan: '',
        waktu: '09.00 WITA s.d. selesai',
        tempat: 'Ruang BK / Kesiswaan',
        catatan: ringkasanDefault
      });
      setShowSuratModal(true);
    }, [viewingDetailSiswa, liveDetailItems]);

    const handleConfirmExportSuratPanggilan = useCallback(async () => {
      if (!viewingDetailSiswa) return;
      if (!suratForm.tanggalPertemuan) {
        showModal('Pilih tanggal pertemuan terlebih dahulu.', true);
        return;
      }

      const tglObj = new Date(`${suratForm.tanggalPertemuan}T00:00:00`);
      const hariTanggalFormatted = tglObj.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });

      setIsExporting(true);
      try {
        await exportSuratPanggilanPDF({
          siswaNama: viewingDetailSiswa.nama,
          siswaKelas: viewingDetailSiswa.kelas,
          riwayat: liveDetailItems,
          kopSurat: kopSurat || {},
          profile: profile || {},
          jadwalPertemuan: {
            nomorSurat: suratForm.nomorSurat,
            hariTanggal: hariTanggalFormatted,
            waktu: suratForm.waktu,
            tempat: suratForm.tempat,
            catatan: suratForm.catatan
          }
        });
        setShowSuratModal(false);
      } catch (error) {
        console.error('Surat Panggilan PDF Error:', error);
        showModal('Gagal membuat Surat Panggilan PDF.', true);
      } finally {
        setIsExporting(false);
      }
    }, [viewingDetailSiswa, suratForm, liveDetailItems, kopSurat, profile, showModal]);

    // Komponen render daftar siswa per role (Kelas Saya / Bimbingan Saya)
    const renderRoleStudentList = (studentList, groupTitle, emptyMsg) => {
      const filtered = studentList.filter(
        (s) =>
          s.nama.toLowerCase().includes(rekapSearchSiswa.toLowerCase()) ||
          s.kelas.toLowerCase().includes(rekapSearchSiswa.toLowerCase())
      );

      const allItems = studentList.flatMap((s) => s.items);

      return (
        <div className="space-y-3 animate-in">
          {/* Tombol Tarik Rekap Keseluruhan Kelas / Bimbingan (1 Semester) */}
          {allItems.length > 0 && (
            <button
              onClick={() =>
                setViewingDetailGroup({
                  groupTitle,
                  items: allItems
                })
              }
              className="w-full bg-gradient-to-r from-sky-600 to-blue-700 text-white p-4 rounded-2xl shadow-md flex items-center justify-between active:scale-[0.98] transition-all"
            >
              <div className="text-left">
                <p className="text-xs font-black uppercase tracking-wider">
                  Tarik Rekap {groupTitle}
                </p>
                <p className="text-[10px] font-bold text-sky-100 mt-0.5">
                  Unduh Excel / PDF / Cetak seluruh riwayat ({allItems.length} catatan)
                </p>
              </div>
              <FileDown size={20} className="shrink-0 text-yellow-300" />
            </button>
          )}

          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"
              size={16}
            />
            <input
              type="text"
              placeholder="Cari nama siswa..."
              className="w-full bg-white p-3.5 pl-11 rounded-2xl text-xs font-bold border border-sky-50 outline-none shadow-sm"
              value={rekapSearchSiswa}
              onChange={(e) => setRekapSearchSiswa(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-8 text-xs font-bold text-slate-400 italic bg-white rounded-2xl border border-sky-50">
              {emptyMsg}
            </div>
          ) : (
            filtered.map((siswaData) => (
              <button
                key={siswaData.id || `${siswaData.nama}-${siswaData.kelas}`}
                onClick={() => setViewingDetailSiswa(siswaData)}
                className="w-full text-left bg-white p-4 rounded-[1.8rem] border border-sky-50 shadow-sm flex items-center justify-between active:scale-[0.98] transition-all"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-black text-sky-950 truncate">
                      {siswaData.nama}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">
                      ({siswaData.kelas})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] font-bold text-slate-500">
                      {siswaData.totalAbsen} Absen &bull; {siswaData.totalPelanggaran} Pelanggaran/Kasus
                      {siswaData.latestTimestamp > 0 && (
                        <p className="text-[9px] font-bold text-slate-400 mt-1 flex items-center gap-1">
                          <Calendar size={9} className="text-sky-500" />
                          Terakhir: {formatTanggalSingkat(siswaData.latestTimestamp)}
                        </p>
                      )}
                    </span>
                    {siswaData.activeTlCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                        {siswaData.activeTlCount} TL Aktif
                      </span>
                    ) : siswaData.totalKasus === 0 ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase">
                        <CheckCircle2 size={9} /> Aman
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="text-right flex flex-col items-end shrink-0">
                  {siswaData.totalHutang > 0 ? (
                    <span className="text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
                      Hutang {formatRupiah(siswaData.totalHutang).replace(',00', '')}
                    </span>
                  ) : siswaData.totalDenda > 0 ? (
                    <span className="text-xs font-black text-sky-900">
                      {formatRupiah(siswaData.totalDenda).replace(',00', '')}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-300">Rp 0</span>
                  )}
                  <ChevronRight size={14} className="text-slate-300 mt-1" />
                </div>
              </button>
            ))
          )}
        </div>
      );
    };

    const detailTitle =
      currentDetail?.formattedDate ||
      currentDetail?.namaBulan ||
      currentDetail?.groupTitle ||
      (currentDetail?.nama ? `${currentDetail.nama} (${currentDetail.kelas})` : '');

    return (
      <div className="space-y-3 animate-in">
        {!currentDetail && (
          <div className="flex items-center gap-3 py-0 px-1 print:hidden">
            <ClipboardList className="text-slate-800" size={20} strokeWidth={1.5} />
            <h3 className="text-lg font-black text-slate-900 leading-none">Pusat Laporan</h3>
          </div>
        )}

        {currentDetail ? (
          <div className="space-y-4 pb-10 animate-in">
            <div className="flex items-center justify-between sticky top-0 bg-[#F8FBFF]/90 backdrop-blur-md py-4 z-10 print:hidden">
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <button
                  onClick={clearDetailViews}
                  className="h-9 w-9 bg-white border border-sky-50 rounded-lg flex items-center justify-center text-sky-900 shadow-sm shrink-0"
                  aria-label="Kembali"
                >
                  <ArrowLeft size={16} />
                </button>
                <h4 className="text-sm font-black text-sky-950 truncate">{detailTitle}</h4>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleCopyWhatsAppText}
                  className="h-9 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-1.5 shadow-md"
                  title="Salin ke WhatsApp"
                >
                  <Share2 size={14} />
                  <span className="text-[10px] font-bold uppercase hidden sm:inline">WA</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="h-9 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg flex items-center gap-1.5 shadow-md"
                >
                  <FileText size={14} />
                  <span className="text-[10px] font-bold uppercase">Cetak</span>
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShowExportMenu(!showExportMenu)}
                    disabled={isExporting}
                    className="h-9 px-3 bg-sky-600 text-white rounded-lg flex items-center gap-1.5 shadow-md"
                  >
                    {isExporting ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <FileDown size={14} />
                    )}
                    <span className="text-[10px] font-bold uppercase">Unduh</span>
                  </button>

                  {showExportMenu && (
                    <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-2xl shadow-xl border border-sky-100 p-2 z-50">
                      <button
                        onClick={handleExportPDF}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-rose-50 flex items-center gap-2.5"
                      >
                        <FileText size={15} className="text-rose-500" />
                        <span className="text-xs font-bold">Unduh PDF</span>
                      </button>
                      <button
                        onClick={handleExportExcel}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50 flex items-center gap-2.5"
                      >
                        <FileSpreadsheet size={15} className="text-emerald-500" />
                        <span className="text-xs font-bold">Unduh Excel</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Kartu Ringkasan Khusus saat Melihat Detail Per Siswa */}
            {viewingDetailSiswa && (
              <div className="bg-white p-4 rounded-[2rem] border border-sky-100 shadow-sm space-y-3 print:hidden">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-sky-950">
                      Ringkasan Rekam Jejak Siswa
                    </p>
                    {viewingDetailSiswa.guruWali && viewingDetailSiswa.guruWali !== '-' && (
                      <p className="text-[10px] font-bold text-slate-400">
                        Guru Wali: {viewingDetailSiswa.guruWali}
                      </p>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[10px] font-black">
                    {liveDetailItems.length} Total Catatan
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 bg-rose-50/70 rounded-xl border border-rose-100">
                    <p className="text-[9px] font-black uppercase text-rose-600">Absensi</p>
                    <p className="text-sm font-black text-rose-950">
                      {liveDetailItems.filter((i) => i.tipe === 'Absensi').length}x
                    </p>
                  </div>
                  <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-100">
                    <p className="text-[9px] font-black uppercase text-emerald-700">Denda Lunas</p>
                    <p className="text-xs font-black text-emerald-950 truncate">
                      {formatRupiah(liveTotalDenda).replace(',00', '')}
                    </p>
                  </div>
                  <div className="p-2.5 bg-orange-50/70 rounded-xl border border-orange-100">
                    <p className="text-[9px] font-black uppercase text-orange-700 flex items-center gap-0.5">
                      <Wallet size={9} /> Hutang
                    </p>
                    <p className="text-xs font-black text-orange-950 truncate">
                      {formatRupiah(liveTotalHutang).replace(',00', '')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div id="printable-area" className="space-y-3">
              {kopSurat?.masterKopImage ? (
                <div className="hidden print:block pb-3 mb-4">
                  <img
                    src={kopSurat.masterKopImage}
                    alt="Kop Surat Sekolah"
                    className="w-full h-auto max-h-40 object-contain"
                  />
                </div>
              ) : (
                <div className="hidden print:block text-center pb-4 mb-6 print:kop-garis">
                  <h3 className="text-xs font-bold uppercase tracking-wide m-0">
                    {kopSurat?.instansi}
                  </h3>
                  <h2 className="text-sm font-bold uppercase tracking-wide m-0 mt-0.5">
                    {kopSurat?.dinas}
                  </h2>
                  <h1 className="text-lg font-black uppercase tracking-wider text-slate-900 m-0 mt-1">
                    {kopSurat?.sekolah}
                  </h1>
                  <p className="text-[9px] font-medium mt-1 text-slate-600 m-0">
                    {kopSurat?.alamat}
                  </p>
                </div>
              )}

              <div className="hidden print:block mb-4 border-b border-slate-300 pb-2">
                <h2 className="text-sm font-black uppercase text-slate-900">
                  REKAPITULASI PIKET & PEMBINAAN - {detailTitle}
                </h2>
                <p className="text-[10px] text-slate-500">
                  Dicetak pada: {new Date().toLocaleString('id-ID')} | Jumlah Catatan: {liveDetailItems.length}
                </p>
              </div>

              {liveDetailItems.length === 0 ? (
                <div className="text-center py-8 text-xs font-bold text-slate-400 italic bg-white rounded-2xl border border-sky-50">
                  Tidak ada catatan pada rincian ini.
                </div>
              ) : (
                liveDetailItems.map((item) => (
                  <RekapCard
                    key={item.id}
                    item={item}
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                    profile={profile}
                  />
                ))
              )}

              {(liveTotalDenda > 0 || liveTotalHutang > 0) && (
                <div className="bg-white p-4 rounded-2xl border border-sky-100 flex flex-wrap justify-between items-center gap-2 text-xs font-black">
                  {liveTotalDenda > 0 && (
                    <span className="text-emerald-700">
                      Total Denda Lunas: {formatRupiah(liveTotalDenda)}
                    </span>
                  )}
                  {liveTotalHutang > 0 && (
                    <span className="text-orange-600">
                      Total Sisa Hutang: {formatRupiah(liveTotalHutang)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {canPrintSuratPanggilan && (
              <button
                type="button"
                onClick={handleOpenSuratModal}
                disabled={isExporting}
                className="w-full py-3 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50 print:hidden"
              >
                <FileText size={14} />
                <span>Atur & Unduh Surat Panggilan Orang Tua (PDF)</span>
              </button>
            )}

            <button
              onClick={clearDetailViews}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-500 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest print:hidden"
            >
              Tutup Detail
            </button>
          </div>
        ) : (
          <>
            {/* Sub-Tab Rekap Dinamis Sesuai Peran */}
            <div className="flex bg-white p-1 rounded-2xl border border-sky-50 gap-1 overflow-x-auto no-scrollbar print:hidden">
              {availableTabs.map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setRekapFilter(m);
                    setRekapSearchSiswa("");
                  }}
                  className={`py-2.5 px-3.5 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                    rekapFilter === m
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="space-y-3 pb-20 print:hidden">
              {rekapFilter === 'Harian' && (
                <div className="animate-in">
                  <div className="flex items-center gap-2 mb-4 bg-white p-3 rounded-2xl border border-sky-50 shadow-sm">
                    <div className="p-2 bg-sky-100 text-sky-600 rounded-lg">
                      <Calendar size={18} />
                    </div>
                    <div className="flex-1">
                      <input
                        type="date"
                        className="w-full text-xs font-black text-sky-900 outline-none bg-transparent"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                      />
                    </div>
                  </div>
                  {(filterDate
                    ? summaryHarian.filter(
                        (d) => d.rawDate === new Date(filterDate).toDateString()
                      )
                    : summaryHarian.slice(0, 10)
                  ).map((dayData, idx) => (
                    <button
                      key={idx}
                      onClick={() => setViewingDetailDate(dayData)}
                      className="w-full text-left bg-white p-4 rounded-[1.8rem] border border-sky-50 shadow-sm flex items-center justify-between mb-2 active:scale-[0.98] transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-11 w-11 bg-sky-50 text-sky-600 rounded-xl flex items-center justify-center">
                          <CalendarDays size={22} />
                        </div>
                        <div className="flex flex-col">
                          <h4 className="text-sm font-black text-sky-900 leading-none">
                            {dayData.formattedDate}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-black uppercase text-slate-400">
                              {dayData.totalKasus} Kasus
                            </span>
                            {dayData.activeTlCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[9px] font-black">
                                {dayData.activeTlCount} TL Aktif
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <p className="text-sm font-black text-sky-900">
                          {formatRupiah(dayData.totalDenda).replace(',00', '')}
                        </p>
                        <ChevronRight size={14} className="text-slate-200" />
                      </div>
                    </button>
                  ))}
                  {summaryHarian.length === 0 && (
                    <div className="text-center py-8 text-xs font-bold text-slate-400 italic bg-white rounded-2xl border border-sky-50">
                      Belum ada laporan piket tercatat.
                    </div>
                  )}
                </div>
              )}

              {rekapFilter === 'Bulanan' && (
                <div className="animate-in">
                  <div className="flex items-center gap-2 mb-4 bg-white p-3 rounded-2xl border border-sky-50 shadow-sm">
                    <div className="p-2 bg-sky-100 text-sky-600 rounded-lg">
                      <CalendarRange size={18} />
                    </div>
                    <div className="flex-1">
                      <input
                        type="month"
                        className="w-full text-xs font-black text-sky-900 outline-none bg-transparent"
                        value={filterMonth}
                        onChange={(e) => setFilterMonth(e.target.value)}
                      />
                    </div>
                  </div>
                  {(filterMonth
                    ? summaryBulanan.filter((d) => {
                        const dt = new Date(d.firstTimestamp);
                        return (
                          `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}` ===
                          filterMonth
                        );
                      })
                    : summaryBulanan.slice(0, 6)
                  ).map((monthData, idx) => (
                    <button
                      key={idx}
                      onClick={() => setViewingDetailMonth(monthData)}
                      className="w-full text-left bg-white p-4 rounded-[1.8rem] border border-sky-50 shadow-sm flex items-center justify-between mb-2 active:scale-[0.98] transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-11 w-11 bg-sky-50 rounded-xl flex items-center justify-center text-sky-600">
                          <CalendarSearch size={22} />
                        </div>
                        <div className="flex flex-col">
                          <h4 className="text-base font-black text-sky-900 leading-none">
                            {monthData.namaBulan}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-black uppercase text-slate-400">
                              {monthData.totalKasus} Kasus
                            </span>
                            {monthData.activeTlCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[9px] font-black">
                                {monthData.activeTlCount} TL Aktif
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <p className="text-base font-black text-sky-900">
                          {formatRupiah(monthData.totalDenda).replace(',00', '')}
                        </p>
                        <ChevronRight size={14} className="text-slate-200" />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {rekapFilter === 'Kelas Saya' && (
                <>
                  <div className="flex items-center gap-2 px-1">
                    <School size={14} className="text-emerald-600" />
                    <span className="text-[11px] font-black text-emerald-900 uppercase">
                      Kelas Perwalian {profile?.kelas_walas} ({kelasSayaData.list.length} Siswa)
                    </span>
                  </div>
                  {renderRoleStudentList(
                    kelasSayaData.list,
                    `Kelas ${profile?.kelas_walas}`,
                    `Belum ada siswa terdaftar di kelas ${profile?.kelas_walas}.`
                  )}
                </>
              )}

              {rekapFilter === 'Bimbingan Saya' && (
                <>
                  <div className="flex items-center gap-2 px-1">
                    <UserCheck size={14} className="text-indigo-600" />
                    <span className="text-[11px] font-black text-indigo-900 uppercase">
                      Siswa Bimbingan Guru Wali ({bimbinganSayaData.list.length} Siswa)
                    </span>
                  </div>
                  {renderRoleStudentList(
                    bimbinganSayaData.list,
                    `Bimbingan ${profile?.nama}`,
                    'Belum ada siswa binaan yang ditetapkan kepada Anda.'
                  )}
                </>
              )}

              {rekapFilter === 'Kesiswaan' && (
                <>
                  <div className="flex items-center gap-2 px-1">
                    <UserCheck size={14} className="text-purple-600" />
                    <span className="text-[11px] font-black text-purple-900 uppercase">
                      Monitoring Kesiswaan Lintas Kelas ({kesiswaanData.list.length} Siswa Tercatat)
                    </span>
                  </div>
                  {renderRoleStudentList(
                    kesiswaanData.list,
                    'Monitoring Kesiswaan Lintas Kelas',
                    'Belum ada catatan pelanggaran atau tindak lanjut aktif di sekolah.'
                  )}
                </>
              )}

              {rekapFilter === 'Per Siswa' && (
                <>
                  <div className="relative animate-in">
                    <Search
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"
                      size={16}
                    />
                    <input
                      type="text"
                      placeholder="Cari nama atau kelas siswa..."
                      className="w-full bg-white p-4 pl-11 rounded-2xl text-xs font-bold border border-sky-50 outline-none shadow-sm"
                      value={rekapSearchSiswa}
                      onChange={(e) => setRekapSearchSiswa(e.target.value)}
                    />
                  </div>
                  {(!rekapSearchSiswa
                    ? [...summaryPerSiswa].sort((a, b) => b.totalKasus - a.totalKasus).slice(0, 10)
                    : summaryPerSiswa
                  ).map((siswaData, idx) => (
                    <button
                      key={idx}
                      onClick={() => setViewingDetailSiswa(siswaData)}
                      className="w-full text-left bg-white p-4 rounded-[1.8rem] border border-sky-50 shadow-sm flex items-center justify-between mb-2 active:scale-[0.98] transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-11 w-11 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600">
                          <UserRound size={22} />
                        </div>
                        <div className="flex flex-col">
                          <h4 className="text-sm font-black text-sky-900 leading-none">
                            {siswaData.nama}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-slate-400">
                              {siswaData.kelas} • {siswaData.totalKasus} Kasus
                              {siswaData.latestTimestamp > 0 && (
                                <p className="text-[9px] font-bold text-slate-400 mt-1 flex items-center gap-1">
                                  <Calendar size={9} className="text-sky-500" />
                                  Terakhir: {formatTanggalSingkat(siswaData.latestTimestamp)}
                                </p>
                              )}
                            </span>
                            {siswaData.activeTlCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[9px] font-black">
                                {siswaData.activeTlCount} TL Aktif
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <p className="text-sm font-black text-sky-900">
                          {formatRupiah(siswaData.totalDenda).replace(',00', '')}
                        </p>
                        <ChevronRight size={14} className="text-slate-200" />
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          </>
        )}

      {showSuratModal && viewingDetailSiswa && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center px-5 print:hidden">
          <div
            className="absolute inset-0 bg-sky-950/50 backdrop-blur-sm"
            onClick={() => setShowSuratModal(false)}
          />
          <div className="relative bg-white rounded-[2rem] p-6 shadow-2xl w-full max-w-sm space-y-3.5 animate-in max-h-[90vh] overflow-y-auto">
            <div>
              <h4 className="text-base font-black text-sky-950">Atur Surat Panggilan</h4>
              <p className="text-[11px] font-bold text-slate-400">
                Siswa: <span className="text-slate-700">{viewingDetailSiswa.nama} ({viewingDetailSiswa.kelas})</span>
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">Nomor Surat</label>
              <input
                type="text"
                value={suratForm.nomorSurat}
                onChange={(e) => setSuratForm({ ...suratForm, nomorSurat: e.target.value })}
                className="w-full bg-slate-50 p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-purple-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Hari / Tanggal Pertemuan *
              </label>
              <input
                type="date"
                value={suratForm.tanggalPertemuan}
                onChange={(e) => setSuratForm({ ...suratForm, tanggalPertemuan: e.target.value })}
                className="w-full bg-slate-50 p-2.5 rounded-xl text-xs font-black border border-slate-200 outline-none focus:border-purple-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500">Waktu</label>
                <input
                  type="text"
                  value={suratForm.waktu}
                  onChange={(e) => setSuratForm({ ...suratForm, waktu: e.target.value })}
                  className="w-full bg-slate-50 p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-purple-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500">Tempat</label>
                <input
                  type="text"
                  value={suratForm.tempat}
                  onChange={(e) => setSuratForm({ ...suratForm, tempat: e.target.value })}
                  className="w-full bg-slate-50 p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Perihal / Ringkasan Catatan
              </label>
              <textarea
                rows={2}
                value={suratForm.catatan}
                onChange={(e) => setSuratForm({ ...suratForm, catatan: e.target.value })}
                className="w-full bg-slate-50 p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none focus:border-purple-400 resize-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSuratModal(false)}
                className="flex-1 bg-slate-100 text-slate-500 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmExportSuratPanggilan}
                disabled={isExporting}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md disabled:opacity-50"
              >
                {isExporting ? 'Membuat PDF...' : 'Unduh PDF'}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    );
  }
);

RekapView.displayName = 'RekapView';
export default RekapView;