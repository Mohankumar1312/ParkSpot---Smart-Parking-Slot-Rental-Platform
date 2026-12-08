import { useEffect } from 'react';
import { useBookings } from '../hooks/useBookings';

const STATUS_COLORS = {
  pending: '#f59e0b',
  confirmed: '#10b981',
  cancelled: '#ef4444',
  completed: '#6366f1',
};

export default function MyBookings() {
  const { bookings, loading, error, fetchMyBookings, updateBookingStatus } = useBookings();

  useEffect(() => { fetchMyBookings(); }, []);

  const handleCancel = async (id) => {
    if (window.confirm('Cancel this booking?')) {
      await updateBookingStatus(id, 'cancelled');
      fetchMyBookings();
    }
  };

  if (loading) return <div className="page-loading">Loading your bookings…</div>;

  return (
    <div className="bookings-page">
      <h1>My Bookings</h1>
      {error && <p className="error-msg">{error}</p>}
      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>No bookings yet.</p>
          <a href="/search" className="btn-primary">Find parking</a>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map(b => (
            <div key={b._id} className="booking-card">
              <div className="booking-card-header">
                <div>
                  <h3>{b.slot?.title}</h3>
                  <p>{b.slot?.address}</p>
                </div>
                <span className="status-badge" style={{ backgroundColor: STATUS_COLORS[b.status] }}>
                  {b.status}
                </span>
              </div>
              <div className="booking-card-meta">
                <div><strong>Vehicle</strong><p>{b.vehicle.type} · {b.vehicle.licensePlate}</p></div>
                <div><strong>From</strong><p>{new Date(b.startTime).toLocaleString()}</p></div>
                <div><strong>To</strong><p>{new Date(b.endTime).toLocaleString()}</p></div>
                <div><strong>Amount</strong><p>₹{b.totalAmount}</p></div>
              </div>
              {b.status === 'pending' || b.status === 'confirmed' ? (
                <button className="btn-danger-sm" onClick={() => handleCancel(b._id)}>Cancel booking</button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
