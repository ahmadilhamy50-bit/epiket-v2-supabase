import { memo } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

const Modal = memo(({ show, message, isWarning, onClose }) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center px-10">
      <div className="absolute inset-0 bg-sky-950/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-[3rem] p-10 shadow-2xl text-center flex flex-col items-center animate-in max-w-sm w-full">
        <div
          className={`h-20 w-20 ${
            isWarning ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'
          } rounded-3xl flex items-center justify-center mb-6`}
        >
          {isWarning ? (
            <AlertTriangle size={44} strokeWidth={2.5} />
          ) : (
            <CheckCircle2 size={44} strokeWidth={2.5} />
          )}
        </div>
        <h3 className={`text-xl font-black mb-2 ${isWarning ? 'text-orange-600' : 'text-sky-900'}`}>
          {isWarning ? 'Perhatian' : 'Berhasil!'}
        </h3>
        <p className="text-xs font-bold text-slate-500 mb-8 leading-relaxed">{message}</p>
        <button
          onClick={onClose}
          className={`w-full ${
            isWarning ? 'bg-orange-600' : 'bg-sky-600'
          } text-white p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:opacity-90 transition-opacity`}
        >
          Tutup
        </button>
      </div>
    </div>
  );
});

Modal.displayName = 'Modal';
export default Modal;
