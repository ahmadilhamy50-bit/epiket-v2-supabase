import { useState, useEffect, useCallback } from 'react';
import { INITIAL_GURU, INITIAL_SISWA, INITIAL_PELANGGARAN } from '../lib/constants';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const useMasterData = () => {
  const [dataGuru, setDataGuru] = useState(INITIAL_GURU);
  const [dataSiswa, setDataSiswa] = useState(INITIAL_SISWA);
  const [listPelanggaran, setListPelanggaran] = useState(INITIAL_PELANGGARAN);

  const loadTable = useCallback(async (tableName, initialData, setter) => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        const { error: seedErr } = await supabase.from(tableName).insert(initialData);
        if (!seedErr) setter(initialData);
      } else {
        setter(data);
      }
    } catch (error) {
      console.error(`Failed to load ${tableName}:`, error);
    }
  }, []);

  useEffect(() => {
    loadTable('epiket_guru', INITIAL_GURU, setDataGuru);
    loadTable('epiket_siswa', INITIAL_SISWA, setDataSiswa);
    loadTable('epiket_pelanggaran', INITIAL_PELANGGARAN, setListPelanggaran);
  }, [loadTable]);

  const addItem = useCallback(async (tableName, item, setter) => {
    if (!isSupabaseConfigured || !supabase) {
      setter((prev) => [...prev, item]);
      return true;
    }
    try {
      const { error } = await supabase.from(tableName).insert([item]);
      if (error) throw error;
      setter((prev) => [...prev, item]);
      return true;
    } catch (error) {
      console.error(`Failed to add item to ${tableName}:`, error);
      return false;
    }
  }, []);

  const bulkAddSiswa = useCallback(async (newSiswaList) => {
    if (!newSiswaList.length) return true;
    if (!isSupabaseConfigured || !supabase) {
      setDataSiswa((prev) => [...prev, ...newSiswaList]);
      return true;
    }
    try {
      const { error } = await supabase.from('epiket_siswa').insert(newSiswaList);
      if (error) throw error;
      setDataSiswa((prev) => [...prev, ...newSiswaList]);
      return true;
    } catch (error) {
      console.error('Failed to bulk insert siswa:', error);
      return false;
    }
  }, []);

  const deleteItem = useCallback(async (tableName, id, setter) => {
    if (!isSupabaseConfigured || !supabase) {
      setter((prev) => prev.filter((item) => item.id !== id));
      return true;
    }
    try {
      const { error } = await supabase.from(tableName).delete().eq('id', id);
      if (error) throw error;
      setter((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (error) {
      console.error(`Failed to delete item from ${tableName}:`, error);
      return false;
    }
  }, []);

  const updateItem = useCallback(async (tableName, item, setter) => {
    if (!isSupabaseConfigured || !supabase) {
      setter((prev) => prev.map((i) => (i.id === item.id ? item : i)));
      return true;
    }
    try {
      const { error } = await supabase.from(tableName).update(item).eq('id', item.id);
      if (error) throw error;
      setter((prev) => prev.map((i) => (i.id === item.id ? item : i)));
      return true;
    } catch (error) {
      console.error(`Failed to update item in ${tableName}:`, error);
      return false;
    }
  }, []);

  const replaceMasterTables = useCallback(async ({ guru, siswa, pelanggaran }) => {
    if (!isSupabaseConfigured || !supabase) {
      setDataGuru(guru);
      setDataSiswa(siswa);
      setListPelanggaran(pelanggaran);
      return true;
    }
    try {
      await supabase.from('epiket_guru').delete().neq('id', '');
      if (guru?.length) await supabase.from('epiket_guru').insert(guru);

      await supabase.from('epiket_siswa').delete().neq('id', '');
      if (siswa?.length) await supabase.from('epiket_siswa').insert(siswa);

      await supabase.from('epiket_pelanggaran').delete().neq('id', '');
      if (pelanggaran?.length) await supabase.from('epiket_pelanggaran').insert(pelanggaran);

      setDataGuru(guru || []);
      setDataSiswa(siswa || []);
      setListPelanggaran(pelanggaran || []);
      return true;
    } catch (error) {
      console.error('Failed to replace master tables:', error);
      return false;
    }
  }, []);

  return {
    dataGuru,
    setDataGuru,
    dataSiswa,
    setDataSiswa,
    listPelanggaran,
    setListPelanggaran,
    addGuru: (item) => addItem('epiket_guru', item, setDataGuru),
    updateGuru: (item) => updateItem('epiket_guru', item, setDataGuru),
    deleteGuru: (id) => deleteItem('epiket_guru', id, setDataGuru),
    addSiswa: (item) => addItem('epiket_siswa', item, setDataSiswa),
    bulkAddSiswa,
    deleteSiswa: (id) => deleteItem('epiket_siswa', id, setDataSiswa),
    updateSiswa: (item) => updateItem('epiket_siswa', item, setDataSiswa),
    addPelanggaran: (item) => addItem('epiket_pelanggaran', item, setListPelanggaran),
    deletePelanggaran: (id) => deleteItem('epiket_pelanggaran', id, setListPelanggaran),
    replaceMasterTables,
    reloadData: () => {
      loadTable('epiket_guru', INITIAL_GURU, setDataGuru);
      loadTable('epiket_siswa', INITIAL_SISWA, setDataSiswa);
      loadTable('epiket_pelanggaran', INITIAL_PELANGGARAN, setListPelanggaran);
    },
  };
};
