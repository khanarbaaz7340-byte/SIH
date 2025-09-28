import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Transport {
  id: string;
  type: string;
  name: string;
  from_location: string;
  to_location: string;
  departure_time: string;
  arrival_time: string;
  price: number;
  duration: string;
  available_seats: number;
  created_at: string;
  updated_at: string;
}

export const useTransport = () => {
  const [transports, setTransports] = useState<Transport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTransports = async (filters?: {
    type?: string;
    from_location?: string;
    to_location?: string;
    date?: string;
  }) => {
    try {
      setLoading(true);
      let query = supabase
        .from('transports')
        .select('*');

      if (filters?.type) {
        query = query.eq('type', filters.type);
      }
      if (filters?.from_location) {
        query = query.ilike('from_location', `%${filters.from_location}%`);
      }
      if (filters?.to_location) {
        query = query.ilike('to_location', `%${filters.to_location}%`);
      }
      if (filters?.date) {
        query = query.gte('departure_time', filters.date);
      }

      const { data, error } = await query.order('departure_time', { ascending: true });

      if (error) throw error;
      setTransports(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch transports');
    } finally {
      setLoading(false);
    }
  };

  const addTransport = async (transport: Omit<Transport, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('transports')
        .insert([transport])
        .select()
        .single();

      if (error) throw error;
      setTransports(prev => [...prev, data]);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add transport');
      throw err;
    }
  };

  const updateTransport = async (id: string, updates: Partial<Transport>) => {
    try {
      const { data, error } = await supabase
        .from('transports')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setTransports(prev => prev.map(transport => transport.id === id ? data : transport));
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update transport');
      throw err;
    }
  };

  const deleteTransport = async (id: string) => {
    try {
      const { error } = await supabase
        .from('transports')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setTransports(prev => prev.filter(transport => transport.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete transport');
      throw err;
    }
  };

  useEffect(() => {
    fetchTransports();
  }, []);

  return {
    transports,
    loading,
    error,
    fetchTransports,
    addTransport,
    updateTransport,
    deleteTransport,
    refetch: () => fetchTransports()
  };
};
