import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const mapFromDb = (row) => ({
  id: row.id,
  nama: row.nama || row.nama_siswa || '',
  kelas: row.kelas || '',
  tipe: row.tipe || row.jenis || '',
  detail: row.detail || '',
  tindakLanjut: row.tindak_lanjut || '',
  totalDenda: Number(row.total_denda ?? row.nominal_denda) || 0,
  timestamp:
    Number(row.timestamp) ||
    (row.created_at ? new Date(row.created_at).getTime() : Date.now()),
  kategori: row.kategori || 'ringan',
  dicatatOleh: row.dicatat_oleh || '',
  statusTl: row.status_tl || 'none',
  pemicuTl: row.pemicu_tl || '',
  catatanTl: row.catatan_tl || '',
  tindakanTl: row.tindakan_tl || '',
  ditanganiOleh: row.ditindaklanjuti_oleh || '',
  waktuTl: row.tgl_tl ? new Date(row.tgl_tl).getTime() : null,
  fotoTl: row.foto_tl || '',
});

const mapToDb = (item) => {
  const ts = Number(item.timestamp) || Date.now();
  const payload = {
    id: item.id,
    tanggal: new Date(ts).toISOString().split('T')[0],
    jenis: item.tipe || '',
    tipe: item.tipe || '',
    nama_siswa: item.nama || '',
    nama: item.nama || '',
    kelas: item.kelas || '',
    detail: item.detail || '',
    nominal_denda: Number(item.totalDenda) || 0,
    total_denda: Number(item.totalDenda) || 0,
    kategori: item.kategori || 'ringan',
    dicatat_oleh: item.dicatatOleh || '',
    status_tl: item.statusTl || 'none',
    pemicu_tl: item.pemicuTl || '',
    tindak_lanjut: item.tindakLanjut || '',
    timestamp: ts,
  };

  if (item.catatanTl !== undefined) payload.catatan_tl = item.catatanTl;
  if (item.tindakanTl !== undefined) payload.tindakan_tl = item.tindakanTl;
  if (item.fotoTl !== undefined) payload.foto_tl = item.fotoTl;
  if (item.ditanganiOleh !== undefined); {
    payload.ditindaklanjuti_oleh = item.ditanganiOleh;
  }
  if (item.waktuTl) {
    payload.tgl_tl = new Date(item.waktuTl).toISOString();
  }

  return payload;
};

export const useLaporan = () => {
  const [laporanHarian, setLaporanHarian] = useState([]);

  const loadLaporan = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const { data, error } = await supabase
        .from('epiket_laporan')
        .select('*')
        .order('timestamp', { ascending: false });

      if (error) throw error;
      setLaporanHarian((data || []).map(mapFromDb));
    } catch (error) {
      console.error('Failed to load laporan from Supabase:', error);
    }
  }, []);

  const addLaporan = useCallback(async (log) => {
    if (!isSupabaseConfigured || !supabase) {
      setLaporanHarian((prev) => [log, ...prev]);
      return true;
    }
    try {
      const { error } = await supabase.from('epiket_laporan').insert([mapToDb(log)]);
      if (error) throw error;
      setLaporanHarian((prev) => [log, ...prev]);
      return true;
    } catch (error) {
      console.error('Failed to add laporan:', error);
      return false;
    }
  }, []);

  const deleteLaporan = useCallback(async (id) => {
    if (!isSupabaseConfigured || !supabase) {
      setLaporanHarian((prev) => prev.filter((l) => l.id !== id));
      return true;
    }
    try {
      const { error } = await supabase.from('epiket_laporan').delete().eq('id', id);
      if (error) throw error;
      setLaporanHarian((prev) => prev.filter((l) => l.id !== id));
      return true;
    } catch (error) {
      console.error('Failed to delete laporan:', error);
      return false;
    }
  }, []);

  const updateLaporan = useCallback(async (updatedItem) => {
    if (!isSupabaseConfigured || !supabase) {
      setLaporanHarian((prev) =>
        prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
      );
      return true;
    }
    try {
      const { error } = await supabase
        .from('epiket_laporan')
        .update(mapToDb(updatedItem))
        .eq('id', updatedItem.id);
      if (error) throw error;
      setLaporanHarian((prev) =>
        prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
      );
      return true;
    } catch (error) {
      console.error('Failed to update laporan:', error);
      return false;
    }
  }, []);

  const saveTindakLanjut = useCallback(async (id, tlData) => {
    const dbPayload = {
      status_tl: tlData.statusTl,
      catatan_tl: tlData.catatanTl,
      ditindaklanjuti_oleh: tlData.ditanganiOleh,
      tgl_tl: tlData.waktuTl
        ? new Date(tlData.waktuTl).toISOString()
        : new Date().toISOString(),
    };

    if (tlData.tindakanTl) dbPayload.tindakan_tl = tlData.tindakanTl;
    if (tlData.pemicuTl) dbPayload.pemicu_tl = tlData.pemicuTl;
    if (tlData.fotoTl !== undefined) dbPayload.foto_tl = tlData.fotoTl;

    if (!isSupabaseConfigured || !supabase) {
      setLaporanHarian((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...tlData } : item))
      );
      return true;
    }

    try {
      const { error } = await supabase
        .from('epiket_laporan')
        .update(dbPayload)
        .eq('id', id);

      if (error) throw error;

      setLaporanHarian((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...tlData } : item))
      );
      return true;
    } catch (error) {
      console.error('Failed to save tindak lanjut:', error);
      return false;
    }
  }, []);

  const replaceAllLaporan = useCallback(async (newList) => {
    if (!isSupabaseConfigured || !supabase) {
      setLaporanHarian(newList);
      return true;
    }
    try {
      await supabase.from('epiket_laporan').delete().neq('id', '');
      if (newList.length > 0) {
        const { error } = await supabase
          .from('epiket_laporan')
          .insert(newList.map(mapToDb));
        if (error) throw error;
      }
      setLaporanHarian(newList);
      return true;
    } catch (error) {
      console.error('Failed to restore laporan:', error);
      return false;
    }
  }, []);

  useEffect(() => {
    loadLaporan();
  }, [loadLaporan]);

  return {
    laporanHarian,
    setLaporanHarian,
    addLaporan,
    deleteLaporan,
    updateLaporan,
    saveTindakLanjut,
    replaceAllLaporan,
    reloadLaporan: loadLaporan,
  };
};