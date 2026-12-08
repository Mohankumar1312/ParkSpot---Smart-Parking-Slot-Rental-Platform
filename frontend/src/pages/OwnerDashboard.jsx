import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSlots } from '../hooks/useSlots';

export default function OwnerDashboard() {
  const { getMyListings, updateSlot } = useSlots();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyListings().then(setListings).finally(() => setLoading(false));
  }, []);

  const toggleActive = async (slot) => {
    const updated = await updateSlot(slot._id, { isActive: !slot.isActive });
    setListings(prev => prev.map(s => s._id === updated._id ? updated : s));
  };

  if (loading) return <div className="page-loading">Loading your listings…</div>;

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>My parking listings</h1>
        <Link to="/owner/new-listing" className="btn-primary">+ Add new listing</Link>
      </div>

      {listings.length === 0 ? (
        <div className="empty-state">
          <p>You haven't listed any parking spaces yet.</p>
          <Link to="/owner/new-listing" className="btn-primary">Add your first listing</Link>
        </div>
      ) : (
        <div className="listings-grid">
          {listings.map(slot => (
            <div key={slot._id} className={`listing-card ${!slot.isActive ? 'inactive' : ''}`}>
              <div className="listing-card-header">
                <h3>{slot.title}</h3>
                <span className={`status-pill ${slot.isActive ? 'active' : 'paused'}`}>
                  {slot.isActive ? 'Active' : 'Paused'}
                </span>
              </div>
              <p>{slot.address}</p>
              <div className="listing-meta">
                <span>{slot.totalSlots} slot{slot.totalSlots > 1 ? 's' : ''}</span>
                <span>{slot.vehicleTypes.join(', ')}</span>
                {slot.pricing.hourly && <span>₹{slot.pricing.hourly}/hr</span>}
              </div>
              <div className="listing-actions">
                <Link to={`/owner/listings/${slot._id}/bookings`} className="btn-ghost-sm">Bookings</Link>
                <Link to={`/owner/listings/${slot._id}/block-dates`} className="btn-ghost-sm">Block dates</Link>
                <button
                  className="btn-ghost-sm"
                  onClick={() => toggleActive(slot)}
                >{slot.isActive ? 'Pause' : 'Activate'}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
