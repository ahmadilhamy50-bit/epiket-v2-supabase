import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export function useAuth() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (user) => {
    if (!user || !supabase) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('epiket_guru')
      .select('*')
      .eq('email', user.email)
      .maybeSingle();

    if (error) {
      console.error('Gagal memuat profil guru:', error.message);
    }

    setProfile(
      data || {
        nama: user.email.split('@')[0],
        email: user.email,
        is_walas: false,
        is_gw: false,
        is_admin: false,
        is_kepsek: false,
      }
    );
    setLoading(false);
  };

  useEffect(() => {
    // Pengaman jika supabase bernilai null (.env belum terbaca)
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      fetchProfile(session?.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      fetchProfile(session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email, password) => {
    if (!supabase) {
      throw new Error('Koneksi Supabase belum aktif. Pastikan file .env sudah diisi dan server di-restart.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setProfile(null);
  };

  return { session, profile, loading, signIn, signOut };
}