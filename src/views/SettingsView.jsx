import { memo, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Lock,
  Unlock,
  KeyRound,
  School,
  ChevronDown,
  Save,
  Gavel,
  Banknote,
  Plus,
  Trash2,
  Users,
  UploadCloud,
  Loader2,
  Table,
  Search,
  Check,
  X,
  Edit3,
  CalendarCheck,
  Database,
  Download,
  RefreshCw,
  UserCheck,
  ImagePlus
} from 'lucide-react';
import {
  DAYS,
  INITIAL_JADWAL,
  DEFAULT_FINE_AMOUNT,
  DEFAULT_PIN,
  INITIAL_KOP_SURAT
} from '../lib/constants';
import { generateId } from '../lib/helpers';
import { registerNewGuruAuth } from '../lib/supabaseClient';
import { compressImage } from '../lib/imageHelper';

const SettingsView = memo(
  ({
    dataGuru,
    dataSiswa,
    listPelanggaran,
    jadwalPiket,
    setJadwalPiket,
    nominalDendaPerPoin,
    setNominalDendaPerPoin,
    appPin,
    setAppPin,
    kopSurat,
    setKopSurat,
    laporanHarian,
    saveConfig,
    addGuru,
    updateGuru,
    deleteGuru,
    addSiswa,
    bulkAddSiswa,
    deleteSiswa,
    updateSiswa,
    addPelanggaran,
    deletePelanggaran,
    replaceMasterTables,
    replaceAllLaporan,
    showModal,
    isSettingsUnlocked,
    setIsSettingsUnlocked
  }) => {
    const [openSection, setOpenSection] = useState("");
    const [newGuruName, setNewGuruName] = useState("");
    const [newGuruEmail, setNewGuruEmail] = useState("");
    const [newGuruPassword, setNewGuruPassword] = useState("");
    const [isCreatingUser, setIsCreatingUser] = useState(false);
    const [newSiswaName, setNewSiswaName] = useState("");
    const [newSiswaKelas, setNewSiswaKelas] = useState("");
    const [newSiswaGw, setNewSiswaGw] = useState("");
    const [newPelanggaranLabel, setNewPelanggaranLabel] = useState("");
    const [editDendaInput, setEditDendaInput] = useState(nominalDendaPerPoin.toString());
    const [selectedDayJadwal, setSelectedDayJadwal] = useState('Senin');
    const [selectedGuruJadwal, setSelectedGuruJadwal] = useState("");
    const [pinInput, setPinInput] = useState("");
    const [pinError, setPinError] = useState("");
    const [isImportingSiswa, setIsImportingSiswa] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [showPinUpdateModal, setShowPinUpdateModal] = useState(false);
    const [newPinValue, setNewPinValue] = useState("");
    const [searchSiswaManage, setSearchSiswaManage] = useState("");

    // State khusus menu terpisah: Binaan Guru Wali
    const [targetGuruWali, setTargetGuruWali] = useState("");
    const [filterGwMode, setFilterGwMode] = useState("unassigned");
    const [searchSiswaGw, setSearchSiswaGw] = useState("");
    const [selectedSiswaIdsForGw, setSelectedSiswaIdsForGw] = useState([]);
    const [isAssigningGw, setIsAssigningGw] = useState(false);

    // State edit siswa
    const [isEditingSiswa, setIsEditingSiswa] = useState(null);
    const [editSiswaName, setEditSiswaName] = useState("");
    const [editSiswaKelas, setEditSiswaKelas] = useState("");
    const [editSiswaGw, setEditSiswaGw] = useState("");

    // State edit peran & kelas perwalian guru
    const [editingGuruId, setEditingGuruId] = useState(null);
    const [editGuruForm, setEditGuruForm] = useState({
      nama: '',
      is_walas: false,
      kelas_walas: '',
      is_gw: false,
      is_kesiswaan: false,
      is_kepsek: false,
      is_admin: false
    });

    // State Kop Surat & Master Kop Image
    const [editKopInstansi, setEditKopInstansi] = useState(kopSurat.instansi);
    const [editKopDinas, setEditKopDinas] = useState(kopSurat.dinas);
    const [editKopSekolah, setEditKopSekolah] = useState(kopSurat.sekolah);
    const [editKopAlamat, setEditKopAlamat] = useState(kopSurat.alamat);
    const [editMasterKop, setEditMasterKop] = useState(kopSurat.masterKopImage || "");

    // Sinkronkan state form setiap kali data kopSurat dari Supabase selesai dimuat
    useEffect(() => {
      if (kopSurat) {
        setEditKopInstansi(kopSurat.instansi || '');
        setEditKopDinas(kopSurat.dinas || '');
        setEditKopSekolah(kopSurat.sekolah || '');
        setEditKopAlamat(kopSurat.alamat || '');
        setEditMasterKop(kopSurat.masterKopImage || '');
      }
    }, [kopSurat]);

    useEffect(() => {
      if (nominalDendaPerPoin !== undefined) {
        setEditDendaInput(nominalDendaPerPoin.toString());
      }
    }, [nominalDendaPerPoin]);

    const fileInputRef = useRef(null);
    const restoreInputRef = useRef(null);
    const masterKopInputRef = useRef(null);

    const handleUploadMasterKop = useCallback(
      async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const { dataUrl } = await compressImage(file, 1200, 0.9);
          setEditMasterKop(dataUrl);
        } catch (err) {
          console.error(err);
          showModal("Gagal memproses gambar Master Kop Surat.", true);
        } finally {
          e.target.value = "";
        }
      },
      [showModal]
    );

    const handleSaveKopSurat = useCallback(async () => {
      const newKop = {
        instansi: editKopInstansi,
        dinas: editKopDinas,
        sekolah: editKopSekolah,
        alamat: editKopAlamat,
        masterKopImage: editMasterKop || null
      };
      const success = await saveConfig('kopSurat', newKop);
      if (success) {
        setKopSurat(newKop);
        showModal("Master Kop Surat berhasil disimpan ke database.");
      } else {
        showModal("Gagal menyimpan Kop Surat ke database. Periksa koneksi atau ukuran gambar.", true);
      }
    }, [
      editKopInstansi,
      editKopDinas,
      editKopSekolah,
      editKopAlamat,
      editMasterKop,
      saveConfig,
      setKopSurat,
      showModal
    ]);

    // Daftar guru yang memiliki peran Guru Wali (is_gw)
    const listGuruWali = useMemo(() => {
      return dataGuru.filter((g) => g.is_gw);
    }, [dataGuru]);

    // Rekap jumlah siswa binaan masing-masing Guru Wali & yang belum punya GW
    const rekapBinaanGw = useMemo(() => {
      const counts = {};
      listGuruWali.forEach((gw) => {
        counts[gw.nama] = 0;
      });
      let unassignedCount = 0;

      dataSiswa.forEach((s) => {
        if (s.guru_wali) {
          counts[s.guru_wali] = (counts[s.guru_wali] || 0) + 1;
        } else {
          unassignedCount++;
        }
      });

      return { counts, unassignedCount };
    }, [dataSiswa, listGuruWali]);

    // Daftar siswa terfilter untuk panel Binaan Guru Wali
    const filteredSiswaForGw = useMemo(() => {
      return dataSiswa.filter((s) => {
        if (filterGwMode === "unassigned" && s.guru_wali) return false;
        if (filterGwMode === "assigned_to_target") {
          if (!targetGuruWali || targetGuruWali === "__REMOVE__") return false;
          if (s.guru_wali !== targetGuruWali) return false;
        }

        if (searchSiswaGw.trim()) {
          const q = searchSiswaGw.toLowerCase();
          const matchNama = s.nama?.toLowerCase().includes(q);
          const matchKelas = s.kelas?.toLowerCase().includes(q);
          const matchGw = s.guru_wali?.toLowerCase().includes(q);
          return matchNama || matchKelas || matchGw;
        }
        return true;
      });
    }, [dataSiswa, filterGwMode, targetGuruWali, searchSiswaGw]);

    const handleToggleSiswaForGw = useCallback((siswaId) => {
      setSelectedSiswaIdsForGw((prev) =>
        prev.includes(siswaId) ? prev.filter((id) => id !== siswaId) : [...prev, siswaId]
      );
    }, []);

    const handleToggleSelectAllGw = useCallback(() => {
      const visibleIds = filteredSiswaForGw.map((s) => s.id);
      const allSelected =
        visibleIds.length > 0 && visibleIds.every((id) => selectedSiswaIdsForGw.includes(id));

      if (allSelected) {
        setSelectedSiswaIdsForGw((prev) => prev.filter((id) => !visibleIds.includes(id)));
      } else {
        setSelectedSiswaIdsForGw((prev) => Array.from(new Set([...prev, ...visibleIds])));
      }
    }, [filteredSiswaForGw, selectedSiswaIdsForGw]);

    const handleBulkAssignGuruWali = useCallback(async () => {
      if (!targetGuruWali) {
        showModal("Pilih Guru Wali tujuan terlebih dahulu.", true);
        return;
      }
      if (selectedSiswaIdsForGw.length === 0) {
        showModal("Centang minimal 1 siswa yang akan ditetapkan.", true);
        return;
      }

      setIsAssigningGw(true);
      try {
        const nextGwValue = targetGuruWali === "__REMOVE__" ? null : targetGuruWali;
        const targetSiswaList = dataSiswa.filter((s) => selectedSiswaIdsForGw.includes(s.id));

        let successCount = 0;
        for (const siswa of targetSiswaList) {
          const ok = await updateSiswa({
            id: siswa.id,
            nama: siswa.nama,
            kelas: siswa.kelas,
            guru_wali: nextGwValue
          });
          if (ok) successCount++;
        }

        setSelectedSiswaIdsForGw([]);
        if (nextGwValue) {
          showModal(`${successCount} siswa berhasil ditetapkan ke GW: ${nextGwValue}.`);
        } else {
          showModal(`Guru Wali berhasil dilepas dari ${successCount} siswa.`);
        }
      } finally {
        setIsAssigningGw(false);
      }
    }, [targetGuruWali, selectedSiswaIdsForGw, dataSiswa, updateSiswa, showModal]);

    const handleUnlock = useCallback(() => {
      if (pinInput === appPin) {
        setIsSettingsUnlocked(true);
        setPinInput("");
        setPinError("");
      } else {
        setPinError("PIN Salah!");
        setPinInput("");
      }
    }, [pinInput, appPin, setIsSettingsUnlocked]);

    const handleAddGuru = useCallback(async () => {
      const hasEmail = newGuruEmail.trim().length > 0;
      const hasName = newGuruName.trim().length > 0;

      if (!hasEmail && !hasName) {
        showModal("Masukkan email akun atau nama guru.", true);
        return;
      }

      if (hasEmail && newGuruPassword.length < 6) {
        showModal("Password akun minimal 6 karakter.", true);
        return;
      }

      setIsCreatingUser(true);
      try {
        if (hasEmail) {
          const generatedName = hasName
            ? newGuruName.trim()
            : newGuruEmail.trim().split('@')[0];

          const { error } = await registerNewGuruAuth({
            email: newGuruEmail.trim(),
            password: newGuruPassword,
            nama: generatedName
          });

          if (error) {
            showModal(`Gagal membuat akun login: ${error.message}`, true);
            return;
          }

          setNewGuruName("");
          setNewGuruEmail("");
          setNewGuruPassword("");
          showModal(
            "Akun login & data guru berhasil dibuat! Silakan muat ulang/refresh jika belum tampil, lalu edit nama/perannya."
          );
          return;
        }

        const item = {
          id: generateId(),
          nama: newGuruName.trim(),
          email: null,
          auth_id: null,
          is_walas: false,
          kelas_walas: null,
          is_gw: false,
          is_kepsek: false,
          is_admin: false
        };

        const success = await addGuru(item);
        if (success) {
          setNewGuruName("");
          showModal("Guru berhasil ditambahkan.");
        }
      } finally {
        setIsCreatingUser(false);
      }
    }, [newGuruName, newGuruEmail, newGuruPassword, addGuru, showModal]);

    const handleStartEditGuru = useCallback((guru) => {
      setEditingGuruId(guru.id);
      setEditGuruForm({
        nama: guru.nama || '',
        is_walas: !!guru.is_walas,
        kelas_walas: guru.kelas_walas || '',
        is_gw: !!guru.is_gw,
        is_kesiswaan: !!guru.is_kesiswaan,
        is_kepsek: !!guru.is_kepsek,
        is_admin: !!guru.is_admin
      });
    }, []);

    const handleSaveEditGuru = useCallback(async () => {
      if (!editGuruForm.nama.trim()) {
        showModal("Nama guru tidak boleh kosong.", true);
        return;
      }
      if (editGuruForm.is_walas && !editGuruForm.kelas_walas.trim()) {
        showModal("Isi kelas perwalian (misal: 9B) karena status Wali Kelas aktif.", true);
        return;
      }
      if (!updateGuru) {
        showModal("Fungsi updateGuru belum terhubung di App.jsx.", true);
        return;
      }

      const updated = {
        id: editingGuruId,
        nama: editGuruForm.nama.trim(),
        is_walas: editGuruForm.is_walas,
        kelas_walas: editGuruForm.is_walas ? editGuruForm.kelas_walas.trim() : null,
        is_gw: editGuruForm.is_gw,
        is_kesiswaan: editGuruForm.is_kesiswaan,
        is_kepsek: editGuruForm.is_kepsek,
        is_admin: editGuruForm.is_admin
      };

      const success = await updateGuru(updated);
      if (success) {
        setEditingGuruId(null);
        showModal("Peran & data guru berhasil disimpan.");
      } else {
        showModal("Gagal memperbarui data guru.", true);
      }
    }, [editingGuruId, editGuruForm, updateGuru, showModal]);

    const handleAddSiswa = useCallback(async () => {
      if (!newSiswaName.trim() || !newSiswaKelas.trim()) {
        showModal("Masukkan nama dan kelas siswa.", true);
        return;
      }
      const item = {
        id: generateId(),
        nama: newSiswaName.trim(),
        kelas: newSiswaKelas.trim(),
        guru_wali: newSiswaGw || null
      };
      const success = await addSiswa(item);
      if (success) {
        setNewSiswaName("");
        setNewSiswaKelas("");
        setNewSiswaGw("");
        showModal("Siswa berhasil ditambahkan.");
      }
    }, [newSiswaName, newSiswaKelas, newSiswaGw, addSiswa, showModal]);

    const handleStartEditSiswa = useCallback((siswa) => {
      setIsEditingSiswa(siswa.id);
      setEditSiswaName(siswa.nama);
      setEditSiswaKelas(siswa.kelas);
      setEditSiswaGw(siswa.guru_wali || "");
    }, []);

    const handleSaveEditSiswa = useCallback(async () => {
      if (!editSiswaName.trim() || !editSiswaKelas.trim()) return;
      const updatedSiswa = {
        id: isEditingSiswa,
        nama: editSiswaName.trim(),
        kelas: editSiswaKelas.trim(),
        guru_wali: editSiswaGw || null
      };
      const success = await updateSiswa(updatedSiswa);
      if (success) {
        setIsEditingSiswa(null);
        showModal("Data siswa diperbarui.");
      }
    }, [editSiswaName, editSiswaKelas, editSiswaGw, isEditingSiswa, updateSiswa, showModal]);

    const handleImportCSV = useCallback(
      (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsImportingSiswa(true);
        const reader = new FileReader();
        reader.onload = async (event) => {
          try {
            const text = event.target.result;
            const rows = text.split(/\r?\n/).filter((row) => row.trim() !== "");
            if (rows.length < 2) {
              showModal("File CSV kosong atau tidak valid.", true);
              return;
            }

            const headers = rows[0].split(',').map((h) => h.trim().toLowerCase());
            const nameIdx = headers.findIndex((h) => h.includes('nama') || h.includes('name'));
            const classIdx = headers.findIndex(
              (h) => h.includes('kelas') || h.includes('class') || h.includes('grade')
            );
            const gwIdx = headers.findIndex(
              (h) => h.includes('wali') || h.includes('gw') || h.includes('pembimbing')
            );

            if (nameIdx === -1 || classIdx === -1) {
              showModal("Kolom 'Nama' atau 'Kelas' tidak ditemukan.", true);
              return;
            }

            const newSiswaList = [];
            for (let i = 1; i < rows.length; i++) {
              const cols = rows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
              if (cols[nameIdx] && cols[classIdx]) {
                newSiswaList.push({
                  id: generateId(),
                  nama: cols[nameIdx],
                  kelas: cols[classIdx],
                  guru_wali: gwIdx !== -1 && cols[gwIdx] ? cols[gwIdx] : null
                });
              }
            }

            const ok = await bulkAddSiswa(newSiswaList);
            if (ok) {
              showModal(`${newSiswaList.length} siswa berhasil diimpor ke database.`);
            } else {
              showModal("Gagal menyimpan hasil impor ke Supabase.", true);
            }
          } catch (err) {
            console.error(err);
            showModal("Gagal memproses file CSV.", true);
          } finally {
            setIsImportingSiswa(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }
        };
        reader.readAsText(file);
      },
      [bulkAddSiswa, showModal]
    );

    const handleAddPelanggaran = useCallback(async () => {
      if (!newPelanggaranLabel.trim()) {
        showModal("Masukkan nama pelanggaran.", true);
        return;
      }
      const item = { id: generateId(), label: newPelanggaranLabel.trim() };
      const success = await addPelanggaran(item);
      if (success) {
        setNewPelanggaranLabel("");
        showModal("Pelanggaran berhasil ditambahkan.");
      } else {
        showModal("Gagal menyimpan jenis pelanggaran ke database.", true);
      }
    }, [newPelanggaranLabel, addPelanggaran, showModal]);

    const handleSaveNominalDenda = useCallback(async () => {
      const val = parseInt(editDendaInput, 10);
      if (isNaN(val) || val < 0) {
        showModal("Nominal tidak valid.", true);
        return;
      }
      const success = await saveConfig('nominalDenda', val);
      if (success) {
        setNominalDendaPerPoin(val);
        showModal("Nominal denda berhasil diperbarui.");
      }
    }, [editDendaInput, saveConfig, setNominalDendaPerPoin, showModal]);

    const handleBackup = useCallback(() => {
      const backup = {
        timestamp: Date.now(),
        guru: dataGuru,
        siswa: dataSiswa,
        pelanggaran: listPelanggaran,
        laporan: laporanHarian,
        config: {
          jadwalPiket,
          nominalDenda: nominalDendaPerPoin,
          appPin,
          kopSurat
        }
      };
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      );
      link.download = `BACKUP_EPIKET_${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      showModal("Backup berhasil dibuat.");
    }, [
      dataGuru,
      dataSiswa,
      listPelanggaran,
      laporanHarian,
      jadwalPiket,
      nominalDendaPerPoin,
      appPin,
      kopSurat,
      showModal
    ]);

    const handleRestore = useCallback(
      (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsRestoring(true);
        const reader = new FileReader();
        reader.onload = async (event) => {
          try {
            const data = JSON.parse(event.target.result);
            if (!data.siswa || !data.guru || !data.laporan) {
              showModal("File backup tidak valid.", true);
              return;
            }

            const okMaster = await replaceMasterTables({
              guru: data.guru,
              siswa: data.siswa,
              pelanggaran: data.pelanggaran || []
            });
            const okLaporan = await replaceAllLaporan(data.laporan);

            const nextJadwal = data.config?.jadwalPiket || INITIAL_JADWAL;
            const nextDenda = data.config?.nominalDenda || DEFAULT_FINE_AMOUNT;
            const nextPin = data.config?.appPin || DEFAULT_PIN;
            const nextKop = data.config?.kopSurat || INITIAL_KOP_SURAT;

            await saveConfig('jadwalPiket', nextJadwal);
            await saveConfig('nominalDenda', nextDenda);
            await saveConfig('appPin', nextPin);
            await saveConfig('kopSurat', nextKop);

            setJadwalPiket(nextJadwal);
            setNominalDendaPerPoin(nextDenda);
            setAppPin(nextPin);
            setKopSurat(nextKop);

            if (okMaster && okLaporan) {
              showModal("Database berhasil dipulihkan ke Supabase.");
            } else {
              showModal("Sebagian data gagal dipulihkan.", true);
            }
          } catch (err) {
            console.error(err);
            showModal(
              "Gagal memulihkan database. Pastikan file berformat JSON backup e-Piket.",
              true
            );
          } finally {
            setIsRestoring(false);
            if (restoreInputRef.current) restoreInputRef.current.value = "";
          }
        };
        reader.readAsText(file);
      },
      [
        replaceMasterTables,
        replaceAllLaporan,
        saveConfig,
        setJadwalPiket,
        setNominalDendaPerPoin,
        setAppPin,
        setKopSurat,
        showModal
      ]
    );

    const handleUpdatePin = useCallback(async () => {
      if (newPinValue.length < 4) {
        showModal("PIN minimal 4 angka.", true);
        return;
      }
      const success = await saveConfig('appPin', newPinValue);
      if (success) {
        setAppPin(newPinValue);
        setNewPinValue("");
        setShowPinUpdateModal(false);
        showModal("PIN Aplikasi berhasil diperbarui.");
      }
    }, [newPinValue, saveConfig, setAppPin, showModal]);

    const handleAddToJadwal = useCallback(async () => {
      const list = jadwalPiket[selectedDayJadwal] || [];
      if (list.includes(selectedGuruJadwal)) {
        showModal("Guru sudah terdaftar di jadwal ini.", true);
        return;
      }
      const newJadwal = { ...jadwalPiket, [selectedDayJadwal]: [...list, selectedGuruJadwal] };
      setJadwalPiket(newJadwal);
      await saveConfig('jadwalPiket', newJadwal);
      showModal("Jadwal berhasil diperbarui.");
    }, [jadwalPiket, selectedDayJadwal, selectedGuruJadwal, setJadwalPiket, saveConfig, showModal]);

    const handleRemoveFromJadwal = useCallback(
      async (day, name) => {
        const newJadwal = { ...jadwalPiket, [day]: jadwalPiket[day].filter((n) => n !== name) };
        setJadwalPiket(newJadwal);
        await saveConfig('jadwalPiket', newJadwal);
      },
      [jadwalPiket, setJadwalPiket, saveConfig]
    );

    const filteredSiswaManage = useMemo(() => {
      return dataSiswa
        .filter(
          (s) =>
            s.nama.toLowerCase().includes(searchSiswaManage.toLowerCase()) ||
            s.kelas.toLowerCase().includes(searchSiswaManage.toLowerCase()) ||
            (s.guru_wali && s.guru_wali.toLowerCase().includes(searchSiswaManage.toLowerCase()))
        )
        .slice(0, 20);
    }, [dataSiswa, searchSiswaManage]);

    if (!isSettingsUnlocked) {
      return (
        <div className="h-full flex flex-col items-center justify-center p-6 animate-in">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl text-center w-full max-w-xs border border-sky-100">
            <div className="w-16 h-16 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Lock size={32} />
            </div>
            <h3 className="text-lg font-black text-sky-900 mb-1">Akses Terkunci</h3>
            <p className="text-xs text-slate-400 mb-4">Masukkan PIN untuk membuka pengaturan</p>
            <input
              type="password"
              className="w-full bg-slate-50 border-2 rounded-xl p-4 text-center text-xl font-black mb-4 outline-none focus:border-sky-400"
              maxLength={6}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError("");
              }}
              placeholder="••••••"
              onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
            />
            {pinError && <p className="text-xs text-rose-500 mb-4">{pinError}</p>}
            <button
              onClick={handleUnlock}
              className="w-full bg-sky-900 text-white p-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-sky-800 transition-colors"
            >
              Buka Kunci
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3 animate-in pb-10 relative">
        <div className="flex items-center justify-between py-0 px-1 mb-2">
          <div className="flex items-center gap-3">
            <Unlock size={20} />
            <h3 className="text-lg font-[700] text-slate-900 leading-none">Settings</h3>
          </div>
          <button
            onClick={() => setShowPinUpdateModal(true)}
            className="h-10 w-10 bg-white rounded-xl shadow-sm border border-sky-50 flex items-center justify-center text-sky-600 transition-transform active:scale-90"
            aria-label="Ubah PIN"
          >
            <KeyRound size={20} />
          </button>
        </div>

        {/* Kop Surat */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() => setOpenSection(openSection === 'kop_surat' ? '' : 'kop_surat')}
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <School size={20} />
              <span className="font-black">Kustomisasi Kop Surat</span>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${openSection === 'kop_surat' ? 'rotate-180' : ''}`}
            />
          </button>
          {openSection === 'kop_surat' && (
            <div className="px-6 pb-6 space-y-4 animate-in">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Upload Master Kop Surat (Gambar Utuh)
              </p>

              <div className="p-4 bg-slate-50 rounded-2xl border-2 border-dashed border-sky-200 flex flex-col items-center text-center gap-3">
                {editMasterKop ? (
                  <div className="w-full space-y-2">
                    <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                      <img
                        src={editMasterKop}
                        alt="Pratinjau Master Kop Surat"
                        className="w-full h-auto max-h-36 object-contain mx-auto"
                      />
                    </div>
                    <div className="flex gap-2 justify-center">
                      <button
                        type="button"
                        onClick={() => masterKopInputRef.current?.click()}
                        className="px-3 py-1.5 bg-sky-100 text-sky-800 rounded-lg text-[10px] font-black uppercase hover:bg-sky-200"
                      >
                        Ganti Gambar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditMasterKop("")}
                        className="px-3 py-1.5 bg-rose-100 text-rose-700 rounded-lg text-[10px] font-black uppercase hover:bg-rose-200"
                      >
                        Hapus Kop
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="h-12 w-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center">
                      <ImagePlus size={24} />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-700">
                        Belum ada gambar Master Kop
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Unggah gambar kop surat sekolah (PNG/JPG) ukuran lebar penuh agar hasil cetak & PDF persis format resmi.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => masterKopInputRef.current?.click()}
                      className="px-4 py-2 bg-sky-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-sky-700"
                    >
                      Pilih File Master Kop
                    </button>
                  </>
                )}

                <input
                  type="file"
                  ref={masterKopInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadMasterKop}
                />
              </div>

              {/* Teks Cadangan (Fallback jika gambar kop dihapus) */}
              <details className="bg-slate-50/70 rounded-xl p-3 border border-slate-100">
                <summary className="text-[10px] font-black uppercase text-slate-500 cursor-pointer">
                  Teks Kop Cadangan (Opsional / Jika Tanpa Gambar)
                </summary>
                <div className="space-y-2.5 mt-3">
                  <input
                    type="text"
                    placeholder="Nama Instansi"
                    className="w-full bg-white p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none"
                    value={editKopInstansi}
                    onChange={(e) => setEditKopInstansi(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Nama Dinas"
                    className="w-full bg-white p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none"
                    value={editKopDinas}
                    onChange={(e) => setEditKopDinas(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Nama Sekolah"
                    className="w-full bg-white p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none"
                    value={editKopSekolah}
                    onChange={(e) => setEditKopSekolah(e.target.value)}
                  />
                  <textarea
                    placeholder="Alamat Sekolah"
                    className="w-full bg-white p-2.5 rounded-xl text-xs font-bold border border-slate-200 outline-none h-14 resize-none"
                    value={editKopAlamat}
                    onChange={(e) => setEditKopAlamat(e.target.value)}
                  />
                </div>
              </details>

              <button
                onClick={handleSaveKopSurat}
                className="w-full bg-sky-900 text-white p-3 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 mt-2 hover:bg-sky-800 transition-colors"
              >
                <Save size={14} /> Simpan Kop Surat
              </button>
            </div>
          )}
        </div>

        {/* Pelanggaran & Denda */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() =>
              setOpenSection(openSection === 'pelanggaran_denda' ? '' : 'pelanggaran_denda')
            }
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <Gavel size={20} />
              <span className="font-black">Pelanggaran & Denda</span>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${
                openSection === 'pelanggaran_denda' ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openSection === 'pelanggaran_denda' && (
            <div className="px-6 pb-6 space-y-6 animate-in">
              <div className="space-y-3 p-4 bg-orange-50/50 rounded-2xl border border-orange-100">
                <div className="flex items-center gap-2 mb-1">
                  <Banknote size={14} className="text-orange-600" />
                  <p className="text-[10px] font-black uppercase text-orange-600 tracking-wider">
                    Nominal Denda Per Poin
                  </p>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      className="w-full bg-white p-3 pl-8 rounded-xl text-xs font-black border border-orange-100 outline-none focus:ring-2 focus:ring-orange-200"
                      value={editDendaInput}
                      onChange={(e) => setEditDendaInput(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={handleSaveNominalDenda}
                    className="bg-orange-600 text-white px-5 rounded-xl transition-transform active:scale-95 flex items-center gap-2 hover:bg-orange-700"
                  >
                    <Save size={16} />
                    <span className="text-[10px] font-black uppercase">Simpan</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider ml-1">
                  Jenis Pelanggaran
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nama pelanggaran baru..."
                    className="flex-1 bg-slate-50 p-3 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-sky-200 focus:ring-2 focus:ring-sky-100"
                    value={newPelanggaranLabel}
                    onChange={(e) => setNewPelanggaranLabel(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddPelanggaran()}
                  />
                  <button
                    onClick={handleAddPelanggaran}
                    className="bg-sky-600 text-white px-5 rounded-xl transition-transform active:scale-95 hover:bg-sky-700"
                  >
                    <Plus size={18} />
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 no-scrollbar">
                  {listPelanggaran.map((p) => (
                    <div
                      key={p.id}
                      className="flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100 shadow-sm transition-all hover:border-sky-100"
                    >
                      <span className="text-xs font-bold text-slate-700">{p.label}</span>
                      <button
                        onClick={() => deletePelanggaran(p.id)}
                        className="text-slate-300 hover:text-rose-500 p-1 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Data Guru & Peran Binaan */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() => setOpenSection(openSection === 'guru' ? '' : 'guru')}
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <UserCheck size={20} />
              <span className="font-black">Data Guru & Peran ({dataGuru.length})</span>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${openSection === 'guru' ? 'rotate-180' : ''}`}
            />
          </button>
          {openSection === 'guru' && (
            <div className="px-6 pb-6 space-y-4 animate-in">
              <div className="space-y-2 p-4 bg-sky-50/60 rounded-2xl border border-sky-100">
                <p className="text-[10px] font-black uppercase text-sky-700 tracking-wider">
                  Tambah Akun User / Guru Baru
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="email"
                    placeholder="Email Login (wajib untuk akun)..."
                    className="w-full bg-white p-3 rounded-xl text-xs font-bold outline-none border border-sky-100 focus:ring-2 focus:ring-sky-200"
                    value={newGuruEmail}
                    onChange={(e) => setNewGuruEmail(e.target.value)}
                  />
                  <input
                    type="password"
                    placeholder="Password (min. 6 karakter)..."
                    className="w-full bg-white p-3 rounded-xl text-xs font-bold outline-none border border-sky-100 focus:ring-2 focus:ring-sky-200"
                    value={newGuruPassword}
                    onChange={(e) => setNewGuruPassword(e.target.value)}
                  />
                </div>
                <input
                  type="text"
                  placeholder="Nama Lengkap Guru (opsional, otomatis dari email jika kosong)..."
                  className="w-full bg-white p-3 rounded-xl text-xs font-bold outline-none border border-sky-100 focus:ring-2 focus:ring-sky-200"
                  value={newGuruName}
                  onChange={(e) => setNewGuruName(e.target.value)}
                />
                <button
                  onClick={handleAddGuru}
                  disabled={isCreatingUser}
                  className="w-full bg-sky-600 text-white p-3 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-transform active:scale-95 hover:bg-sky-700 disabled:opacity-50"
                >
                  {isCreatingUser ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Plus size={15} />
                  )}
                  <span>{isCreatingUser ? 'Mendaftarkan User...' : 'Daftarkan User / Guru'}</span>
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-1 no-scrollbar">
                {dataGuru.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-6 font-bold">
                    Belum ada data guru terdaftar.
                  </p>
                ) : (
                  dataGuru.map((g) => (
                    <div
                      key={g.id}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3"
                    >
                      {editingGuruId === g.id ? (
                        <div className="space-y-3 animate-in">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                              Nama Lengkap & Gelar
                            </label>
                            <input
                              type="text"
                              className="w-full bg-white p-2.5 rounded-xl text-xs font-black border border-sky-200 outline-none focus:ring-2 focus:ring-sky-200"
                              value={editGuruForm.nama}
                              onChange={(e) =>
                                setEditGuruForm({ ...editGuruForm, nama: e.target.value })
                              }
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editGuruForm.is_walas}
                                onChange={(e) =>
                                  setEditGuruForm({
                                    ...editGuruForm,
                                    is_walas: e.target.checked
                                  })
                                }
                              />
                              <span className="text-[11px] font-bold text-slate-700">Wali Kelas</span>
                            </label>

                            <label className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editGuruForm.is_gw}
                                onChange={(e) =>
                                  setEditGuruForm({ ...editGuruForm, is_gw: e.target.checked })
                                }
                              />
                              <span className="text-[11px] font-bold text-slate-700">Guru Wali</span>
                            </label>

                            <label className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editGuruForm.is_kesiswaan}
                                onChange={(e) =>
                                  setEditGuruForm({
                                    ...editGuruForm,
                                    is_kesiswaan: e.target.checked
                                  })
                                }
                              />
                              <span className="text-[11px] font-bold text-slate-700">Kesiswaan</span>
                            </label>

                            <label className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editGuruForm.is_kepsek}
                                onChange={(e) =>
                                  setEditGuruForm({
                                    ...editGuruForm,
                                    is_kepsek: e.target.checked
                                  })
                                }
                              />
                              <span className="text-[11px] font-bold text-slate-700">Kepsek</span>
                            </label>

                            <label className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editGuruForm.is_admin}
                                onChange={(e) =>
                                  setEditGuruForm({
                                    ...editGuruForm,
                                    is_admin: e.target.checked
                                  })
                                }
                              />
                              <span className="text-[11px] font-bold text-slate-700">Admin</span>
                            </label>
                          </div>

                          {editGuruForm.is_walas && (
                            <input
                              type="text"
                              placeholder="Kelas Perwalian (contoh: 9A)..."
                              className="w-full bg-white p-2.5 rounded-xl text-xs font-bold border border-emerald-200 outline-none focus:ring-2 focus:ring-emerald-200"
                              value={editGuruForm.kelas_walas}
                              onChange={(e) =>
                                setEditGuruForm({
                                  ...editGuruForm,
                                  kelas_walas: e.target.value
                                })
                              }
                            />
                          )}

                          <div className="flex gap-2">
                            <button
                              onClick={handleSaveEditGuru}
                              className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-emerald-700"
                            >
                              <Check size={14} /> Simpan
                            </button>
                            <button
                              onClick={() => setEditingGuruId(null)}
                              className="px-4 bg-slate-200 text-slate-600 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-slate-300"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-black text-slate-800 truncate">{g.nama}</p>
                            {g.email && (
                              <p className="text-[10px] font-medium text-slate-400 truncate">
                                {g.email}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600 text-[9px] font-black uppercase">
                                Guru Piket
                              </span>
                              {g.is_walas && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase">
                                  Walas {g.kelas_walas ? `(${g.kelas_walas})` : ''}
                                </span>
                              )}
                              {g.is_gw && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[9px] font-black uppercase">
                                  Guru Wali
                                </span>
                              )}
                              {g.is_kesiswaan && (
                                <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[9px] font-black uppercase">
                                  Kesiswaan
                                </span>
                              )}
                              {g.is_kepsek && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[9px] font-black uppercase">
                                  Kepsek
                                </span>
                              )}
                              {g.is_admin && (
                                <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                                  Admin
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleStartEditGuru(g)}
                              className="p-2 bg-white text-sky-600 rounded-xl border border-slate-200 hover:bg-sky-50 transition-colors"
                              title="Edit Nama & Peran"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => deleteGuru(g.id)}
                              className="p-2 bg-white text-rose-500 rounded-xl border border-slate-200 hover:bg-rose-50 transition-colors"
                              title="Hapus Guru"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Data Siswa & Penetapan Guru Wali */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() => setOpenSection(openSection === 'siswa' ? '' : 'siswa')}
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <Users size={20} />
              <span className="font-black">Data Siswa ({dataSiswa.length})</span>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${openSection === 'siswa' ? 'rotate-180' : ''}`}
            />
          </button>
          {openSection === 'siswa' && (
            <div className="px-6 pb-6 space-y-5 animate-in">
              <div className="flex gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".csv"
                  onChange={handleImportCSV}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImportingSiswa}
                  className="flex-1 bg-emerald-50 text-emerald-700 p-3 rounded-xl flex items-center justify-center gap-2 border border-emerald-100 transition-transform active:scale-95 disabled:opacity-50 hover:bg-emerald-100"
                >
                  {isImportingSiswa ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <UploadCloud size={16} />
                  )}
                  <span className="text-[10px] font-black uppercase tracking-wider">Import CSV</span>
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob(
                      ["Nama,Kelas,Guru Wali\nContoh Siswa,9A,Ahmad Ilhamy\nAndi Pratama,8C,"],
                      { type: 'text/csv' }
                    );
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'Template_Siswa.csv';
                    a.click();
                    window.URL.revokeObjectURL(url);
                  }}
                  className="bg-slate-50 text-slate-500 p-3 rounded-xl flex items-center justify-center gap-2 border border-slate-100 transition-transform active:scale-95 hover:bg-slate-100"
                >
                  <Table size={16} />
                  <span className="text-[10px] font-black uppercase tracking-wider">Template</span>
                </button>
              </div>

              <div className="space-y-2 p-4 bg-sky-50/50 rounded-2xl border border-sky-100">
                <p className="text-[10px] font-black uppercase text-sky-600 tracking-wider mb-2">
                  Tambah Siswa Baru
                </p>
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    placeholder="Nama Lengkap..."
                    className="bg-white p-3 rounded-xl text-xs font-bold border border-sky-100 outline-none focus:ring-2 focus:ring-sky-200"
                    value={newSiswaName}
                    onChange={(e) => setNewSiswaName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSiswa()}
                  />
                  <select
                    value={newSiswaGw}
                    onChange={(e) => setNewSiswaGw(e.target.value)}
                    className="bg-white p-3 rounded-xl text-xs font-bold border border-sky-100 outline-none focus:ring-2 focus:ring-sky-200"
                  >
                    <option value="">-- Pilih Guru Wali (Opsional) --</option>
                    {listGuruWali.map((gw) => (
                      <option key={gw.id} value={gw.nama}>
                        GW: {gw.nama}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Kelas (ex: 9A)"
                      className="flex-1 bg-white p-3 rounded-xl text-xs font-bold border border-sky-100 outline-none focus:ring-2 focus:ring-sky-200"
                      value={newSiswaKelas}
                      onChange={(e) => setNewSiswaKelas(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddSiswa()}
                    />
                    <button
                      onClick={handleAddSiswa}
                      className="bg-sky-600 text-white px-5 rounded-xl transition-transform active:scale-95 hover:bg-sky-700"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300"
                    size={14}
                  />
                  <input
                    type="text"
                    placeholder="Cari nama, kelas, atau guru wali..."
                    className="w-full bg-slate-50 p-3 pl-10 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-sky-200 focus:ring-2 focus:ring-sky-100"
                    value={searchSiswaManage}
                    onChange={(e) => setSearchSiswaManage(e.target.value)}
                  />
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 no-scrollbar">
                  {filteredSiswaManage.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between group transition-all hover:border-sky-200 shadow-sm"
                    >
                      {isEditingSiswa === s.id ? (
                        <div className="flex-1 flex flex-col gap-2 animate-in">
                          <input
                            autoFocus
                            type="text"
                            className="text-xs font-black bg-slate-50 p-2 rounded-lg outline-none border border-sky-200 focus:ring-2 focus:ring-sky-200"
                            value={editSiswaName}
                            onChange={(e) => setEditSiswaName(e.target.value)}
                          />
                          <select
                            value={editSiswaGw}
                            onChange={(e) => setEditSiswaGw(e.target.value)}
                            className="text-xs font-bold bg-slate-50 p-2 rounded-lg outline-none border border-slate-200"
                          >
                            <option value="">-- Tanpa Guru Wali --</option>
                            {listGuruWali.map((gw) => (
                              <option key={gw.id} value={gw.nama}>
                                GW: {gw.nama}
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              className="flex-1 text-xs font-bold bg-slate-50 p-2 rounded-lg outline-none border border-slate-200 focus:ring-2 focus:ring-sky-200"
                              value={editSiswaKelas}
                              onChange={(e) => setEditSiswaKelas(e.target.value)}
                            />
                            <button
                              onClick={handleSaveEditSiswa}
                              className="bg-emerald-500 text-white p-2 rounded-lg hover:bg-emerald-600"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => setIsEditingSiswa(null)}
                              className="bg-slate-200 text-slate-600 p-2 rounded-lg hover:bg-slate-300"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-black text-sky-900 truncate">{s.nama}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-slate-400">{s.kelas}</span>
                              {s.guru_wali && (
                                <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                  GW: {s.guru_wali}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleStartEditSiswa(s)}
                              className="p-2 text-slate-300 hover:text-sky-600 transition-colors"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => deleteSiswa(s.id)}
                              className="p-2 text-slate-300 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Binaan Guru Wali (Menu Terpisah) */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() => setOpenSection(openSection === 'binaan_gw' ? '' : 'binaan_gw')}
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <UserCheck size={20} className="text-indigo-600" />
              <div className="text-left">
                <span className="font-black block leading-tight">Binaan Guru Wali</span>
                {rekapBinaanGw.unassignedCount > 0 && (
                  <span className="text-[10px] font-bold text-amber-600">
                    {rekapBinaanGw.unassignedCount} siswa belum punya GW
                  </span>
                )}
              </div>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${openSection === 'binaan_gw' ? 'rotate-180' : ''}`}
            />
          </button>

          {openSection === 'binaan_gw' && (
            <div className="px-6 pb-6 space-y-4 animate-in">
              <div className="p-3.5 bg-indigo-50/60 rounded-2xl border border-indigo-100 space-y-2">
                <p className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">
                  Rekap Beban Binaan ({listGuruWali.length} Guru Wali)
                </p>
                {listGuruWali.length === 0 ? (
                  <p className="text-[11px] font-bold text-slate-400">
                    Belum ada guru berstatus Guru Wali. Aktifkan peran "Guru Wali" di menu Data Guru & Peran.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {listGuruWali.map((gw) => (
                      <button
                        key={gw.id}
                        type="button"
                        onClick={() => {
                          setTargetGuruWali(gw.nama);
                          setFilterGwMode('assigned_to_target');
                        }}
                        className="px-2.5 py-1 bg-white border border-indigo-100 rounded-xl text-[10px] font-black text-indigo-900 hover:bg-indigo-100 transition-colors"
                      >
                        {gw.nama}:{' '}
                        <span className="text-indigo-600">{rekapBinaanGw.counts[gw.nama] || 0}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setFilterGwMode('unassigned')}
                      className="px-2.5 py-1 bg-amber-100/80 border border-amber-200 rounded-xl text-[10px] font-black text-amber-800 hover:bg-amber-200 transition-colors"
                    >
                      Belum Punya GW: {rekapBinaanGw.unassignedCount}
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                  1. Pilih Guru Wali Tujuan
                </label>
                <select
                  value={targetGuruWali}
                  onChange={(e) => setTargetGuruWali(e.target.value)}
                  className="w-full bg-slate-50 p-3 rounded-xl text-xs font-black border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  <option value="">-- Pilih Guru Wali --</option>
                  {listGuruWali.map((gw) => (
                    <option key={gw.id} value={gw.nama}>
                      GW: {gw.nama} ({rekapBinaanGw.counts[gw.nama] || 0} siswa)
                    </option>
                  ))}
                  <option value="__REMOVE__">❌ Lepas / Kosongkan Guru Wali</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                  2. Pilih Siswa Binaan ({selectedSiswaIdsForGw.length} dipilih)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilterGwMode('unassigned')}
                    className={`py-2 px-2 rounded-xl text-[9px] font-black uppercase transition-colors ${
                      filterGwMode === 'unassigned'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Belum Punya GW
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterGwMode('all')}
                    className={`py-2 px-2 rounded-xl text-[9px] font-black uppercase transition-colors ${
                      filterGwMode === 'all'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Semua Siswa
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterGwMode('assigned_to_target')}
                    className={`py-2 px-2 rounded-xl text-[9px] font-black uppercase transition-colors ${
                      filterGwMode === 'assigned_to_target'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Binaan GW Ini
                  </button>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300"
                      size={14}
                    />
                    <input
                      type="text"
                      placeholder="Cari nama atau kelas..."
                      className="w-full bg-slate-50 p-2.5 pl-9 rounded-xl text-xs font-bold outline-none border border-slate-100 focus:border-indigo-200"
                      value={searchSiswaGw}
                      onChange={(e) => setSearchSiswaGw(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSelectAllGw}
                    className="px-3 bg-slate-100 text-slate-600 rounded-xl text-[9px] font-black uppercase hover:bg-slate-200 shrink-0"
                  >
                    Pilih Semua
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 no-scrollbar">
                {filteredSiswaForGw.length === 0 ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    Tidak ada siswa pada filter ini.
                  </p>
                ) : (
                  filteredSiswaForGw.map((s) => {
                    const isChecked = selectedSiswaIdsForGw.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-indigo-50/80 border-indigo-300'
                            : 'bg-white border-slate-100 hover:border-indigo-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSiswaForGw(s.id)}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-800 truncate">{s.nama}</p>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-slate-400">{s.kelas}</span>
                              {s.guru_wali ? (
                                <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                  GW: {s.guru_wali}
                                </span>
                              ) : (
                                <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                                  Belum ada GW
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                onClick={handleBulkAssignGuruWali}
                disabled={isAssigningGw || !targetGuruWali || selectedSiswaIdsForGw.length === 0}
                className="w-full bg-indigo-600 text-white p-3.5 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-transform active:scale-95 hover:bg-indigo-700 disabled:opacity-50"
              >
                {isAssigningGw ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                <span>
                  {isAssigningGw
                    ? 'Menyimpan Pembagian...'
                    : `Tetapkan ${selectedSiswaIdsForGw.length} Siswa Terpilih`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Jadwal Piket */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() => setOpenSection(openSection === 'jadwal' ? '' : 'jadwal')}
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <CalendarCheck size={20} />
              <span className="font-black">Atur Jadwal Piket</span>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${openSection === 'jadwal' ? 'rotate-180' : ''}`}
            />
          </button>
          {openSection === 'jadwal' && (
            <div className="px-6 pb-6 space-y-5 animate-in">
              <div className="grid grid-cols-3 gap-2">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDayJadwal(day)}
                    className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      selectedDayJadwal === day
                        ? 'bg-sky-900 text-white shadow-md'
                        : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <select
                  value={selectedGuruJadwal}
                  onChange={(e) => setSelectedGuruJadwal(e.target.value)}
                  className="flex-1 bg-slate-50 p-3 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-sky-200 focus:ring-2 focus:ring-sky-100"
                >
                  <option value="">Pilih Guru...</option>
                  {dataGuru.map((g) => (
                    <option key={g.id} value={g.nama}>
                      {g.nama}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAddToJadwal}
                  disabled={!selectedGuruJadwal}
                  className="bg-sky-600 text-white px-5 rounded-xl transition-transform active:scale-95 hover:bg-sky-700 disabled:opacity-50"
                >
                  <Plus size={18} />
                </button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto no-scrollbar">
                {(jadwalPiket[selectedDayJadwal] || []).map((n, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center p-3 bg-slate-50 rounded-xl hover:border-sky-100 transition-all"
                  >
                    <span className="text-xs font-bold">{n}</span>
                    <button
                      onClick={() => handleRemoveFromJadwal(selectedDayJadwal, n)}
                      className="text-slate-300 hover:text-rose-500 p-1 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Backup & Restore */}
        <div className="bg-white rounded-[2rem] border border-sky-50 shadow-sm overflow-hidden">
          <button
            onClick={() =>
              setOpenSection(openSection === 'backup_restore' ? '' : 'backup_restore')
            }
            className="w-full p-6 flex justify-between items-center transition-colors active:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <Database size={20} />
              <span className="font-black">Pusat Cadangan Data</span>
            </div>
            <ChevronDown
              size={18}
              className={`transition-transform ${
                openSection === 'backup_restore' ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openSection === 'backup_restore' && (
            <div className="px-6 pb-6 space-y-3 animate-in">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">
                Backup & Restore Database
              </p>

              <button
                onClick={handleBackup}
                className="w-full p-4 bg-sky-50 text-sky-900 rounded-2xl flex items-center justify-center gap-3 font-black text-xs border border-sky-100 transition-transform active:scale-95 shadow-sm hover:bg-sky-100"
              >
                <Download size={18} />
                <span className="uppercase tracking-widest">Download Backup (.json)</span>
              </button>

              <div className="relative">
                <input
                  type="file"
                  ref={restoreInputRef}
                  className="hidden"
                  accept=".json"
                  onChange={handleRestore}
                />
                <button
                  onClick={() => restoreInputRef.current?.click()}
                  disabled={isRestoring}
                  className="w-full p-4 bg-emerald-50 text-emerald-700 rounded-2xl flex items-center justify-center gap-3 font-black text-xs border border-emerald-100 transition-transform active:scale-95 disabled:opacity-50 shadow-sm hover:bg-emerald-100"
                >
                  {isRestoring ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <RefreshCw size={18} />
                  )}
                  <span className="uppercase tracking-widest">Restore Database (.json)</span>
                </button>
              </div>
              <p className="text-[9px] font-bold text-slate-400 leading-tight italic text-center px-4 mt-2">
                * Peringatan: Proses restore akan menimpa seluruh data di Supabase dengan data
                dari file backup.
              </p>
            </div>
          )}
        </div>

        {/* Update PIN Modal */}
        {showPinUpdateModal && (
          <div className="fixed inset-0 z-[210] flex items-center justify-center px-6">
            <div
              className="absolute inset-0 bg-sky-950/40 backdrop-blur-sm"
              onClick={() => setShowPinUpdateModal(false)}
            />
            <div className="relative bg-white rounded-[2.5rem] p-8 shadow-2xl w-full max-w-sm animate-in">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="h-14 w-14 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mb-4">
                  <KeyRound size={28} />
                </div>
                <h3 className="text-xl font-black text-sky-950">Perbarui PIN</h3>
                <p className="text-xs font-bold text-slate-400 mt-1">
                  Gunakan PIN baru yang mudah diingat.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                    PIN Baru (min. 4 angka)
                  </label>
                  <input
                    type="password"
                    placeholder="••••"
                    className="w-full bg-slate-50 p-4 rounded-2xl text-center text-2xl font-black tracking-widest outline-none border-2 border-transparent focus:border-sky-400"
                    maxLength={6}
                    value={newPinValue}
                    onChange={(e) => setNewPinValue(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPinUpdateModal(false)}
                    className="flex-1 bg-slate-100 text-slate-400 p-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleUpdatePin}
                    className="flex-1 bg-sky-600 text-white p-4 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-sky-200 hover:bg-sky-700 transition-colors"
                  >
                    Simpan PIN
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

SettingsView.displayName = 'SettingsView';
export default SettingsView;