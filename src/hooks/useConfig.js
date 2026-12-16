import { useState, useEffect, useCallback } from 'react';
import {
  INITIAL_JADWAL,
  DEFAULT_FINE_AMOUNT,
  DEFAULT_PIN,
  INITIAL_KOP_SURAT
} from '../lib/constants';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const useConfig = () => {
  const [jadwalPiket, setJadwalPiket] = useState(INITIAL_JADWAL);
  const [nominalDendaPerPoin, setNominalDendaPerPoin] = useState(DEFAULT_FINE_AMOUNT);
  const [appPin, setAppPin] = useState(DEFAULT_PIN);
  const [kopSurat, setKopSurat] = useState(INITIAL_KOP_SURAT);

  const saveConfig = useCallback(async (key, value) => {
    if (!isSupabaseConfigured || !supabase) return true;
    try {
      const { data, error } = await supabase
        .from('epiket_config')
        .upsert(
          { key, value, updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        )
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Perubahan ditolak oleh kebijakan akses (RLS) database.');
      }
      return true;
    } catch (error) {
      console.error(`Failed to save config ${key}:`, error);
      return false;
    }
  }, []);

  const loadConfig = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const { data, error } = await supabase.from('epiket_config').select('*');
      if (error) throw error;

      const map = {};
      (data || []).forEach((row) => {
        let val = row.value;
        if (typeof val === 'string') {
          try {
            val = JSON.parse(val);
          } catch {
            // Biarkan sebagai string biasa (misalnya appPin)
          }
        }
        map[row.key] = val;
      });

      if (map.jadwalPiket) {
        setJadwalPiket(map.jadwalPiket);
      } else {
        await saveConfig('jadwalPiket', INITIAL_JADWAL);
      }

      if (map.nominalDenda !== undefined) {
        setNominalDendaPerPoin(Number(map.nominalDenda));
      } else {
        await saveConfig('nominalDenda', DEFAULT_FINE_AMOUNT);
      }

      if (map.appPin) {
        setAppPin(String(map.appPin));
      } else {
        await saveConfig('appPin', DEFAULT_PIN);
      }

      if (map.kopSurat) {
        setKopSurat(map.kopSurat);
      } else {
        await saveConfig('kopSurat', INITIAL_KOP_SURAT);
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  }, [saveConfig]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  return {
    jadwalPiket,
    setJadwalPiket,
    nominalDendaPerPoin,
    setNominalDendaPerPoin,
    appPin,
    setAppPin,
    kopSurat,
    setKopSurat,
    saveConfig,
    reloadConfig: loadConfig,
  };
};
