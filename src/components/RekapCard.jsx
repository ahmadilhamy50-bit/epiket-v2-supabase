import { memo, useState } from 'react';
import {
  UserX,
  AlertCircle,
  ShieldAlert,
  ClipboardList,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  Activity,
  Calendar,
  UserCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { formatRupiah } from '../lib/helpers';

const formatWaktuRingkas = (ts) => {
  if (!ts) return '-';
  const d = new Date(Number(ts));
  const tgl = d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const jam = d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  });
  return `${tgl} • ${jam}`;
};

const formatWaktuLengkap = (ts) => {
  if (!ts) return '-';
  const d = new Date(Number(ts));
  return (
    d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }) +
    ' pukul ' +
    d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    })
  );
};

const RekapCard = memo(({ item, onDelete, onEdit }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const config = {
    Absensi: { bg: 'bg-rose-50', text: 'text-rose-500', icon: <UserX size={20} /> },
    Pelanggaran: { bg: 'bg-orange-50', text: 'text-orange-500', icon: <AlertCircle size={20} /> },
    Kasus: { bg: 'bg-indigo-50', text: 'text-indigo-500', icon: <ShieldAlert size={20} /> }
  }[item.tipe] || { bg: 'bg-slate-50', text: 'text-slate-500', icon: <ClipboardList size={20} /> };

  const isHutang = item.detail && item.detail.includes('Hutang:');

  const tlBadge = {
    menunggu: {
      label: 'Menunggu TL',
      style: 'bg-rose-50 text-rose-600 border-rose-200',
      icon: <Clock size={10} />
    },
    proses: {
      label: 'Proses Pembinaan',
      style: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <Activity size={10} />
    },
    selesai: {
      label: 'TL Selesai',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <CheckCircle2 size={10} />
    }
  }[item.statusTl];

  const pemicuText = item.pemicuTl || item.triggerReason;
  const penindakText = item.ditanganiOleh || item.penindakNama;

  return (
    <div
      onClick={() => setIsExpanded((prev) => !prev)}
      className="bg-white p-4 rounded-[1.8rem] border border-sky-50 shadow-sm flex flex-col gap-2.5 group animate-in cursor-pointer hover:border-sky-200 transition-colors print:border-slate-300 print:rounded-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div
            className={`h-11 w-11 ${config.bg} ${config.text} rounded-xl flex items-center justify-center shrink-0 print:hidden`}
          >
            {config.icon}
          </div>
          <div className="flex flex-col min-w-0 pr-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-[900] text-sky-950 truncate">{item.nama}</h4>
              <span className="text-[10px] font-black text-slate-400">{item.kelas}</span>
              {tlBadge && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black border ${tlBadge.style}`}
                >
                  {tlBadge.icon}
                  {tlBadge.label}
                </span>
              )}
            </div>

            <p
              className={`text-[11px] font-semibold mt-0.5 ${
                isHutang ? 'text-orange-600 font-black' : 'text-slate-500'
              }`}
            >
              {item.detail || '-'}
            </p>

            {/* Tanggal & Jam Pencatatan Ringkas */}
            <div className="flex items-center gap-2 mt-1 text-[10px] font-bold text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Calendar size={10} className="text-sky-500" />
                {formatWaktuRingkas(item.timestamp)}
              </span>
              <span className="inline-flex items-center gap-0.5 text-sky-600 print:hidden">
                {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                <span className="text-[9px] font-extrabold">
                  {isExpanded ? 'Tutup' : 'Info'}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div
          className="flex flex-col items-end gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
              isHutang
                ? 'bg-orange-50 text-orange-600 border-orange-100'
                : 'bg-sky-50 text-sky-600 border-sky-100'
            }`}
          >
            {formatRupiah(item.totalDenda || 0).replace(',00', '')}
          </span>
          <div className="flex items-center gap-1 print:hidden">
            <button
              onClick={() => onEdit(item)}
              className="p-1 text-slate-300 hover:text-sky-600 transition-colors"
              aria-label="Edit data"
            >
              <Edit3 size={13} />
            </button>
            <button
              onClick={() => onDelete(item.id, `${item.nama} (${item.kelas})`)}
              className="p-1 text-slate-300 hover:text-rose-500 transition-colors"
              aria-label="Hapus item"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Rincian Metadata Pencatatan (Muncul saat kartu diklik atau saat dicetak) */}
      {(isExpanded || item.dicatatOleh) && (
        <div
          className={`${
            isExpanded ? 'flex' : 'hidden print:flex'
          } flex-col gap-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px] text-slate-600`}
        >
          <div className="flex items-center gap-1.5">
            <Calendar size={11} className="text-sky-600 shrink-0" />
            <span>
              <strong className="text-slate-700">Waktu Tercatat:</strong>{' '}
              {formatWaktuLengkap(item.timestamp)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <UserCheck size={11} className="text-emerald-600 shrink-0" />
            <span>
              <strong className="text-slate-700">Dicatat Oleh:</strong>{' '}
              {item.dicatatOleh || 'Guru Piket (Tidak tercatat)'}
            </span>
          </div>
          {item.tindakLanjut && (
            <div className="pt-0.5 text-slate-600">
              <strong className="text-slate-700">Penanganan Awal Piket:</strong>{' '}
              {item.tindakLanjut}
            </div>
          )}
        </div>
      )}

      {/* Box Jejak Pembinaan & Catatan Wali Kelas / Guru Wali */}
      {item.statusTl && item.statusTl !== 'none' && (
        <div
          className={`px-3 py-2 rounded-xl border text-[10px] leading-relaxed ${
            item.statusTl === 'selesai'
              ? 'bg-emerald-50/60 border-emerald-100 text-emerald-900'
              : item.statusTl === 'proses'
              ? 'bg-amber-50/60 border-amber-100 text-amber-900'
              : 'bg-rose-50/60 border-rose-100 text-rose-900'
          }`}
        >
          {pemicuText && (
            <p className="font-black">
              Pemicu: <span className="font-bold">{pemicuText}</span>
            </p>
          )}
          {item.catatanTl ? (
            <p className="mt-0.5">
              <span className="font-black">
                Catatan{penindakText ? ` (${penindakText})` : ''}:
              </span>{' '}
              <span className="italic">"{item.catatanTl}"</span>
            </p>
          ) : (
            <p className="mt-0.5 opacity-75 italic">Belum ada catatan pembinaan.</p>
          )}
        </div>
      )}
    </div>
  );
});

RekapCard.displayName = 'RekapCard';
export default RekapCard;