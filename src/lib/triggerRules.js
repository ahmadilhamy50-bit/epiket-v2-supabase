const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;

// Helper: cek apakah 2 timestamp adalah hari sekolah berturut-turut (termasuk Jumat -> Senin)
function isConsecutiveSchoolDay(prevTs, currTs) {
  const prevDate = new Date(prevTs);
  const currDate = new Date(currTs);

  // Normalisasi ke jam 00:00:00 waktu lokal
  prevDate.setHours(0, 0, 0, 0);
  currDate.setHours(0, 0, 0, 0);

  const diffDays = Math.round((currDate - prevDate) / ONE_DAY_MS);
  if (diffDays === 1) return true;
  // Jika sebelumnya Jumat (5) dan sekarang Senin (1), selisih 3 hari tetap dianggap berturut-turut
  if (prevDate.getDay() === 5 && currDate.getDay() === 1 && diffDays === 3) {
    return true;
  }
  return false;
}

// Helper: memecah string pelanggaran (menghilangkan teks "(Hutang: ...)" jika ada)
function extractPelanggaranItems(detailStr = '') {
  const cleanStr = detailStr.split(' (Hutang:')[0];
  return cleanStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Mengevaluasi apakah input baru memicu Tindak Lanjut (statusTl = 'menunggu')
 * Mengembalikan { statusTl: 'menunggu' | 'none', pemicuTl: string }
 */
export function evaluateTrigger(newLog, laporanHarian = []) {
  // 1. Kasus Kategori Berat -> Langsung trigger
  if (newLog.tipe === 'Kasus' && newLog.kategori === 'berat') {
    return {
      statusTl: 'menunggu',
      pemicuTl: 'Kasus Kategori Berat',
    };
  }
  
  // 1b. Kasus Kategori Sedang kelipatan 2x -> Trigger TL
  if (newLog.tipe === 'Kasus' && newLog.kategori === 'sedang') {
    const kasusSedangSebelumnya = laporanHarian.filter(
      (item) =>
        item.nama.toLowerCase() === newLog.nama.toLowerCase() &&
        item.kelas.toLowerCase() === newLog.kelas.toLowerCase() &&
        item.tipe === 'Kasus' &&
        item.kategori === 'sedang'
    ).length;

    const totalSedang = kasusSedangSebelumnya + 1;
    if (totalSedang >= 2 && totalSedang % 2 === 0) {
      return {
        statusTl: 'menunggu',
        pemicuTl: `Kasus Sedang Berulang (${totalSedang}x)`,
      };
    }
  }

  // Ambil seluruh riwayat milik siswa yang sama
  const riwayatSiswa = laporanHarian.filter(
    (item) =>
      item.nama.toLowerCase() === newLog.nama.toLowerCase() &&
      item.kelas.toLowerCase() === newLog.kelas.toLowerCase()
  );

  // 2 & 3. Cek Aturan ABSENSI ALPA
  if (newLog.tipe === 'Absensi' && newLog.detail.trim().toLowerCase() === 'alpa') {
    const riwayatAlpa = riwayatSiswa
      .filter((item) => item.tipe === 'Absensi' && item.detail.trim().toLowerCase() === 'alpa')
      .sort((a, b) => a.timestamp - b.timestamp);

    const totalAlpa = riwayatAlpa.length + 1;

    // Cek Alpa 2x berturut-turut dengan catatan Alpa terakhir
    if (riwayatAlpa.length > 0) {
      const lastAlpa = riwayatAlpa[riwayatAlpa.length - 1];
      if (isConsecutiveSchoolDay(lastAlpa.timestamp, newLog.timestamp)) {
        return {
          statusTl: 'menunggu',
          pemicuTl: `Alpa 2x Berturut-turut (Total ${totalAlpa}x)`,
        };
      }
    }

    // Cek Alpa kumulatif kelipatan 5 (5x, 10x, dst.)
    if (totalAlpa >= 5 && totalAlpa % 5 === 0) {
      return {
        statusTl: 'menunggu',
        pemicuTl: `Alpa Kumulatif ${totalAlpa}x`,
      };
    }
  }

  // 4 & 5. Cek Aturan PELANGGARAN & KASUS
  if (newLog.tipe === 'Pelanggaran' || newLog.tipe === 'Kasus') {
    const batasSemingguLalu = newLog.timestamp - SEVEN_DAYS_MS;

    // 4. Cek pelanggaran yang sama >= 3x dalam 7 hari terakhir
    if (newLog.tipe === 'Pelanggaran') {
      const itemBaru = extractPelanggaranItems(newLog.detail);
      const pelanggaranSeminggu = riwayatSiswa.filter(
        (item) => item.tipe === 'Pelanggaran' && item.timestamp >= batasSemingguLalu
      );

      for (const namaPelanggaran of itemBaru) {
        let hitungMingguan = 1; // Termasuk input hari ini
        for (const lama of pelanggaranSeminggu) {
          const daftarLama = extractPelanggaranItems(lama.detail);
          if (daftarLama.includes(namaPelanggaran)) {
            hitungMingguan++;
          }
        }

        if (hitungMingguan >= 3 && hitungMingguan % 3 === 0) {
          return {
            statusTl: 'menunggu',
            pemicuTl: `3x "${namaPelanggaran}" dalam 7 Hari`,
          };
        }
      }
    }

    // 5. Cek Pelanggaran/Kasus kumulatif banyak (kelipatan 7x meski beda-beda jenis)
    const BATAS_KUMULATIF = 7;
    const totalDisiplinSebelumnya = riwayatSiswa.filter(
      (item) => item.tipe === 'Pelanggaran' || item.tipe === 'Kasus'
    ).length;

    const totalSekarang = totalDisiplinSebelumnya + 1;
    if (totalSekarang >= BATAS_KUMULATIF && totalSekarang % BATAS_KUMULATIF === 0) {
      return {
        statusTl: 'menunggu',
        pemicuTl: `Pelanggaran Kumulatif ${totalSekarang}x`,
      };
    }
  }

  return {
    statusTl: 'none',
    pemicuTl: '',
  };
}