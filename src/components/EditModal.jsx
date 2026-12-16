import { memo, useState } from 'react';
import { Edit3, Check, CheckCircle2, Wallet } from 'lucide-react';
import { formatRupiah } from '../lib/helpers';

const EditModal = memo(({ item, listPelanggaran, nominalDendaPerPoin, onSave, onCancel }) => {
  const [editDetail, setEditDetail] = useState(item.detail || "");
  const [editTindakLanjut, setEditTindakLanjut] = useState(item.tindakLanjut || "");
  const [editTotalDenda, setEditTotalDenda] = useState((item.totalDenda || 0).toString());
  const [editStatusBayar, setEditStatusBayar] = useState(
    item.detail && item.detail.includes('Hutang:') ? 'hutang' : 'lunas'
  );
  const [editPelanggaranTerpilih, setEditPelanggaranTerpilih] = useState(() => {
    if (item.tipe === 'Pelanggaran' && item.detail) {
      const detailParts = item.detail.split(' (');
      if (detailParts.length > 0) {
        return detailParts[0].split(', ').filter((d) => d.trim());
      }
    }
    return [];
  });

  const totalDendaKalkulasi = editPelanggaranTerpilih.length * nominalDendaPerPoin;

  const togglePelanggaran = (label) => {
    setEditPelanggaranTerpilih((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleSave = () => {
    let updatedItem = { ...item };

    if (item.tipe === 'Absensi') {
      updatedItem.detail = editDetail;
    }

    if (item.tipe === 'Pelanggaran') {
      const listDetail = editPelanggaranTerpilih.join(', ');
      if (editStatusBayar === 'lunas') {
        updatedItem.detail = listDetail;
        updatedItem.totalDenda = totalDendaKalkulasi;
      } else {
        const bayar = parseInt(editTotalDenda, 10) || 0;
        const hutang = totalDendaKalkulasi - bayar;
        updatedItem.detail = `${listDetail} (Hutang: Rp${hutang.toLocaleString()} - Bayar: Rp${bayar.toLocaleString()})`;
        updatedItem.totalDenda = bayar;
      }
    }

    if (item.tipe === 'Kasus') {
      updatedItem.detail = editDetail;
      updatedItem.tindakLanjut = editTindakLanjut;
    }

    onSave(updatedItem);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-sky-950/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-[2.5rem] p-6 shadow-2xl animate-in max-w-sm w-full max-h-[90vh] overflow-y-auto">
        <div className="flex flex-col items-center text-center mb-4">
          <div className="h-14 w-14 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mb-3">
            <Edit3 size={28} />
          </div>
          <h3 className="text-xl font-black text-sky-950">Edit Data</h3>
          <p className="text-[10px] font-bold text-slate-400 mt-1">
            {item.nama} ({item.kelas})
          </p>
          <span className="text-[9px] font-black px-2 py-0.5 rounded-lg bg-sky-50 text-sky-600 mt-1">
            {item.tipe}
          </span>
        </div>

        <div className="space-y-4">
          {item.tipe === 'Absensi' && (
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                Keterangan Absensi
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 p-3 rounded-xl text-xs font-bold outline-none border-2 border-transparent focus:border-sky-400"
                value={editDetail}
                onChange={(e) => setEditDetail(e.target.value)}
              />
            </div>
          )}

          {item.tipe === 'Kasus' && (
            <>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                  Kronologi Kejadian
                </label>
                <textarea
                  className="w-full bg-slate-50 p-3 rounded-xl text-xs font-bold outline-none border-2 border-transparent focus:border-indigo-400 h-20 resize-none"
                  value={editDetail}
                  onChange={(e) => setEditDetail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                  Tindak Lanjut
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 p-3 rounded-xl text-xs font-bold outline-none border-2 border-transparent focus:border-indigo-400"
                  value={editTindakLanjut}
                  onChange={(e) => setEditTindakLanjut(e.target.value)}
                />
              </div>
            </>
          )}

          {item.tipe === 'Pelanggaran' && (
            <>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                  Jenis Pelanggaran
                </label>
                <div className="space-y-1 max-h-32 overflow-y-auto bg-slate-50 rounded-xl p-2">
                  {listPelanggaran.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => togglePelanggaran(p.label)}
                      className={`w-full p-2 rounded-lg text-left flex justify-between items-center text-xs font-bold transition-all ${
                        editPelanggaranTerpilih.includes(p.label)
                          ? 'bg-sky-100 text-sky-700'
                          : 'hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span>{p.label}</span>
                      {editPelanggaranTerpilih.includes(p.label) && (
                        <Check size={14} className="text-sky-600" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-500 ml-1">
                  Status Pembayaran
                </label>
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                  <button
                    onClick={() => setEditStatusBayar('lunas')}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      editStatusBayar === 'lunas'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <CheckCircle2 size={12} /> Lunas
                  </button>
                  <button
                    onClick={() => setEditStatusBayar('hutang')}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      editStatusBayar === 'hutang'
                        ? 'bg-orange-500 text-white shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <Wallet size={12} /> Hutang
                  </button>
                </div>
              </div>

              {editStatusBayar === 'hutang' && (
                <div className="animate-in space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-1">
                    Jumlah Bayar
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      placeholder="0"
                      className="w-full bg-orange-50/50 p-3 pl-9 rounded-xl text-sm font-black text-orange-700 outline-none border-2 border-orange-100 focus:border-orange-300"
                      value={editTotalDenda}
                      onChange={(e) => setEditTotalDenda(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="mt-2 border border-sky-100 bg-sky-50 rounded-xl overflow-hidden">
                <div className="p-3 flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-500 tracking-wide">
                    Tagihan Denda
                  </span>
                  <span className="text-xs font-black text-sky-900">
                    {formatRupiah(totalDendaKalkulasi)}
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="flex gap-3 mt-6">
            <button
              onClick={onCancel}
              className="flex-1 bg-slate-100 text-slate-500 p-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              className="flex-1 bg-sky-600 text-white p-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-sky-700 transition-colors shadow-lg shadow-sky-200"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

EditModal.displayName = 'EditModal';
export default EditModal;
