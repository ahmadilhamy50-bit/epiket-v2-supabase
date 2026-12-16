import { loadScript, formatRupiah } from './helpers';

const formatStatusTl = (item) => {
  if (!item.statusTl || item.statusTl === 'none') return '';
  if (item.statusTl === 'menunggu') return 'Menunggu TL';
  if (item.statusTl === 'proses') return 'Proses Pembinaan';
  if (item.statusTl === 'selesai') return 'TL Selesai';
  return item.statusTl;
};

const parseHutangNominal = (detailStr = '') => {
  const match = detailStr.match(/Hutang:\s*Rp\s*([\d.,]+)/i);
  if (!match) return 0;
  const cleaned = match[1].replace(/[.,]/g, '');
  return parseInt(cleaned, 10) || 0;
};

/**
 * Inisialisasi jsPDF & plugin AutoTable secara aman
 */
const initJsPDF = async () => {
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');

  if (window.jspdf && window.jspdf.jsPDF && !window.jsPDF) {
    window.jsPDF = window.jspdf.jsPDF;
  }

  await loadScript(
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'
  );

  const JsPDFConstructor = window.jspdf?.jsPDF || window.jsPDF;
  if (!JsPDFConstructor) {
    throw new Error('Library jsPDF gagal dimuat. Periksa koneksi internet Anda.');
  }

  return new JsPDFConstructor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
};

/**
 * Menggambar Kop Surat Resmi (Prioritas: Gambar Master Kop Utuh -> Fallback Teks)
 */
const renderKopSuratPDF = (doc, kopSurat = {}, marginX = 15) => {
  const pageWidth = 210;
  const contentWidth = pageWidth - marginX * 2;

  // 1. Jika ada Gambar Master Kop Utuh
  if (kopSurat?.masterKopImage) {
    try {
      const imgProps = doc.getImageProperties(kopSurat.masterKopImage);
      const ratio = imgProps.height / imgProps.width;
      const calculatedHeight = Math.min(contentWidth * ratio, 42);
      const format = kopSurat.masterKopImage.includes('image/png') ? 'PNG' : 'JPEG';

      doc.addImage(kopSurat.masterKopImage, format, marginX, 12, contentWidth, calculatedHeight);
      return 12 + calculatedHeight + 6;
    } catch (err) {
      console.warn('Gagal menyisipkan gambar Master Kop ke PDF, beralih ke teks:', err);
    }
  }

  // 2. Fallback: Kop Surat Teks Standar
  const instansi = (kopSurat?.instansi || 'PEMERINTAH KABUPATEN / KOTA').toUpperCase();
  const dinas = (kopSurat?.dinas || 'DINAS PENDIDIKAN DAN KEBUDAYAAN').toUpperCase();
  const sekolah = (kopSurat?.sekolah || 'SMP NEGERI').toUpperCase();
  const alamat = kopSurat?.alamat || '-';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(instansi, 105, 15, { align: 'center' });
  doc.text(dinas, 105, 20, { align: 'center' });

  doc.setFontSize(13.5);
  doc.text(sekolah, 105, 26, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(alamat, 105, 31, { align: 'center' });

  // Garis Ganda Kop Surat mengikuti marginX
  doc.setLineWidth(0.8);
  doc.line(marginX, 34.5, pageWidth - marginX, 34.5);
  doc.setLineWidth(0.2);
  doc.line(marginX, 36, pageWidth - marginX, 36);

  return 44;
};

/**
 * Ekspor Laporan Rekapitulasi Piket & Pembinaan ke PDF
 */
export const exportRekapPDF = async ({ items = [], title = 'Rekapitulasi', kopSurat = {}, profile = {} }) => {
  if (!items.length) {
    throw new Error('Tidak ada data catatan untuk diekspor.');
  }

  const doc = await initJsPDF();
  const startY = renderKopSuratPDF(doc, kopSurat, 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`REKAPITULASI PIKET & PEMBINAAN - ${title.toUpperCase()}`, 15, startY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')} | Jumlah Catatan: ${items.length}`, 15, startY + 5);

  const tableHead = [['No', 'Tanggal', 'Nama Siswa', 'Kelas', 'Tipe', 'Detail Kejadian', 'Status Pembinaan', 'Denda']];
  const tableBody = items.map((i, idx) => {
    const st = formatStatusTl(i);
    const pembinaanCell = st
      ? `${st}${i.pemicuTl ? ` (${i.pemicuTl})` : ''}${i.catatanTl ? `\n${i.catatanTl}` : ''}`
      : '-';

    return [
      idx + 1,
      new Date(i.timestamp).toLocaleDateString('id-ID'),
      i.nama || '-',
      i.kelas || '-',
      i.tipe || '-',
      i.detail || '-',
      pembinaanCell,
      i.totalDenda > 0 ? formatRupiah(i.totalDenda).replace(',00', '') : '-'
    ];
  });

  const tableOptions = {
    head: tableHead,
    body: tableBody,
    startY: startY + 9,
    theme: 'striped',
    headStyles: { fillColor: [14, 116, 144], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { cellWidth: 20 },
      2: { cellWidth: 32 },
      3: { halign: 'center', cellWidth: 14 },
      4: { cellWidth: 20 },
      7: { halign: 'right', cellWidth: 22 }
    }
  };

  if (typeof doc.autoTable === 'function') {
    doc.autoTable(tableOptions);
  } else if (window.jspdf && typeof window.jspdf.autoTable === 'function') {
    window.jspdf.autoTable(doc, tableOptions);
  } else {
    throw new Error('Plugin autoTable tidak terpasang.');
  }

  let finalY = (doc.lastAutoTable?.finalY || 60) + 8;

  const totalDenda = items.reduce((sum, i) => sum + (i.totalDenda || 0), 0);
  const totalHutang = items.reduce((sum, i) => sum + parseHutangNominal(i.detail), 0);

  if (totalDenda > 0 || totalHutang > 0) {
    if (finalY > 250) {
      doc.addPage();
      finalY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    if (totalDenda > 0) {
      doc.text(`Total Denda Lunas : ${formatRupiah(totalDenda)}`, 15, finalY);
      finalY += 5;
    }
    if (totalHutang > 0) {
      doc.text(`Total Sisa Hutang : ${formatRupiah(totalHutang)}`, 15, finalY);
      finalY += 5;
    }
    finalY += 4;
  }

  if (finalY > 245) {
    doc.addPage();
    finalY = 20;
  }

  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Dicetak tanggal ${tanggalCetak}`, 160, finalY, { align: 'center' });
  doc.text('Petugas Piket / Kesiswaan,', 160, finalY + 5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(profile?.nama || '( ........................................ )', 160, finalY + 24, {
    align: 'center'
  });

  const safeFileName = `Laporan_${title.replace(/[/\\?%*:|"<>]/g, '-')}.pdf`;
  doc.save(safeFileName);
};

/**
 * Ekspor Surat Panggilan Orang Tua / Wali Siswa ke PDF
 * - Margin kiri & kanan: 3 cm (30 mm), area konten: 150 mm
 * - Paragraf isi: Justify (rata kiri-kanan)
 * - Jadwal pertemuan dinamis (Hari/Tanggal, Waktu, Tempat)
 * - Penandatangan rata tengah (tab center)
 */
export const exportSuratPanggilanPDF = async ({
  siswaNama,
  siswaKelas,
  riwayat = [],
  kopSurat = {},
  profile = {},
  jadwalPertemuan = {}
}) => {
  const doc = await initJsPDF();

  // Margin Kiri & Kanan 3 cm (30 mm) pada kertas A4 (210 mm) -> area konten 150 mm
  const marginLeft = 30;
  const marginRight = 30;
  const pageWidth = 210;
  const rightEdge = pageWidth - marginRight; // 180 mm
  const contentWidth = pageWidth - marginLeft - marginRight; // 150 mm

  const startY = renderKopSuratPDF(doc, kopSurat, marginLeft);

  const tahun = new Date().getFullYear();
  const tanggalSurat = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const nomorSurat =
    jadwalPertemuan?.nomorSurat?.trim() || `421.3 / ....... / KES-BK / ${tahun}`;
  const hariTanggalText = jadwalPertemuan?.hariTanggal || '............................................';
  const waktuText = jadwalPertemuan?.waktu || '09.00 WITA s.d. selesai';
  const tempatText = jadwalPertemuan?.tempat || 'Ruang BK / Kesiswaan';

  const defaultCatatan =
    riwayat.length > 0
      ? riwayat
          .slice(0, 5)
          .map((r) => `${r.detail || r.tipe} (${new Date(r.timestamp).toLocaleDateString('id-ID')})`)
          .join('; ')
      : 'Pembinaan ketertiban dan kedisiplinan siswa';
  const catatanText = jadwalPertemuan?.catatan?.trim() || defaultCatatan;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const lineHeight = 5.5;

  // Header Nomor Surat & Tanggal Surat
  let curY = startY + 2;
  doc.text('Nomor', marginLeft, curY);
  doc.text(':', marginLeft + 16, curY);
  doc.text(nomorSurat, marginLeft + 19, curY);
  doc.text(tanggalSurat, rightEdge, curY, { align: 'right' });

  curY += lineHeight;
  doc.text('Lamp.', marginLeft, curY);
  doc.text(':', marginLeft + 16, curY);
  doc.text('-', marginLeft + 19, curY);

  curY += lineHeight;
  doc.text('Perihal', marginLeft, curY);
  doc.text(':', marginLeft + 16, curY);
  doc.setFont('helvetica', 'bold');
  doc.text('Panggilan Orang Tua / Wali Siswa', marginLeft + 19, curY);

  // Tujuan Surat
  curY += lineHeight * 2.2;
  doc.setFont('helvetica', 'normal');
  doc.text('Kepada Yth.', marginLeft, curY);

  curY += lineHeight;
  doc.setFont('helvetica', 'bold');
  doc.text(`Bapak/Ibu Orang Tua / Wali dari ${siswaNama || '-'}`, marginLeft, curY);

  curY += lineHeight;
  doc.setFont('helvetica', 'normal');
  doc.text('di Tempat', marginLeft, curY);

  // Salam Pembuka
  curY += lineHeight * 2.2;
  doc.text('Dengan hormat,', marginLeft, curY);

  // Paragraf Pembuka (Justify)
  curY += lineHeight * 1.4;
  const teksPembuka =
    'Sehubungan dengan adanya catatan ketertiban dan pembinaan peserta didik di sekolah yang memerlukan perhatian serta kerja sama antara pihak sekolah dan orang tua/wali, maka kami mengharap kehadiran Bapak/Ibu untuk berkonsultasi mengenai putra/putri Bapak/Ibu:';

  doc.text(teksPembuka, marginLeft, curY, {
    align: 'justify',
    maxWidth: contentWidth
  });
  const barisPembuka = doc.splitTextToSize(teksPembuka, contentWidth);
  curY += barisPembuka.length * lineHeight + 3;

  // Blok Identitas Siswa & Jadwal Pertemuan
  const labelX = marginLeft + 6;
  const colonX = marginLeft + 38;
  const valueX = marginLeft + 42;
  const valueMaxWidth = rightEdge - valueX;

  const drawRow = (label, value, isBold = false) => {
    doc.setFont('helvetica', 'normal');
    doc.text(label, labelX, curY);
    doc.text(':', colonX, curY);

    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    const wrappedVal = doc.splitTextToSize(String(value || '-'), valueMaxWidth);
    doc.text(wrappedVal, valueX, curY);
    curY += wrappedVal.length * lineHeight + 0.8;
  };

  drawRow('Nama Siswa', siswaNama || '-', true);
  drawRow('Kelas', siswaKelas || '-', true);
  drawRow('Perihal / Catatan', catatanText, false);

  curY += 2.5;
  doc.setFont('helvetica', 'normal');
  doc.text('Adapun pertemuan tersebut akan dilaksanakan pada:', marginLeft, curY);
  curY += lineHeight + 1.5;

  drawRow('Hari / Tanggal', hariTanggalText, true);
  drawRow('Waktu', waktuText, true);
  drawRow('Tempat', tempatText, true);

  // Paragraf Penutup (Justify)
  curY += 3.5;
  const teksPenutup =
    'Mengingat pentingnya hal ini, kami sangat mengharapkan kehadiran Bapak/Ibu tepat pada waktunya. Demikian surat panggilan ini kami sampaikan, atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.';

  doc.setFont('helvetica', 'normal');
  doc.text(teksPenutup, marginLeft, curY, {
    align: 'justify',
    maxWidth: contentWidth
  });
  const barisPenutup = doc.splitTextToSize(teksPenutup, contentWidth);
  curY += barisPenutup.length * lineHeight + 14;

  // Cek jika halaman hampir penuh sebelum tanda tangan
  if (curY > 245) {
    doc.addPage();
    curY = 30;
  }

  // Blok Tanda Tangan 2 Kolom (Tab Center)
  // Kolom Kiri berpusat di X = 65 mm, Kolom Kanan berpusat di X = 145 mm
  const leftCenterX = marginLeft + 35; // 65 mm
  const rightCenterX = rightEdge - 35; // 145 mm

  const jabatanPenandatangan = profile?.is_kesiswaan
    ? 'Wakasek Kesiswaan / Guru BK,'
    : profile?.is_walas
    ? `Wali Kelas ${profile?.kelas_walas || siswaKelas || ''},`
    : 'Wakasek Kesiswaan / Pembina,';

  doc.setFont('helvetica', 'normal');
  doc.text('Mengetahui,', leftCenterX, curY, { align: 'center' });
  doc.text('Kepala Sekolah,', leftCenterX, curY + lineHeight, { align: 'center' });

  doc.text(jabatanPenandatangan, rightCenterX, curY + lineHeight, { align: 'center' });

  const namaY = curY + lineHeight + 22;
  doc.setFont('helvetica', 'bold');
  doc.text('( ........................................ )', leftCenterX, namaY, { align: 'center' });
  doc.text(profile?.nama || '( ........................................ )', rightCenterX, namaY, {
    align: 'center'
  });

  const safeName = `Surat_Panggilan_${(siswaNama || 'Siswa').replace(/[/\\?%*:|"<>]/g, '-')}.pdf`;
  doc.save(safeName);
};