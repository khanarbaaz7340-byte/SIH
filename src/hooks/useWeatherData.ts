import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface WeatherData {
  id: string;
  location: string;
  temperature: number;
  humidity: number;
  wind_speed: number;
  description: string;
  icon: string;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
}

export const useWeatherData = () => {
  const [weatherData, setWeatherData] = useState<WeatherData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWeatherData = async (location?: string) => {
    try {
      setLoading(true);
      let query = supabase
        .from('weather_data')
        .select('*');

      if (location) {
        query = query.ilike('location', `%${location}%`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setWeatherData(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch weather data');
    } finally {
      setLoading(false);
    }
  };

  const addWeatherData = async (weather: Omit<WeatherData, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('weather_data')
        .insert([weather])
        .select()
        .single();

      if (error) throw error;
      setWeatherData(prev => [data, ...prev]);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add weather data');
      throw err;
    }
  };

  const updateWeatherData = async (id: string, updates: Partial<WeatherData>) => {
    try {
      const { data, error } = await supabase
        .from('weather_data')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setWeatherData(prev => prev.map(weather => weather.id === id ? data : weather));
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update weather data');
      throw err;
    }
  };

  const deleteWeatherData = async (id: string) => {
    try {
      const { error } = await supabase
        .from('weather_data')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setWeatherData(prev => prev.filter(weather => weather.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete weather data');
      throw err;
    }
  };

  useEffect(() => {
    fetchWeatherData();
  }, []);

  return {
    weatherData,
    loading,
    error,
    fetchWeatherData,
    addWeatherData,
    updateWeatherData,
    deleteWeatherData,
    refetch: () => fetchWeatherData()
  };
};
