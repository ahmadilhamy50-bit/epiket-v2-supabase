import { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { useDatabase } from './hooks/useDatabase';
import { useMasterData } from './hooks/useMasterData';
import { useLaporan } from './hooks/useLaporan';
import { useConfig } from './hooks/useConfig';
import { useJurnalGW } from './hooks/useJurnalGW';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import Modal from './components/Modal';
import EditModal from './components/EditModal';
import LoginView from './views/LoginView';
import HomeView from './views/HomeView';
import InputView from './views/InputView';
import BinaView from './views/BinaView';
import RekapView from './views/RekapView';
import SettingsView from './views/SettingsView';

const TAB_STORAGE_KEY = 'epiket_active_tab';
const SETTINGS_UNLOCK_KEY = 'epiket_settings_unlocked';

export default function App() {
  const { session, profile, loading: authLoading, signIn, signOut } = useAuth();
  const isAdmin = Boolean(profile?.is_admin);

  const [activeTab, setActiveTabState] = useState(() => {
    try {
      return sessionStorage.getItem(TAB_STORAGE_KEY) || 'home';
    } catch {
      return 'home';
    }
  });

  const setActiveTab = useCallback((tab) => {
    setActiveTabState(tab);
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, tab);
    } catch {
      // Abaikan jika storage dibatasi
    }
  }, []);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [isWarning, setIsWarning] = useState(false);

  const [isSettingsUnlocked, setIsSettingsUnlockedState] = useState(() => {
    try {
      return sessionStorage.getItem(SETTINGS_UNLOCK_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const setIsSettingsUnlocked = useCallback((val) => {
    setIsSettingsUnlockedState(val);
    try {
      if (val) {
        sessionStorage.setItem(SETTINGS_UNLOCK_KEY, 'true');
      } else {
        sessionStorage.removeItem(SETTINGS_UNLOCK_KEY);
      }
    } catch {
      // Abaikan
    }
  }, []);

  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  // State Pull-to-Refresh (Soft Refresh)
  const [pullDistance, setPullDistance] = useState(0);
  const [isSoftRefreshing, setIsSoftRefreshing] = useState(false);
  const touchStartYRef = useRef(0);
  const isPullingRef = useRef(false);
  const scrollContainerRef = useRef(null);

  const { isConnected, isLoading: dbLoading } = useDatabase();

  const {
    dataGuru,
    dataSiswa,
    listPelanggaran,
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
    reloadData: reloadMasterData
  } = useMasterData();

  const {
    listJurnalGW,
    addJurnalGW,
    updateJurnalGW,
    deleteJurnalGW,
    reloadJurnalGW
  } = useJurnalGW();

  const {
    laporanHarian,
    addLaporan,
    deleteLaporan,
    updateLaporan,
    saveTindakLanjut,
    replaceAllLaporan,
    reloadLaporan
  } = useLaporan();

  const {
    jadwalPiket,
    setJadwalPiket,
    nominalDendaPerPoin,
    setNominalDendaPerPoin,
    appPin,
    setAppPin,
    kopSurat,
    setKopSurat,
    saveConfig,
    reloadConfig
  } = useConfig();

  useEffect(() => {
    if (activeTab !== 'settings') {
      setIsSettingsUnlocked(false);
    }
  }, [activeTab, setIsSettingsUnlocked]);

  const showModal = useCallback((msg, warning = false) => {
    setSuccessMessage(msg);
    setIsWarning(warning);
    setShowSuccessModal(true);
  }, []);

  const closeModal = useCallback(() => {
    setShowSuccessModal(false);
    setIsWarning(false);
  }, []);

  // Eksekusi Soft Refresh (Sinkronisasi ulang database tanpa pindah halaman)
  const triggerSoftRefresh = useCallback(async () => {
    if (isSoftRefreshing) return;
    setIsSoftRefreshing(true);
    try {
      await Promise.all([
        typeof reloadConfig === 'function' ? reloadConfig() : Promise.resolve(),
        typeof reloadMasterData === 'function' ? reloadMasterData() : Promise.resolve(),
        typeof reloadLaporan === 'function' ? reloadLaporan() : Promise.resolve(),
        typeof reloadJurnalGW === 'function' ? reloadJurnalGW() : Promise.resolve()
      ]);
    } catch (err) {
      console.error('Soft refresh error:', err);
    } finally {
      setTimeout(() => {
        setIsSoftRefreshing(false);
        setPullDistance(0);
      }, 400);
    }
  }, [isSoftRefreshing, reloadConfig, reloadMasterData, reloadLaporan, reloadJurnalGW]);

  // Handler Gestur Tarik ke Bawah (Pull-to-Refresh) di Layar Sentuh
  const handleTouchStart = useCallback((e) => {
    const container = scrollContainerRef.current;
    if (!container || container.scrollTop > 0 || isSoftRefreshing) return;
    touchStartYRef.current = e.touches[0].clientY;
    isPullingRef.current = true;
  }, [isSoftRefreshing]);

  const handleTouchMove = useCallback((e) => {
    if (!isPullingRef.current || isSoftRefreshing) return;
    const container = scrollContainerRef.current;
    if (!container || container.scrollTop > 0) {
      isPullingRef.current = false;
      setPullDistance(0);
      return;
    }

    const currentY = e.touches[0].clientY;
    const diff = currentY - touchStartYRef.current;
    if (diff > 0) {
      // Hambatan elastis agar terasa natural seperti aplikasi native
      const damped = Math.min(diff * 0.45, 85);
      setPullDistance(damped);
    } else {
      setPullDistance(0);
    }
  }, [isSoftRefreshing]);

  const handleTouchEnd = useCallback(() => {
    if (!isPullingRef.current) return;
    isPullingRef.current = false;

    if (pullDistance >= 55) {
      setPullDistance(55);
      triggerSoftRefresh();
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, triggerSoftRefresh]);

  const confirmDelete = useCallback((itemId, itemName) => {
    setDeleteConfirmation({ id: itemId, name: itemName });
  }, []);

  const executeDelete = useCallback(async () => {
    if (!deleteConfirmation) return;
    const success = await deleteLaporan(deleteConfirmation.id);
    if (success) {
      showModal(`Data "${deleteConfirmation.name}" berhasil dihapus.`);
    } else {
      showModal("Gagal menghapus data.", true);
    }
    setDeleteConfirmation(null);
  }, [deleteConfirmation, deleteLaporan, showModal]);

  const cancelDelete = useCallback(() => {
    setDeleteConfirmation(null);
  }, []);

  const openEditModal = useCallback((item) => {
    setEditingItem(item);
  }, []);

  const saveEdit = useCallback(
    async (updatedItem) => {
      const success = await updateLaporan(updatedItem);
      if (success) {
        showModal("Data berhasil diperbarui.");
        setEditingItem(null);
      } else {
        showModal("Gagal memperbarui data.", true);
      }
    },
    [updateLaporan, showModal]
  );

  const cancelEdit = useCallback(() => {
    setEditingItem(null);
  }, []);

  // Filter daftar pembinaan (Bina) sesuai hak akses & binaan
  const binaList = laporanHarian.filter((item) => {
    if (!item.statusTl || item.statusTl === 'none') return false;

    if (profile?.is_kepsek || profile?.is_admin || profile?.is_kesiswaan) {
      return true;
    }

    let cocokWalas = false;
    let cocokGw = false;

    if (profile?.is_walas && profile?.kelas_walas) {
      cocokWalas =
        item.kelas?.trim().toLowerCase() ===
        profile.kelas_walas.trim().toLowerCase();
    }

    if (profile?.is_gw && profile?.nama) {
      const siswaBinaan = dataSiswa.find(
        (s) =>
          s.nama?.trim().toLowerCase() === item.nama?.trim().toLowerCase() &&
          s.kelas?.trim().toLowerCase() === item.kelas?.trim().toLowerCase()
      );
      if (siswaBinaan?.guru_wali) {
        cocokGw =
          siswaBinaan.guru_wali.trim().toLowerCase() ===
          profile.nama.trim().toLowerCase();
      }
    }

    return cocokWalas || cocokGw;
  });

  const unreadNotifCount = binaList.filter(
    (item) => item.statusTl === 'menunggu' || item.statusTl === 'proses'
  ).length;

  if (authLoading || dbLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-sky-50">
        <Loader2 className="animate-spin text-sky-600 mb-2" size={40} />
        <p className="text-[10px] font-black uppercase text-sky-900 tracking-widest">
          Menghubungkan Database...
        </p>
      </div>
    );
  }

  if (!session) {
    return <LoginView onLogin={signIn} />;
  }

  return (
    <div className="max-w-md mx-auto h-screen bg-[#F8FBFF] flex flex-col relative overflow-hidden font-sans print:bg-white print:h-auto print:overflow-visible">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isConnected={isConnected}
        profile={profile}
        onLogout={signOut}
      />

      {/* Indikator Pull-to-Refresh (Soft Sync) */}
      {(pullDistance > 0 || isSoftRefreshing) && (
        <div
          style={{ height: `${isSoftRefreshing ? 48 : pullDistance}px` }}
          className="flex items-center justify-center overflow-hidden transition-all duration-150 bg-sky-50/80 border-b border-sky-100/60 shrink-0 print:hidden"
        >
          <div className="flex items-center gap-2 text-sky-700">
            <RefreshCw
              size={15}
              className={isSoftRefreshing ? 'animate-spin' : ''}
              style={{
                transform: isSoftRefreshing ? undefined : `rotate(${pullDistance * 3}deg)`
              }}
            />
            <span className="text-[10px] font-black uppercase tracking-wider">
              {isSoftRefreshing
                ? 'Menyinkronkan Data...'
                : pullDistance >= 55
                ? 'Lepas untuk Sinkronisasi'
                : 'Tarik untuk Segarkan'}
            </span>
          </div>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto px-6 pb-32 print:p-0 print:overflow-visible"
        id="main-scroll-container"
      >
        {activeTab === 'home' && (
          <HomeView
            jadwalPiket={jadwalPiket}
            laporanHarian={laporanHarian}
            dataSiswa={dataSiswa}
            profile={profile}
          />
        )}

        {activeTab === 'piket' && (
          <InputView
            dataSiswa={dataSiswa}
            listPelanggaran={listPelanggaran}
            nominalDendaPerPoin={nominalDendaPerPoin}
            addLaporan={addLaporan}
            showModal={showModal}
            profile={profile}
            laporanHarian={laporanHarian}
          />
        )}

        {activeTab === 'bina' && (
          <BinaView
            binaList={binaList}
            dataSiswa={dataSiswa}
            dataGuru={dataGuru}
            kopSurat={kopSurat}
            profile={profile}
            onSaveTl={saveTindakLanjut}
            listJurnalGW={listJurnalGW}
            addJurnalGW={addJurnalGW}
            updateJurnalGW={updateJurnalGW}
            deleteJurnalGW={deleteJurnalGW}
            showModal={showModal}
          />
        )}

        {activeTab === 'rekap' && (
          <RekapView
            laporanHarian={laporanHarian}
            dataSiswa={dataSiswa}
            kopSurat={kopSurat}
            showModal={showModal}
            confirmDelete={confirmDelete}
            openEditModal={openEditModal}
            profile={profile}
          />
        )}

        {activeTab === 'settings' && (
          isAdmin ? (
            <SettingsView
              dataGuru={dataGuru}
              dataSiswa={dataSiswa}
              listPelanggaran={listPelanggaran}
              jadwalPiket={jadwalPiket}
              setJadwalPiket={setJadwalPiket}
              nominalDendaPerPoin={nominalDendaPerPoin}
              setNominalDendaPerPoin={setNominalDendaPerPoin}
              appPin={appPin}
              setAppPin={setAppPin}
              kopSurat={kopSurat}
              setKopSurat={setKopSurat}
              laporanHarian={laporanHarian}
              saveConfig={saveConfig}
              addGuru={addGuru}
              updateGuru={updateGuru}
              deleteGuru={deleteGuru}
              addSiswa={addSiswa}
              bulkAddSiswa={bulkAddSiswa}
              deleteSiswa={deleteSiswa}
              updateSiswa={updateSiswa}
              addPelanggaran={addPelanggaran}
              deletePelanggaran={deletePelanggaran}
              replaceMasterTables={replaceMasterTables}
              replaceAllLaporan={replaceAllLaporan}
              showModal={showModal}
              isSettingsUnlocked={isSettingsUnlocked}
              setIsSettingsUnlocked={setIsSettingsUnlocked}
              profile={profile}
            />
          ) : (
            <div className="mt-6 p-8 text-center bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <p className="text-sm font-black text-rose-600 uppercase">Akses Ditolak</p>
              <p className="text-xs text-slate-500 font-medium">
                Menu Pengaturan hanya dapat diakses oleh Administrator.
              </p>
              <button
                onClick={() => setActiveTab('home')}
                className="px-5 py-2.5 bg-sky-600 text-white rounded-xl text-xs font-black uppercase tracking-wider"
              >
                Kembali ke Beranda
              </button>
            </div>
          )
        )}
      </div>

      <BottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        profile={profile}
        unreadNotifCount={unreadNotifCount}
      />

      <Modal
        show={showSuccessModal}
        message={successMessage}
        isWarning={isWarning}
        onClose={closeModal}
      />

      {deleteConfirmation && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center px-10">
          <div
            className="absolute inset-0 bg-sky-950/40 backdrop-blur-sm"
            onClick={cancelDelete}
          />
          <div className="relative bg-white rounded-[3rem] p-10 shadow-2xl text-center flex flex-col items-center animate-in max-w-sm w-full">
            <div className="h-20 w-20 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mb-6">
              <AlertTriangle size={44} strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-black text-rose-600 mb-2">Konfirmasi Hapus</h3>
            <p className="text-xs font-bold text-slate-500 mb-6 leading-relaxed">
              Apakah Anda yakin ingin menghapus data <br />
              <span className="text-slate-900 font-black">"{deleteConfirmation.name}"</span>?
              <br />
              <br />
              <span className="text-[10px] text-rose-400">
                Tindakan ini tidak dapat dibatalkan!
              </span>
            </p>
            <div className="flex gap-3 w-full">
              <button
                onClick={cancelDelete}
                className="flex-1 bg-slate-100 text-slate-500 p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={executeDelete}
                className="flex-1 bg-rose-600 text-white p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <EditModal
          item={editingItem}
          listPelanggaran={listPelanggaran}
          nominalDendaPerPoin={nominalDendaPerPoin}
          onSave={saveEdit}
          onCancel={cancelEdit}
        />
      )}
    </div>
  );
}