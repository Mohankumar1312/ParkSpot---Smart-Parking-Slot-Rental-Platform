import { useState, useEffect } from 'react';
import api from '../utils/api';

export default function OwnerEarnings() {
  const [listings, setListings] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: slots } = await api.get('/slots/owner/my-listings');
      setListings(slots);

      const bookingPromises = slots.map(s =>
        api.get(`/bookings/slot/${s._id}`).then(r => r.data).catch(() => [])
      );
      const results = await Promise.all(bookingPromises);
      setAllBookings(results.flat());
      setLoading(false);
    };
    load();
  }, []);

  const totalEarned = allBookings
    .filter(b => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  const totalPending = allBookings
    .filter(b => b.status === 'pending')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  const bySlot = listings.map(slot => {
    const bks = allBookings.filter(b => b.slot?._id === slot._id || b.slot === slot._id);
    const earned = bks.filter(b => ['confirmed','completed'].includes(b.status))
                      .reduce((s, b) => s + (b.totalAmount || 0), 0);
    return { slot, bookings: bks.length, earned };
  });

  if (loading) return <div className="page-loading">Loading earnings…</div>;

  return (
    <div className="earnings-page">
      <h1>Earnings</h1>

      <div className="stat-grid" style={{ marginBottom: '2rem' }}>
        <div className="stat-card accent">
          <div className="stat-val">₹{totalEarned.toLocaleString()}</div>
          <div className="stat-label">Total earned</div>
        </div>
        <div className="stat-card">
          <div className="stat-val">{allBookings.length}</div>
          <div className="stat-label">Total bookings</div>
        </div>
        <div className="stat-card">
          <div className="stat-val">₹{totalPending.toLocaleString()}</div>
          <div className="stat-label">Pending confirmation</div>
        </div>
        <div className="stat-card">
          <div className="stat-val">{listings.length}</div>
          <div className="stat-label">Active listings</div>
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Earnings by listing</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Listing</th><th>Address</th><th>Total bookings</th><th>Earned (₹)</th></tr>
          </thead>
          <tbody>
            {bySlot.map(({ slot, bookings, earned }) => (
              <tr key={slot._id}>
                <td>{slot.title}</td>
                <td style={{ fontSize: '0.8rem' }}>{slot.address}</td>
                <td>{bookings}</td>
                <td><strong>₹{earned.toLocaleString()}</strong></td>
              </tr>
            ))}
            {bySlot.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: 'center', color: '#9ca3af' }}>No listings yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 style={{ margin: '2rem 0 1rem' }}>Recent bookings</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Driver</th><th>Slot</th><th>From</th><th>Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            {allBookings.slice(0, 20).map(b => (
              <tr key={b._id}>
                <td>{b.user?.name || '—'}</td>
                <td>{b.slot?.title || '—'}</td>
                <td style={{ fontSize: '0.8rem' }}>{new Date(b.startTime).toLocaleString()}</td>
                <td>₹{b.totalAmount}</td>
                <td>
                  <span className={`status-pill ${b.status === 'confirmed' || b.status === 'completed' ? 'active' : 'paused'}`}>
                    {b.status}
                  </span>
                </td>
              </tr>
            ))}
            {allBookings.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af' }}>No bookings yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
