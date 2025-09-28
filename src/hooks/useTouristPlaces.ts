import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface TouristPlace {
  id: string;
  name: string;
  location: string;
  description: string;
  category: string;
  rating: number;
  image_url: string;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
}

export const useTouristPlaces = () => {
  const [places, setPlaces] = useState<TouristPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlaces = async (filters?: {
    location?: string;
    category?: string;
    minRating?: number;
  }) => {
    try {
      setLoading(true);
      let query = supabase
        .from('tourist_places')
        .select('*');

      if (filters?.location) {
        query = query.ilike('location', `%${filters.location}%`);
      }
      if (filters?.category) {
        query = query.eq('category', filters.category);
      }
      if (filters?.minRating) {
        query = query.gte('rating', filters.minRating);
      }

      const { data, error } = await query.order('rating', { ascending: false });

      if (error) throw error;
      setPlaces(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch places');
    } finally {
      setLoading(false);
    }
  };

  const addPlace = async (place: Omit<TouristPlace, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('tourist_places')
        .insert([place])
        .select()
        .single();

      if (error) throw error;
      setPlaces(prev => [...prev, data]);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add place');
      throw err;
    }
  };

  const updatePlace = async (id: string, updates: Partial<TouristPlace>) => {
    try {
      const { data, error } = await supabase
        .from('tourist_places')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setPlaces(prev => prev.map(place => place.id === id ? data : place));
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update place');
      throw err;
    }
  };

  const deletePlace = async (id: string) => {
    try {
      const { error } = await supabase
        .from('tourist_places')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setPlaces(prev => prev.filter(place => place.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete place');
      throw err;
    }
  };

  useEffect(() => {
    fetchPlaces();
  }, []);

  return {
    places,
    loading,
    error,
    fetchPlaces,
    addPlace,
    updatePlace,
    deletePlace,
    refetch: () => fetchPlaces()
  };
};
