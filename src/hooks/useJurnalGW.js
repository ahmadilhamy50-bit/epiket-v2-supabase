import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const useJurnalGW = () => {
  const [listJurnalGW, setListJurnalGW] = useState([]);
  const [isLoadingJurnal, setIsLoadingJurnal] = useState(false);

  const loadJurnalGW = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setIsLoadingJurnal(true);
    try {
      const { data, error } = await supabase
        .from('epiket_jurnal_gw')
        .select('*')
        .order('tanggal', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setListJurnalGW(data || []);
    } catch (error) {
      console.error('Failed to load epiket_jurnal_gw:', error);
    } finally {
      setIsLoadingJurnal(false);
    }
  }, []);

  useEffect(() => {
    loadJurnalGW();
  }, [loadJurnalGW]);

  const addJurnalGW = useCallback(async (item) => {
    if (!isSupabaseConfigured || !supabase) {
      setListJurnalGW((prev) => [item, ...prev]);
      return true;
    }
    try {
      const { data, error } = await supabase
        .from('epiket_jurnal_gw')
        .insert([item])
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Perubahan ditolak oleh RLS epiket_jurnal_gw.');
      }
      setListJurnalGW((prev) => [data[0], ...prev]);
      return true;
    } catch (error) {
      console.error('Failed to add jurnal GW:', error);
      return false;
    }
  }, []);

  const updateJurnalGW = useCallback(async (item) => {
    if (!isSupabaseConfigured || !supabase) {
      setListJurnalGW((prev) => prev.map((j) => (j.id === item.id ? item : j)));
      return true;
    }
    try {
      const { data, error } = await supabase
        .from('epiket_jurnal_gw')
        .update(item)
        .eq('id', item.id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Gagal memperbarui jurnal GW.');
      }
      setListJurnalGW((prev) => prev.map((j) => (j.id === item.id ? data[0] : j)));
      return true;
    } catch (error) {
      console.error('Failed to update jurnal GW:', error);
      return false;
    }
  }, []);

  const deleteJurnalGW = useCallback(async (id) => {
    if (!isSupabaseConfigured || !supabase) {
      setListJurnalGW((prev) => prev.filter((j) => j.id !== id));
      return true;
    }
    try {
      const { error } = await supabase
        .from('epiket_jurnal_gw')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setListJurnalGW((prev) => prev.filter((j) => j.id !== id));
      return true;
    } catch (error) {
      console.error('Failed to delete jurnal GW:', error);
      return false;
    }
  }, []);

  return {
    listJurnalGW,
    isLoadingJurnal,
    addJurnalGW,
    updateJurnalGW,
    deleteJurnalGW,
    reloadJurnalGW: loadJurnalGW,
  };
};