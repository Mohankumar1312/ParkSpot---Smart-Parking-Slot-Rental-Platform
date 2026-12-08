import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useBookings } from '../hooks/useBookings';
import api from '../utils/api';

const STATUS_COLORS = {
  pending:   '#f59e0b',
  confirmed: '#10b981',
  cancelled: '#ef4444',
  completed: '#6366f1',
};

export default function ListingBookings() {
  const { id } = useParams();
  const { getSlotBookings, updateBookingStatus } = useBookings();
  const [slot, setSlot]         = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('all');

  useEffect(() => {
    const load = async () => {
      const [slotRes, bookingsRes] = await Promise.all([
        api.get(`/slots/${id}`),
        getSlotBookings(id),
      ]);
      setSlot(slotRes.data);
      setBookings(bookingsRes);
      setLoading(false);
    };
    load().catch(() => setLoading(false));
  }, [id]);

  const handleStatus = async (bookingId, status) => {
    try {
      await updateBookingStatus(bookingId, status);
      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status } : b));
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);

  const totalEarned = bookings
    .filter(b => ['confirmed', 'completed'].includes(b.status))
    .reduce((s, b) => s + (b.totalAmount || 0), 0);

  if (loading) return <div className="page-loading">Loading bookings…</div>;

  return (
    <div className="listing-bookings-page">
      <Link to="/owner/dashboard" className="btn-ghost-sm back-link">← Back to dashboard</Link>

      <div className="lb-header">
        <div>
          <h1>{slot?.title}</h1>
          <p>{slot?.address}</p>
        </div>
        <Link to={`/owner/listings/${id}/block-dates`} className="btn-secondary">
          Block dates
        </Link>
      </div>

      {/* Stats row */}
      <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card">
          <div className="stat-val">{bookings.length}</div>
          <div className="stat-label">Total bookings</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-val">₹{totalEarned.toLocaleString()}</div>
          <div className="stat-label">Total earned</div>
        </div>
        <div className="stat-card">
          <div className="stat-val">{bookings.filter(b => b.status === 'pending').length}</div>
          <div className="stat-label">Pending approval</div>
        </div>
        <div className="stat-card">
          <div className="stat-val">{bookings.filter(b => b.status === 'confirmed').length}</div>
          <div className="stat-label">Confirmed</div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="admin-tabs" style={{ marginBottom: '1rem' }}>
        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(s => (
          <button key={s} className={`admin-tab ${filter === s ? 'active' : ''}`}
            onClick={() => setFilter(s)} style={{ textTransform: 'capitalize' }}>
            {s} {s !== 'all' && `(${bookings.filter(b => b.status === s).length})`}
          </button>
        ))}
      </div>

      {/* Bookings list */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No {filter === 'all' ? '' : filter} bookings yet.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>From</th>
                <th>To</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b._id}>
                  <td>
                    <strong>{b.user?.name}</strong><br />
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{b.user?.email}</span><br />
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{b.user?.phone}</span>
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>
                    {b.vehicle?.type}<br />
                    <strong>{b.vehicle?.licensePlate}</strong>
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>{new Date(b.startTime).toLocaleString()}</td>
                  <td style={{ fontSize: '0.8rem' }}>{new Date(b.endTime).toLocaleString()}</td>
                  <td style={{ textTransform: 'capitalize', fontSize: '0.8rem' }}>{b.pricingType}</td>
                  <td><strong>₹{b.totalAmount}</strong></td>
                  <td>
                    <span className="status-badge" style={{ background: STATUS_COLORS[b.status] }}>
                      {b.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {b.status === 'pending' && (
                        <>
                          <button className="btn-ghost-sm"
                            style={{ color: '#10b981', borderColor: '#10b981' }}
                            onClick={() => handleStatus(b._id, 'confirmed')}>
                            Confirm
                          </button>
                          <button className="btn-danger-sm"
                            onClick={() => handleStatus(b._id, 'cancelled')}>
                            Reject
                          </button>
                        </>
                      )}
                      {b.status === 'confirmed' && (
                        <>
                          <button className="btn-ghost-sm"
                            style={{ color: '#6366f1', borderColor: '#6366f1' }}
                            onClick={() => handleStatus(b._id, 'completed')}>
                            Mark done
                          </button>
                          <button className="btn-danger-sm"
                            onClick={() => handleStatus(b._id, 'cancelled')}>
                            Cancel
                          </button>
                        </>
                      )}
                      {['completed', 'cancelled'].includes(b.status) && (
                        <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>No actions</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
