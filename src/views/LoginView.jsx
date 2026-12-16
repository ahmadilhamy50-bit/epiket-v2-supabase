import { useState } from 'react';
import { GraduationCap, Mail, Lock, Loader2, AlertCircle } from 'lucide-react';

export default function LoginView({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setErrorMsg(
        err.message === 'Invalid login credentials'
          ? 'Email atau password tidak sesuai.'
          : err.message || 'Gagal masuk ke sistem.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#F8FBFF] flex flex-col justify-center px-6 py-10 font-sans">
      <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-sky-100/80 border border-sky-100">
        {/* Logo & Judul */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-16 w-16 bg-sky-400 rounded-3xl flex items-center justify-center text-white shadow-lg shadow-sky-200 mb-4">
            <GraduationCap size={32} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-black text-sky-950 tracking-tight">e-Piket SMP</h1>
          <p className="text-[11px] font-bold text-sky-600 uppercase tracking-widest mt-1">
            Sistem Manajemen Piket v2.0
          </p>
        </div>

        {/* Pesan Error */}
        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider ml-1">
              Email Sekolah
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@sekolah.sch.id"
                className="w-full bg-slate-50 p-4 pl-11 rounded-2xl text-sm font-bold text-slate-800 outline-none border border-transparent focus:border-sky-300 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider ml-1">
              Password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 p-4 pl-11 rounded-2xl text-sm font-bold text-slate-800 outline-none border border-transparent focus:border-sky-300 focus:bg-white transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-sky-600 hover:bg-sky-700 disabled:bg-sky-300 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-sky-200 transition-all active:scale-95 mt-2 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Memeriksa Akun...</span>
              </>
            ) : (
              'Masuk ke Aplikasi'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}