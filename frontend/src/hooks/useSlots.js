import { useState, useCallback } from 'react';
import api from '../utils/api';

export const useSlots = () => {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchSlots = useCallback(async ({ lat, lng, vehicleType, maxDistance = 5000 }) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (lat) params.append('lat', lat);
      if (lng) params.append('lng', lng);
      if (vehicleType) params.append('vehicleType', vehicleType);
      params.append('maxDistance', maxDistance);

      const { data } = await api.get(`/slots?${params.toString()}`);
      setSlots(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }, []);

  const getSlot = useCallback(async (id) => {
    const { data } = await api.get(`/slots/${id}`);
    return data;
  }, []);

  const getMyListings = useCallback(async () => {
    const { data } = await api.get('/slots/owner/my-listings');
    return data;
  }, []);

  const createSlot = useCallback(async (payload) => {
    const { data } = await api.post('/slots', payload);
    return data;
  }, []);

  const updateSlot = useCallback(async (id, payload) => {
    const { data } = await api.put(`/slots/${id}`, payload);
    return data;
  }, []);

  return { slots, loading, error, searchSlots, getSlot, getMyListings, createSlot, updateSlot };
};
