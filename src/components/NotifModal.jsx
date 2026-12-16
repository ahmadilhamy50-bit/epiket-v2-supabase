import { memo, useState } from 'react';
import {
  X,
  Bell,
  Clock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Loader2,
  ShieldAlert
} from 'lucide-react';

const NotifModal = memo(
  ({ show, onClose, notifList = [], profile, onSaveTl, showModal }) => {
    const [selectedItem, setSelectedItem] = useState(null);
    const [statusBaru, setStatusBaru] = useState('proses');
    const [catatanTl, setCatatanTl] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    if (!show) return null;

    // Hak akses menindaklanjuti: Wali Kelas, Guru Wali, Admin, atau Kepsek
    const canAction =
      profile?.is_walas ||
      profile?.is_gw ||
      profile?.is_admin ||
      profile?.is_kepsek;

    const handleSelectItem = (item) => {
      setSelectedItem(item);
      setStatusBaru(item.statusTl === 'menunggu' ? 'proses' : item.statusTl || 'proses');
      setCatatanTl(item.catatanTl || '');
    };

    const handleSubmitTl = async () => {
      if (!selectedItem) return;
      if (!catatanTl.trim()) {
        showModal('Isi catatan tindakan pembinaan terlebih dahulu.', true);
        return;
      }

      setIsSaving(true);
      try {
        const success = await onSaveTl(selectedItem.id, {
          statusTl: statusBaru,
          catatanTl: catatanTl.trim(),
          ditanganiOleh: profile?.nama || 'Guru Pembina',
          waktuTl: Date.now()
        });

        if (success) {
          showModal('Catatan Tindak Lanjut berhasil disimpan.');
          setSelectedItem(null);
          setCatatanTl('');
        } else {
          showModal('Gagal menyimpan Tindak Lanjut.', true);
        }
      } catch (err) {
        console.error(err);
        showModal('Terjadi kesalahan saat menyimpan.', true);
      } finally {
        setIsSaving(false);
      }
    };

    const getStatusBadge = (status) => {
      switch (status) {
        case 'menunggu':
          return (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-700 flex items-center gap-1">
              <AlertTriangle size={11} /> Menunggu TL
            </span>
          );
        case 'proses':
          return (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-700 flex items-center gap-1">
              <Clock size={11} /> Proses Pembinaan
            </span>
          );
        case 'selesai':
          return (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700 flex items-center gap-1">
              <CheckCircle2 size={11} /> Selesai
            </span>
          );
        default:
          return null;
      }
    };

    return (
      <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
        <div
          className="absolute inset-0 bg-sky-950/40 backdrop-blur-sm"
          onClick={onClose}
        />

        <div className="relative bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 shadow-2xl max-h-[85vh] flex flex-col animate-in">
          {/* Header Modal */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Bell size={20} />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Notifikasi Tindak Lanjut
                </h3>
                <p className="text-[10px] font-bold text-slate-400">
                  Daftar siswa yang memerlukan pembinaan khusus
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="h-9 w-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
            >
              <X size={16} />
            </button>
          </div>

          {/* Konten Daftar atau Form TL */}
          <div className="flex-1 overflow-y-auto py-4 space-y-3">
            {selectedItem ? (
              <div className="space-y-4 animate-in">
                <button
                  onClick={() => setSelectedItem(null)}
                  className="text-xs font-black text-sky-600 hover:underline"
                >
                  &larr; Kembali ke daftar notifikasi
                </button>

                <div className="bg-slate-50 p-4 rounded-2xl space-y-1.5 border border-slate-100">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="text-sm font-black text-slate-900">
                      {selectedItem.nama} ({selectedItem.kelas})
                    </h4>
                    {getStatusBadge(selectedItem.statusTl)}
                  </div>
                  {selectedItem.pemicuTl && (
                    <p className="text-[11px] font-black text-rose-600 flex items-center gap-1">
                      <ShieldAlert size={13} /> Pemicu: {selectedItem.pemicuTl}
                    </p>
                  )}
                  <p className="text-xs font-bold text-slate-600">
                    Catatan Piket: {selectedItem.detail}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400">
                    Dicatat oleh {selectedItem.dicatatOleh} &bull;{' '}
                    {new Date(selectedItem.timestamp).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                    })}
                  </p>
                </div>

                {canAction ? (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-700 uppercase">
                        Status Penanganan
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'proses', label: 'Proses Pembinaan' },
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

                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-700 uppercase">
                        Catatan Hasil Pembinaan / Pemanggilan Ortu
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Tuliskan langkah pembinaan yang telah dilakukan..."
                        className="w-full bg-slate-50 p-3.5 rounded-2xl text-xs font-bold outline-none border border-slate-200 focus:border-sky-400 resize-none"
                        value={catatanTl}
                        onChange={(e) => setCatatanTl(e.target.value)}
                      />
                    </div>

                    <button
                      onClick={handleSubmitTl}
                      disabled={isSaving}
                      className="w-full bg-sky-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 disabled:opacity-50"
                    >
                      {isSaving ? (
                        <Loader2 className="animate-spin mx-auto" size={18} />
                      ) : (
                        'Simpan Tindak Lanjut'
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-50 text-amber-800 text-xs font-bold">
                    Hanya Wali Kelas, Guru Wali, atau Kepala Sekolah yang dapat mengisi tindak lanjut.
                  </div>
                )}
              </div>
            ) : notifList.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <UserCheck className="mx-auto text-emerald-500" size={36} />
                <p className="text-sm font-black text-slate-700">
                  Tidak ada antrean tindak lanjut
                </p>
                <p className="text-xs font-bold text-slate-400">
                  Semua pelanggaran atau absensi siswa masih dalam batas wajar.
                </p>
              </div>
            ) : (
              notifList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  className="p-4 rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-200 transition-all cursor-pointer space-y-1.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-black text-slate-900">
                      {item.nama} ({item.kelas})
                    </span>
                    {getStatusBadge(item.statusTl)}
                  </div>
                  {item.pemicuTl && (
                    <p className="text-[11px] font-black text-rose-600">
                      Pemicu: {item.pemicuTl}
                    </p>
                  )}
                  <p className="text-xs font-bold text-slate-600 line-clamp-2">
                    {item.detail}
                  </p>
                  {item.catatanTl && (
                    <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                      TL ({item.ditanganiOleh}): {item.catatanTl}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }
);

NotifModal.displayName = 'NotifModal';
export default NotifModal;