import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const useDatabase = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setIsConnected(false);
        setIsLoading(false);
        return;
      }
      try {
        const { error } = await supabase.from('epiket_config').select('key').limit(1);
        setIsConnected(!error);
      } catch {
        setIsConnected(false);
      } finally {
        setIsLoading(false);
      }
    };
    checkConnection();
  }, []);

  return { supabase, isConnected, isLoading };
};
