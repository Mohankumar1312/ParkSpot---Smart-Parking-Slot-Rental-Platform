import { useState, useCallback } from 'react';
import api from '../utils/api';

export const useBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMyBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  const createBooking = useCallback(async (payload) => {
    const { data } = await api.post('/bookings', payload);
    return data;
  }, []);

  const updateBookingStatus = useCallback(async (id, status) => {
    const { data } = await api.patch(`/bookings/${id}/status`, { status });
    return data;
  }, []);

  const getSlotBookings = useCallback(async (slotId) => {
    const { data } = await api.get(`/bookings/slot/${slotId}`);
    return data;
  }, []);

  return {
    bookings, loading, error,
    fetchMyBookings, createBooking, updateBookingStatus, getSlotBookings,
  };
};
