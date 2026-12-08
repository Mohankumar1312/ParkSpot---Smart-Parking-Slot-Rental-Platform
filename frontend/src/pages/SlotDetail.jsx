import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useSlots } from '../hooks/useSlots';
import { useBookings } from '../hooks/useBookings';
import { useAuth } from '../context/AuthContext';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function SlotDetail() {
  const { id }             = useParams();
  const [searchParams]     = useSearchParams();
  const navigate           = useNavigate();
  const { user }           = useAuth();
  const { getSlot }        = useSlots();
  const { createBooking }  = useBookings();

  const [slot, setSlot]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]   = useState(false);
  const [error, setError]       = useState('');

  // Pre-fill dates from Search page if passed via URL
  const [form, setForm] = useState({
    vehicleType:  '4-wheeler',
    licensePlate: '',
    startTime:    searchParams.get('from') || '',
    endTime:      searchParams.get('to')   || '',
    pricingType:  'hourly',
  });

  useEffect(() => {
    getSlot(id).then(data => {
      setSlot(data);
      // Set default vehicle type to first supported
      if (data?.vehicleTypes?.length > 0) {
        setForm(p => ({ ...p, vehicleType: data.vehicleTypes[0] }));
      }
    }).finally(() => setLoading(false));
  }, [id]);

  const handleChange = e =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  // Calculate estimated cost
  const calcCost = () => {
    if (!form.startTime || !form.endTime || !slot) return null;
    const diff = (new Date(form.endTime) - new Date(form.startTime)) / (1000 * 60 * 60);
    if (diff <= 0) return null;
    if (form.pricingType === 'hourly') return { amount: Math.ceil(diff) * (slot.pricing.hourly || 0), label: `${Math.ceil(diff)} hr × ₹${slot.pricing.hourly}` };
    if (form.pricingType === 'daily')  return { amount: Math.ceil(diff / 24) * (slot.pricing.daily || 0), label: `${Math.ceil(diff / 24)} day × ₹${slot.pricing.daily}` };
    if (form.pricingType === 'monthly') return { amount: slot.pricing.monthly || 0, label: 'Monthly flat rate' };
    return null;
  };

  const handleBook = async e => {
    e.preventDefault();
    if (!user) return navigate('/login');

    if (new Date(form.endTime) <= new Date(form.startTime)) {
      setError('End time must be after start time.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await createBooking({
        slotId: id,
        vehicle: { type: form.vehicleType, licensePlate: form.licensePlate },
        startTime:   form.startTime,
        endTime:     form.endTime,
        pricingType: form.pricingType,
      });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-loading">Loading slot details…</div>;
  if (!slot)   return <div className="page-error">Slot not found.</div>;

  const lat = slot.location?.coordinates?.[1];
  const lng = slot.location?.coordinates?.[0];
  const hasLocation = lat && lng;
  const cost = calcCost();

  // Google Maps directions URL
  const googleMapsUrl = hasLocation
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(slot.address)}`;

  return (
    <div className="slot-detail-page">

      {/* ── Left: Info + Map ── */}
      <div className="slot-detail-info">
        <h1>{slot.title}</h1>
        <p className="slot-address">📍 {slot.address}</p>
        {slot.description && <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>{slot.description}</p>}

        {/* ── Location Map ── */}
        {hasLocation && (
          <div className="slot-map-section">
            <div className="slot-map-header">
              <h3>📍 Location</h3>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="directions-btn"
              >
                🗺 Get directions →
              </a>
            </div>

            <div className="slot-map-container">
              <MapContainer
                center={[lat, lng]}
                zoom={16}
                style={{ height: '100%', width: '100%', borderRadius: '10px' }}
                zoomControl={true}
                scrollWheelZoom={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[lat, lng]}>
                  <Popup>
                    <strong>{slot.title}</strong><br />
                    {slot.address}
                  </Popup>
                </Marker>
              </MapContainer>
            </div>

            <div className="slot-coords">
              <span>🌐 {lat.toFixed(5)}, {lng.toFixed(5)}</span>
              <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
                Open in Google Maps ↗
              </a>
            </div>
          </div>
        )}

        {/* ── Meta info ── */}
        <div className="slot-meta">
          <div>
            <strong>Vehicle types</strong>
            <p>{slot.vehicleTypes.map(v => v === '2-wheeler' ? '🛵 2-wheeler' : '🚗 4-wheeler').join(', ')}</p>
          </div>
          <div>
            <strong>Total slots</strong>
            <p>{slot.totalSlots} available</p>
          </div>
          <div>
            <strong>Owner</strong>
            <p>{slot.owner?.name}</p>
          </div>
        </div>

        {/* ── Pricing ── */}
        <div className="slot-pricing-detail">
          <h3>Pricing</h3>
          {slot.pricing.hourly  && <div className="price-row"><span>⏱ Hourly</span><span>₹{slot.pricing.hourly}/hr</span></div>}
          {slot.pricing.daily   && <div className="price-row"><span>📅 Daily</span><span>₹{slot.pricing.daily}/day</span></div>}
          {slot.pricing.monthly && <div className="price-row"><span>🗓 Monthly</span><span>₹{slot.pricing.monthly}/mo</span></div>}
        </div>

        {/* ── Availability ── */}
        <div className="slot-hours">
          <h3>Availability</h3>
          <p>🕐 {slot.availabilitySchedule?.openTime} – {slot.availabilitySchedule?.closeTime}</p>
          <p>📆 {slot.availabilitySchedule?.daysOpen?.join(', ')}</p>
        </div>
      </div>

      {/* ── Right: Booking Panel ── */}
      <div className="booking-panel">
        {success ? (
          <div className="booking-success">
            <div className="success-icon">✓</div>
            <h2>Booking confirmed!</h2>
            <p>Your slot has been reserved. Check your bookings for details.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
              <button className="btn-primary" onClick={() => navigate('/bookings')}>
                View my bookings
              </button>
              <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer"
                className="btn-secondary" style={{ textAlign: 'center' }}>
                🗺 Get directions to parking
              </a>
            </div>
          </div>
        ) : (
          <form className="booking-form" onSubmit={handleBook}>
            <h2>Reserve this slot</h2>
            {slot.autoApprove
              ? <p className="auto-approve-badge">⚡ Instant confirmation</p>
              : <p className="manual-approve-badge">⏳ Owner approval required</p>
            }

            <label>Vehicle type</label>
            <select name="vehicleType" value={form.vehicleType} onChange={handleChange}>
              {slot.vehicleTypes.map(v => (
                <option key={v} value={v}>{v === '2-wheeler' ? '🛵 2-wheeler' : '🚗 4-wheeler'}</option>
              ))}
            </select>

            <label>Licence plate</label>
            <input name="licensePlate" placeholder="e.g. KA01AB1234"
              value={form.licensePlate} onChange={handleChange} required maxLength={20} />

            <label>Start time</label>
            <input name="startTime" type="datetime-local"
              value={form.startTime} min={nowLocal()} onChange={handleChange} required />

            <label>End time</label>
            <input name="endTime" type="datetime-local"
              value={form.endTime} min={form.startTime || nowLocal()} onChange={handleChange} required />

            <label>Pricing plan</label>
            <select name="pricingType" value={form.pricingType} onChange={handleChange}>
              {slot.pricing.hourly  && <option value="hourly">⏱ Hourly — ₹{slot.pricing.hourly}/hr</option>}
              {slot.pricing.daily   && <option value="daily">📅 Daily — ₹{slot.pricing.daily}/day</option>}
              {slot.pricing.monthly && <option value="monthly">🗓 Monthly — ₹{slot.pricing.monthly}/mo</option>}
            </select>

            {/* Estimated cost */}
            {cost && (
              <div className="cost-estimate">
                <span>{cost.label}</span>
                <strong>≈ ₹{cost.amount}</strong>
              </div>
            )}

            {error && <p className="error-msg" role="alert">{error}</p>}

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Booking…' : slot.autoApprove ? '⚡ Book now' : '📋 Request booking'}
            </button>

            {!user && (
              <p className="hint">You'll be asked to sign in before confirming.</p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
