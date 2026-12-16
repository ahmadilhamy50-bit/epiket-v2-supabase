import { memo } from 'react';
import { GraduationCap, ArrowLeft, LogOut } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';

const Header = memo(({ activeTab, setActiveTab, isConnected, profile, onLogout }) => {
  const isDefaultGuru =
    !profile?.is_admin &&
    !profile?.is_kepsek &&
    !profile?.is_walas &&
    !profile?.is_gw;

  return (
    <header className="px-6 pt-10 pb-6 flex justify-between items-center z-[70] print:hidden">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 bg-sky-400 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-sky-200 shrink-0">
          <GraduationCap size={24} strokeWidth={2.5} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-sky-900 tracking-tight leading-none">
              e-Piket SMP
            </h1>
            <span
              title={isConnected ? 'Terhubung ke Supabase' : 'Mode Offline / .env belum diisi'}
              className={`w-2 h-2 rounded-full ${
                isSupabaseConfigured && isConnected ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
          </div>

          {/* Nama Petugas & Badge Role Dinamis */}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span className="text-[11px] font-bold text-sky-700 truncate max-w-[140px]">
              {profile?.nama || 'Petugas Piket'}
            </span>

            {profile?.is_admin && (
              <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                Admin
              </span>
            )}
            {profile?.is_kepsek && (
              <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                Kepsek
              </span>
            )}
            {profile?.is_walas && (
              <span className="bg-sky-100 text-sky-700 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                Walas
              </span>
            )}
            {profile?.is_gw && (
              <span className="bg-purple-100 text-purple-700 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                GW
              </span>
            )}
            {isDefaultGuru && (
              <span className="bg-slate-200/70 text-slate-600 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                Guru
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tombol Kembali (jika bukan di Home) & Tombol Logout */}
      <div className="flex items-center gap-2">
        {activeTab !== 'home' && (
          <button
            onClick={() => setActiveTab('home')}
            className="h-11 w-11 bg-white rounded-2xl flex items-center justify-center text-slate-600 border border-sky-50 shadow-sm transition-transform active:scale-90"
            aria-label="Kembali ke Home"
            title="Kembali ke Home"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        {onLogout && (
          <button
            onClick={onLogout}
            className="h-11 w-11 bg-rose-50 hover:bg-rose-100 rounded-2xl flex items-center justify-center text-rose-600 border border-rose-100 shadow-sm transition-transform active:scale-90"
            aria-label="Keluar Akun"
            title="Keluar Akun"
          >
            <LogOut size={18} strokeWidth={2.5} />
          </button>
        )}
      </div>
    </header>
  );
});

Header.displayName = 'Header';
export default Header;