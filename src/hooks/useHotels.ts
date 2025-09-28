import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Hotel {
  id: string;
  name: string;
  location: string;
  price_per_night: number;
  rating: number;
  amenities: string[];
  description: string;
  image_url: string;
  created_at: string;
  updated_at: string;
}

export const useHotels = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHotels = async (filters?: {
    location?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
  }) => {
    try {
      setLoading(true);
      let query = supabase
        .from('hotels')
        .select('*');

      if (filters?.location) {
        query = query.ilike('location', `%${filters.location}%`);
      }
      if (filters?.minPrice) {
        query = query.gte('price_per_night', filters.minPrice);
      }
      if (filters?.maxPrice) {
        query = query.lte('price_per_night', filters.maxPrice);
      }
      if (filters?.minRating) {
        query = query.gte('rating', filters.minRating);
      }

      const { data, error } = await query.order('rating', { ascending: false });

      if (error) throw error;
      setHotels(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch hotels');
    } finally {
      setLoading(false);
    }
  };

  const addHotel = async (hotel: Omit<Hotel, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('hotels')
        .insert([hotel])
        .select()
        .single();

      if (error) throw error;
      setHotels(prev => [...prev, data]);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add hotel');
      throw err;
    }
  };

  const updateHotel = async (id: string, updates: Partial<Hotel>) => {
    try {
      const { data, error } = await supabase
        .from('hotels')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setHotels(prev => prev.map(hotel => hotel.id === id ? data : hotel));
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update hotel');
      throw err;
    }
  };

  const deleteHotel = async (id: string) => {
    try {
      const { error } = await supabase
        .from('hotels')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setHotels(prev => prev.filter(hotel => hotel.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete hotel');
      throw err;
    }
  };

  useEffect(() => {
    fetchHotels();
  }, []);

  return {
    hotels,
    loading,
    error,
    fetchHotels,
    addHotel,
    updateHotel,
    deleteHotel,
    refetch: () => fetchHotels()
  };
};
