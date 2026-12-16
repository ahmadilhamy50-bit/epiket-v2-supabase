import { memo, useMemo } from 'react';
import {
  CalendarDays,
  TrendingUp,
  Activity,
  UserX,
  AlertCircle,
  ShieldAlert,
  Clock,
  BellRing,
  Award,
  School,
  UserCheck,
  CheckCircle2,
  Building2,
  AlertTriangle
} from 'lucide-react';
import { formatRupiah, getHariIni, getTimeAgo } from '../lib/helpers';

const HomeView = memo(({ jadwalPiket, laporanHarian = [], dataSiswa = [], profile }) => {
  const isPureKepsek = Boolean(
    profile?.is_kepsek && !profile?.is_walas && !profile?.is_gw
  );

  const stats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    const todayLogs = laporanHarian.filter(
      (l) => new Date(l.timestamp).toDateString() === todayStr
    );

    const violationCounts = {};
    todayLogs
      .filter((l) => l.tipe === 'Pelanggaran')
      .forEach((log) => {
        if (log.detail) {
          log.detail.split(', ').forEach((d) => {
            if (!d.includes('Hutang:')) {
              violationCounts[d] = (violationCounts[d] || 0) + 1;
            }
          });
        }
      });

    const topViolations = Object.entries(violationCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([label, count]) => ({ label, count }));

    const activeTlList = laporanHarian.filter(
      (l) => l.statusTl === 'menunggu' || l.statusTl === 'proses'
    );

    const overdueCount = activeTlList.filter(
      (l) => now - (l.timestamp || now) > sevenDaysMs
    ).length;

    const studentMap = {};
    const classMap = {};

    laporanHarian.forEach((l) => {
      const key = `${l.nama}-${l.kelas}`;
      if (!studentMap[key]) {
        studentMap[key] = {
          nama: l.nama,
          kelas: l.kelas,
          totalCatatan: 0,
          hasActiveTl: false
        };
      }
      studentMap[key].totalCatatan += 1;
      if (l.statusTl === 'menunggu' || l.statusTl === 'proses') {
        studentMap[key].hasActiveTl = true;
      }

      if (l.kelas) {
        if (!classMap[l.kelas]) {
          classMap[l.kelas] = { kelas: l.kelas, total: 0, activeTl: 0 };
        }
        classMap[l.kelas].total += 1;
        if (l.statusTl === 'menunggu' || l.statusTl === 'proses') {
          classMap[l.kelas].activeTl += 1;
        }
      }
    });

    const topStudents = Object.values(studentMap)
      .sort((a, b) => b.totalCatatan - a.totalCatatan)
      .slice(0, 4);

    const rankingKelas = Object.values(classMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // Rekap Kinerja Pembinaan Guru Wali (untuk Kepsek)
    const gwMap = {};
    dataSiswa.forEach((s) => {
      if (!s.guru_wali) return;
      const gwName = s.guru_wali.trim();
      if (!gwMap[gwName]) {
        gwMap[gwName] = { nama: gwName, totalBinaan: 0, activeTl: 0, overdue: 0 };
      }
      gwMap[gwName].totalBinaan += 1;

      const siswaActiveLogs = activeTlList.filter(
        (l) =>
          l.nama?.trim().toLowerCase() === s.nama?.trim().toLowerCase() &&
          l.kelas?.trim().toLowerCase() === s.kelas?.trim().toLowerCase()
      );
      gwMap[gwName].activeTl += siswaActiveLogs.length;
      gwMap[gwName].overdue += siswaActiveLogs.filter(
        (l) => now - (l.timestamp || now) > sevenDaysMs
      ).length;
    });

    const kinerjaGw = Object.values(gwMap).sort(
      (a, b) => b.overdue - a.overdue || b.activeTl - a.activeTl
    );

    return {
      totalDenda: todayLogs.reduce((a, b) => a + (b.totalDenda || 0), 0),
      totalAbsen: todayLogs.filter((l) => l.tipe === 'Absensi').length,
      totalPelanggaranHariIni: todayLogs.filter((l) => l.tipe !== 'Absensi').length,
      activeTlCount: activeTlList.length,
      overdueCount,
      topViolations,
      topStudents,
      rankingKelas,
      kinerjaGw,
      recentActivities: laporanHarian.slice(0, 5)
    };
  }, [laporanHarian, dataSiswa]);

  // Statistik Khusus Wali Kelas
  const walasStats = useMemo(() => {
    if (!profile?.is_walas || !profile?.kelas_walas) return null;

    const targetKelas = profile.kelas_walas.trim().toLowerCase();
    const todayStr = new Date().toDateString();

    const siswaKelas = dataSiswa.filter(
      (s) => s.kelas?.trim().toLowerCase() === targetKelas
    );
    const laporanKelas = laporanHarian.filter(
      (l) => l.kelas?.trim().toLowerCase() === targetKelas
    );

    const absenHariIni = laporanKelas.filter(
      (l) => l.tipe === 'Absensi' && new Date(l.timestamp).toDateString() === todayStr
    ).length;

    const kasusAktif = laporanKelas.filter(
      (l) => l.statusTl === 'menunggu' || l.statusTl === 'proses'
    );

    const rekapSiswa = {};
    laporanKelas.forEach((l) => {
      const key = l.nama?.trim().toLowerCase();
      if (!rekapSiswa[key]) {
        rekapSiswa[key] = {
          nama: l.nama,
          totalCatatan: 0,
          activeTlCount: 0
        };
      }
      rekapSiswa[key].totalCatatan += 1;
      if (l.statusTl === 'menunggu' || l.statusTl === 'proses') {
        rekapSiswa[key].activeTlCount += 1;
      }
    });

    const perhatianKelas = Object.values(rekapSiswa)
      .sort((a, b) => b.activeTlCount - a.activeTlCount || b.totalCatatan - a.totalCatatan)
      .slice(0, 4);

    return {
      kelas: profile.kelas_walas,
      totalSiswa: siswaKelas.length,
      absenHariIni,
      kasusAktifCount: kasusAktif.length,
      perhatianKelas
    };
  }, [profile, dataSiswa, laporanHarian]);

  // Statistik Khusus Guru Wali
  const gwStats = useMemo(() => {
    if (!profile?.is_gw || !profile?.nama) return null;

    const targetGw = profile.nama.trim().toLowerCase();
    const siswaBinaan = dataSiswa.filter(
      (s) => s.guru_wali?.trim().toLowerCase() === targetGw
    );

    const detailBinaan = siswaBinaan.map((s) => {
      const logs = laporanHarian.filter(
        (l) =>
          l.nama?.trim().toLowerCase() === s.nama?.trim().toLowerCase() &&
          l.kelas?.trim().toLowerCase() === s.kelas?.trim().toLowerCase()
      );
      const activeTl = logs.filter(
        (l) => l.statusTl === 'menunggu' || l.statusTl === 'proses'
      ).length;

      return {
        id: s.id,
        nama: s.nama,
        kelas: s.kelas,
        totalCatatan: logs.length,
        activeTl
      };
    });

    detailBinaan.sort((a, b) => b.activeTl - a.activeTl || b.totalCatatan - a.totalCatatan);

    const totalPerluTl = detailBinaan.filter((b) => b.activeTl > 0).length;

    return {
      totalBinaan: detailBinaan.length,
      totalPerluTl,
      detailBinaan
    };
  }, [profile, dataSiswa, laporanHarian]);

  const todayName = getHariIni();
  const todayDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  // TAMPILAN KHUSUS KEPALA SEKOLAH (DASHBOARD MONITORING)
  if (isPureKepsek) {
    return (
      <div className="space-y-5 animate-in print:hidden">
        {/* Banner Monitoring Kepsek */}
        <div className="bg-gradient-to-br from-slate-800 to-sky-950 rounded-[2.5rem] p-5 text-white shadow-xl space-y-3">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 bg-amber-400/20 rounded-2xl text-amber-300">
              <Building2 size={28} />
            </div>
            <div>
              <p className="text-[10px] font-black text-amber-300 uppercase tracking-widest">
                Dashboard Monitoring Sekolah
              </p>
              <h2 className="text-lg font-black leading-tight">
                {todayName}, {todayDate}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
            <div>
              <p className="text-[9px] font-bold text-sky-200 uppercase">Absen Hari Ini</p>
              <p className="text-base font-black text-white">{stats.totalAbsen} Siswa</p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-sky-200 uppercase">Pelanggaran</p>
              <p className="text-base font-black text-amber-300">
                {stats.totalPelanggaranHariIni} Kasus
              </p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-sky-200 uppercase">Denda Hari Ini</p>
              <p className="text-sm font-black text-emerald-300 truncate">
                {formatRupiah(stats.totalDenda).replace(',00', '')}
              </p>
            </div>
          </div>
        </div>

        {/* Status Tindak Lanjut & Overdue */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-4 rounded-[1.8rem] border border-amber-100 shadow-sm">
            <p className="text-[9px] font-black text-amber-600 uppercase tracking-wider">
              Antrean Pembinaan
            </p>
            <p className="text-lg font-black text-amber-900 mt-0.5">
              {stats.activeTlCount} Kasus
            </p>
          </div>
          <div className="bg-white p-4 rounded-[1.8rem] border border-rose-100 shadow-sm">
            <p className="text-[9px] font-black text-rose-600 uppercase tracking-wider flex items-center gap-1">
              <AlertTriangle size={10} /> Overdue (&gt;7 Hari)
            </p>
            <p className="text-lg font-black text-rose-700 mt-0.5">
              {stats.overdueCount} Kasus
            </p>
          </div>
        </div>

        {/* Monitoring Kinerja Guru Wali */}
        {stats.kinerjaGw.length > 0 && (
          <div className="bg-white p-5 rounded-[2rem] border border-indigo-100 shadow-md space-y-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-100 rounded-lg text-indigo-700">
                <UserCheck size={16} />
              </div>
              <h3 className="font-black text-indigo-950 text-sm">
                Monitoring Pembinaan Guru Wali
              </h3>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar">
              {stats.kinerjaGw.map((gw, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-black text-slate-800 truncate">{gw.nama}</p>
                    <p className="text-[10px] font-bold text-slate-400">
                      {gw.totalBinaan} Siswa Binaan
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {gw.overdue > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black uppercase">
                        {gw.overdue} Overdue
                      </span>
                    )}
                    {gw.activeTl > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black">
                        {gw.activeTl} Aktif
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-black">
                        Terkendali
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ranking Kelas */}
        {stats.rankingKelas.length > 0 && (
          <div className="bg-white p-5 rounded-[2rem] border border-sky-100 shadow-md space-y-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-sky-100 rounded-lg text-sky-700">
                <School size={16} />
              </div>
              <h3 className="font-black text-sky-950 text-sm">Rekap Catatan Per Kelas</h3>
            </div>
            <div className="space-y-2">
              {stats.rankingKelas.map((k, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="font-black text-slate-700">
                    {idx + 1}. Kelas {k.kelas}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {k.activeTl > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-600 text-[9px] font-black">
                        {k.activeTl} TL Aktif
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-900 text-[10px] font-black">
                      {k.total} Catatan
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // TAMPILAN GURU PIKET / WALAS / GURU WALI / ADMIN
  return (
    <div className="space-y-5 animate-in print:hidden">
      {/* Banner Hari Ini & Petugas Piket */}
      <div className="bg-gradient-to-br from-sky-400 to-blue-800 rounded-[2.5rem] p-5 text-white shadow-xl shadow-sky-200 relative overflow-hidden">
        <div className="flex items-center gap-4">
          <div>
            <CalendarDays className="text-yellow-300 drop-shadow-sm" size={32} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-sky-200 uppercase tracking-wider mb-1">
              Hari Ini
            </p>
            <h2 className="text-xl font-black leading-none tracking-tight">
              {todayName}, {todayDate}
            </h2>
          </div>
        </div>

        <div className="h-0.5 bg-gradient-to-r from-transparent via-sky-400/50 to-transparent my-2" />

        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase text-sky-200 tracking-wider mb-2">
            Petugas Piket:
          </p>
          {jadwalPiket[todayName]?.length > 0 ? (
            jadwalPiket[todayName].map((n, i) => (
              <div key={i} className="flex items-center gap-3 py-0.5">
                <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
                <span className="font-bold text-sm tracking-wide text-white">{n}</span>
              </div>
            ))
          ) : (
            <div className="py-2">
              <p className="text-sm font-bold opacity-60 italic">- Tidak ada jadwal piket -</p>
            </div>
          )}
        </div>
      </div>

      {/* Kartu Ringkasan 3 Kolom Sekolah */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-3.5 rounded-[1.8rem] border border-sky-100 shadow-sm">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">
            Denda Hari Ini
          </p>
          <p className="text-sm font-black text-sky-900 truncate">
            {formatRupiah(stats.totalDenda).replace(',00', '')}
          </p>
        </div>
        <div className="bg-white p-3.5 rounded-[1.8rem] border border-sky-100 shadow-sm">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">
            Absen Hari Ini
          </p>
          <p className="text-sm font-black text-rose-500">{stats.totalAbsen} Siswa</p>
        </div>
        <div className="bg-white p-3.5 rounded-[1.8rem] border border-amber-100 shadow-sm">
          <div className="flex items-center gap-1 mb-1">
            <BellRing size={10} className="text-amber-500" />
            <p className="text-[9px] font-black text-amber-600 uppercase tracking-wider">
              Perlu Bina
            </p>
          </div>
          <p className="text-sm font-black text-amber-700">{stats.activeTlCount} Kasus</p>
        </div>
      </div>

      {/* PANEL DASHBOARD WALI KELAS */}
      {walasStats && (
        <div className="bg-white p-5 rounded-[2rem] border border-emerald-100 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-100 rounded-xl text-emerald-700">
                <School size={16} />
              </div>
              <div>
                <h3 className="font-black text-emerald-950 text-sm leading-tight">
                  Dashboard Wali Kelas {walasStats.kelas}
                </h3>
                <p className="text-[10px] font-bold text-slate-400">
                  Total {walasStats.totalSiswa} Siswa Terdaftar
                </p>
              </div>
            </div>
            {walasStats.kasusAktifCount > 0 ? (
              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase">
                {walasStats.kasusAktifCount} Perlu Bina
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">
                Terkendali
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-100">
              <p className="text-[9px] font-black uppercase text-emerald-700">
                Absen Kelas Hari Ini
              </p>
              <p className="text-base font-black text-emerald-950 mt-0.5">
                {walasStats.absenHariIni} Siswa
              </p>
            </div>
            <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-100">
              <p className="text-[9px] font-black uppercase text-amber-700">
                Pembinaan Aktif
              </p>
              <p className="text-base font-black text-amber-950 mt-0.5">
                {walasStats.kasusAktifCount} Kasus
              </p>
            </div>
          </div>

          {walasStats.perhatianKelas.length > 0 ? (
            <div className="space-y-2 pt-1">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                Monitoring Siswa Kelas {walasStats.kelas}
              </p>
              {walasStats.perhatianKelas.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <span className="text-xs font-black text-slate-800 truncate">{s.nama}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {s.activeTlCount > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                        {s.activeTlCount} TL Aktif
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 text-[9px] font-black">
                      {s.totalCatatan} Catatan
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-3 text-xs font-bold text-emerald-600 bg-emerald-50/40 rounded-xl">
              Belum ada catatan pelanggaran/absensi di kelas {walasStats.kelas}.
            </div>
          )}
        </div>
      )}

      {/* PANEL DASHBOARD GURU WALI (BINAAN PRIBADI) */}
      {gwStats && (
        <div className="bg-white p-5 rounded-[2rem] border border-indigo-100 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-100 rounded-xl text-indigo-700">
                <UserCheck size={16} />
              </div>
              <div>
                <h3 className="font-black text-indigo-950 text-sm leading-tight">
                  Dashboard Guru Wali
                </h3>
                <p className="text-[10px] font-bold text-slate-400">
                  {gwStats.totalBinaan} Siswa Binaan Lintas Kelas
                </p>
              </div>
            </div>
            {gwStats.totalPerluTl > 0 ? (
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                {gwStats.totalPerluTl} Perlu Pembinaan
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                Semua Aman
              </span>
            )}
          </div>

          {gwStats.detailBinaan.length > 0 ? (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 no-scrollbar">
              {gwStats.detailBinaan.map((b) => (
                <div
                  key={b.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    b.activeTl > 0
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-800 truncate">{b.nama}</p>
                    <p className="text-[10px] font-bold text-slate-400">Kelas {b.kelas}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {b.activeTl > 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                        {b.activeTl} Perlu Bina
                      </span>
                    ) : b.totalCatatan > 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[9px] font-black">
                        {b.totalCatatan} Riwayat
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase">
                        <CheckCircle2 size={10} /> Aman
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-xs font-bold text-slate-400 italic bg-slate-50 rounded-xl">
              Belum ada siswa binaan yang ditetapkan kepada Anda.
            </div>
          )}
        </div>
      )}

      {/* Siswa Perhatian Khusus (Umum Sekolah) */}
      {stats.topStudents.length > 0 && (
        <div className="bg-white p-5 rounded-[2rem] border border-rose-50 shadow-md">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-rose-100 rounded-lg text-rose-600">
              <Award size={16} />
            </div>
            <h3 className="font-black text-sky-900 text-sm">Siswa Perhatian Khusus</h3>
          </div>

          <div className="space-y-3">
            {stats.topStudents.slice(0, 3).map((s, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-5 h-5 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center text-[10px] font-black shrink-0">
                    {idx + 1}
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-black text-slate-800">{s.nama}</span>
                    <span className="text-[10px] font-bold text-slate-400 ml-1.5">({s.kelas})</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {s.hasActiveTl && (
                    <span
                      className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"
                      title="Ada Tindak Lanjut Aktif"
                    />
                  )}
                  <span className="text-[10px] font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">
                    {s.totalCatatan} Catatan
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tren Pelanggaran Hari Ini */}
      <div className="bg-white p-5 rounded-[2rem] border border-sky-50 shadow-md">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
            <TrendingUp size={16} />
          </div>
          <h3 className="font-black text-sky-900 text-sm">Tren Pelanggaran Hari Ini</h3>
        </div>

        {stats.topViolations.length > 0 ? (
          <div className="space-y-3">
            {stats.topViolations.map((v, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center text-[10px] font-bold">
                    {idx + 1}
                  </div>
                  <span className="text-xs font-bold text-slate-600 truncate max-w-[150px]">
                    {v.label}
                  </span>
                </div>
                <span className="text-xs font-black text-sky-900 bg-sky-50 px-2 py-0.5 rounded-md">
                  {v.count} Siswa
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-xs font-bold text-slate-400 italic bg-slate-50 rounded-xl">
            Belum ada data.
          </div>
        )}
      </div>

      {/* Aktivitas Terkini */}
      <div className="bg-white p-5 rounded-[2rem] border border-sky-50 shadow-md">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-sky-100 rounded-lg text-sky-600">
            <Activity size={16} />
          </div>
          <h3 className="font-black text-sky-900 text-sm">Aktivitas Terkini</h3>
        </div>

        {stats.recentActivities.length > 0 ? (
          <div className="space-y-4">
            {stats.recentActivities.map((log) => {
              const config = {
                Absensi: { icon: UserX, color: 'text-rose-500', bg: 'bg-rose-50' },
                Pelanggaran: { icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50' },
                Kasus: { icon: ShieldAlert, color: 'text-indigo-500', bg: 'bg-indigo-50' }
              }[log.tipe] || { icon: Clock, color: 'text-slate-400', bg: 'bg-slate-50' };
              const Icon = config.icon;

              return (
                <div key={log.id} className="flex gap-3 items-start group">
                  <div className={`p-2 rounded-xl ${config.bg} ${config.color} shrink-0`}>
                    <Icon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-xs font-black text-sky-950 truncate leading-none">
                          {log.nama}
                        </p>
                        {log.statusTl && log.statusTl !== 'none' && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase shrink-0 ${
                              log.statusTl === 'selesai'
                                ? 'bg-emerald-100 text-emerald-700'
                                : log.statusTl === 'proses'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {log.statusTl === 'selesai'
                              ? 'Selesai'
                              : log.statusTl === 'proses'
                              ? 'Proses'
                              : 'Perlu Bina'}
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] font-bold text-slate-300 shrink-0">
                        {getTimeAgo(log.timestamp)}
                      </span>
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 mt-1 truncate">
                      {log.tipe}: {log.detail || '-'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4 text-xs font-bold text-slate-400 italic bg-slate-50 rounded-xl">
            Belum ada aktivitas.
          </div>
        )}
      </div>
    </div>
  );
});

HomeView.displayName = 'HomeView';
export default HomeView;