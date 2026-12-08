import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useSlots } from '../hooks/useSlots';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru

// ── Click handler inside map ──────────────────────────────────
function MapClickHandler({ onLocationPick }) {
  useMapEvents({
    click(e) {
      onLocationPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function NewListing() {
  const { createSlot } = useSlots();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title:        '',
    description:  '',
    address:      '',
    lat:          '',
    lng:          '',
    totalSlots:   1,
    vehicleTypes: [],
    pricingHourly:  '',
    pricingDaily:   '',
    pricingMonthly: '',
    openTime:  '06:00',
    closeTime: '22:00',
    daysOpen:  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    autoApprove: true,
  });

  const [mapCenter, setMapCenter]       = useState(DEFAULT_CENTER);
  const [markerPos, setMarkerPos]       = useState(null);
  const [locating, setLocating]         = useState(false);
  const [geocoding, setGeocoding]       = useState(false);
  const [locationMethod, setLocationMethod] = useState(''); // 'gps' | 'map' | 'address'
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');

  // ── Auto-detect user location on load ────────────────────
  useEffect(() => {
    detectGPS(false);
  }, []);

  // ── GPS detection ─────────────────────────────────────────
  const detectGPS = (showError = true) => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        setMapCenter([lat, lng]);
        setMarkerPos([lat, lng]);
        setForm(p => ({ ...p, lat: lat.toFixed(6), lng: lng.toFixed(6) }));
        setLocationMethod('gps');
        setLocating(false);
        // Reverse geocode to get address
        await reverseGeocode(lat, lng);
      },
      () => {
        setLocating(false);
        if (showError) setError('Could not get your location. Please pick on map or enter address.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // ── Reverse geocode lat/lng → address (OpenStreetMap Nominatim) ──
  const reverseGeocode = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const data = await res.json();
      if (data.display_name) {
        setForm(p => ({ ...p, address: data.display_name }));
      }
    } catch {
      // silent fail — user can type address manually
    }
  };

  // ── Forward geocode address → lat/lng ────────────────────
  const geocodeAddress = async () => {
    if (!form.address.trim()) return;
    setGeocoding(true);
    setError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(form.address)}&format=json&limit=1&countrycodes=in`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const data = await res.json();
      if (data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        setForm(p => ({ ...p, lat: lat.toFixed(6), lng: lng.toFixed(6), address: data[0].display_name }));
        setMapCenter([lat, lng]);
        setMarkerPos([lat, lng]);
        setLocationMethod('address');
      } else {
        setError('Address not found. Try a more specific address or pick on map.');
      }
    } catch {
      setError('Geocoding failed. Please pick location on map.');
    } finally {
      setGeocoding(false);
    }
  };

  // ── Map click → set location ──────────────────────────────
  const handleMapClick = useCallback(async (lat, lng) => {
    setMarkerPos([lat, lng]);
    setForm(p => ({ ...p, lat: lat.toFixed(6), lng: lng.toFixed(6) }));
    setLocationMethod('map');
    await reverseGeocode(lat, lng);
  }, []);

  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setForm(p => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
  };

  const toggleVehicleType = v => {
    setForm(p => ({
      ...p,
      vehicleTypes: p.vehicleTypes.includes(v)
        ? p.vehicleTypes.filter(x => x !== v)
        : [...p.vehicleTypes, v],
    }));
  };

  const toggleDay = d => {
    setForm(p => ({
      ...p,
      daysOpen: p.daysOpen.includes(d)
        ? p.daysOpen.filter(x => x !== d)
        : [...p.daysOpen, d],
    }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');

    // Validate location picked
    if (!form.lat || !form.lng) {
      setError('Please pick your parking location on the map or enter an address.');
      return;
    }
    if (form.vehicleTypes.length === 0) {
      setError('Please select at least one vehicle type.');
      return;
    }
    if (!form.pricingHourly && !form.pricingDaily && !form.pricingMonthly) {
      setError('Please set at least one pricing option.');
      return;
    }

    setLoading(true);
    try {
      await createSlot({
        title:       form.title,
        description: form.description,
        address:     form.address,
        location: {
          type:        'Point',
          coordinates: [parseFloat(form.lng), parseFloat(form.lat)],
        },
        totalSlots:   parseInt(form.totalSlots),
        vehicleTypes: form.vehicleTypes,
        pricing: {
          hourly:   form.pricingHourly  ? parseFloat(form.pricingHourly)  : undefined,
          daily:    form.pricingDaily   ? parseFloat(form.pricingDaily)   : undefined,
          monthly:  form.pricingMonthly ? parseFloat(form.pricingMonthly) : undefined,
        },
        availabilitySchedule: {
          openTime:  form.openTime,
          closeTime: form.closeTime,
          daysOpen:  form.daysOpen,
        },
        autoApprove: form.autoApprove,
      });
      navigate('/owner/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create listing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-page">
      <h1>Add parking listing</h1>
      <form className="listing-form" onSubmit={handleSubmit}>

        {/* ── Section 1: Basic Details ── */}
        <section>
          <h2>Basic details</h2>
          <label>Listing title *</label>
          <input name="title"
            placeholder="e.g. Covered parking near Indiranagar Metro"
            value={form.title} onChange={handleChange} required maxLength={120} />

          <label>Description</label>
          <textarea name="description"
            placeholder="Entry instructions, landmarks, security details..."
            value={form.description} onChange={handleChange} rows={3} />
        </section>

        {/* ── Section 2: Location Picker ── */}
        <section>
          <h2>Parking location *</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
            Pick your parking location using one of three methods below.
          </p>

          {/* Method 1 — GPS */}
          <button type="button" className="btn-locate-sidebar"
            onClick={() => detectGPS(true)} disabled={locating}
            style={{ marginBottom: '0.75rem' }}>
            {locating ? '⏳ Detecting location…' : '📍 Use my current location (GPS)'}
          </button>

          {/* Method 2 — Address search */}
          <label>Or search by address</label>
          <div className="address-search-row">
            <input
              name="address"
              placeholder="e.g. 12th Main Rd, Indiranagar, Bengaluru"
              value={form.address}
              onChange={handleChange}
            />
            <button type="button" className="btn-secondary"
              onClick={geocodeAddress} disabled={geocoding || !form.address.trim()}>
              {geocoding ? 'Searching…' : 'Find on map'}
            </button>
          </div>

          {/* Method 3 — Click on map */}
          <div className="map-picker-label">
            <span>Or click directly on the map to drop a pin</span>
            {markerPos && (
              <span className="location-found" style={{ fontSize: '0.78rem' }}>
                <span className="location-dot" />
                Pin set at {parseFloat(form.lat).toFixed(4)}, {parseFloat(form.lng).toFixed(4)}
                {locationMethod === 'gps' && ' (GPS)'}
                {locationMethod === 'map' && ' (Map click)'}
                {locationMethod === 'address' && ' (Address search)'}
              </span>
            )}
          </div>

          {/* Map */}
          <div className="map-picker-container">
            <MapContainer
              center={mapCenter}
              zoom={14}
              style={{ height: '100%', width: '100%', borderRadius: '8px' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapClickHandler onLocationPick={handleMapClick} />
              {markerPos && <Marker position={markerPos} />}
            </MapContainer>
          </div>

          {/* Show resolved address */}
          {form.address && markerPos && (
            <div className="resolved-address">
              <strong>📍 Address:</strong> {form.address}
            </div>
          )}

          {/* Manual override — only shown if needed */}
          <details style={{ marginTop: '0.5rem' }}>
            <summary style={{ fontSize: '0.8rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
              Enter coordinates manually (advanced)
            </summary>
            <div className="coords-row" style={{ marginTop: '0.5rem' }}>
              <div>
                <label>Latitude</label>
                <input name="lat" type="number" step="any"
                  placeholder="12.9716" value={form.lat} onChange={handleChange} />
              </div>
              <div>
                <label>Longitude</label>
                <input name="lng" type="number" step="any"
                  placeholder="77.5946" value={form.lng} onChange={handleChange} />
              </div>
            </div>
          </details>
        </section>

        {/* ── Section 3: Slot Details ── */}
        <section>
          <h2>Slot details</h2>
          <label>Number of available slots *</label>
          <input name="totalSlots" type="number" min="1" max="500"
            value={form.totalSlots} onChange={handleChange} required />

          <label>Supported vehicle types *</label>
          <div className="checkbox-group">
            {['2-wheeler', '4-wheeler'].map(v => (
              <label key={v} className="checkbox-label">
                <input type="checkbox"
                  checked={form.vehicleTypes.includes(v)}
                  onChange={() => toggleVehicleType(v)} />
                {v === '2-wheeler' ? '🛵 2-wheeler' : '🚗 4-wheeler'}
              </label>
            ))}
          </div>
        </section>

        {/* ── Section 4: Pricing ── */}
        <section>
          <h2>Pricing (₹) *</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Set at least one pricing option.
          </p>
          <div className="pricing-row">
            <div>
              <label>Hourly rate</label>
              <input name="pricingHourly" type="number" min="0"
                placeholder="e.g. 30" value={form.pricingHourly} onChange={handleChange} />
            </div>
            <div>
              <label>Daily rate</label>
              <input name="pricingDaily" type="number" min="0"
                placeholder="e.g. 200" value={form.pricingDaily} onChange={handleChange} />
            </div>
            <div>
              <label>Monthly rate</label>
              <input name="pricingMonthly" type="number" min="0"
                placeholder="e.g. 3000" value={form.pricingMonthly} onChange={handleChange} />
            </div>
          </div>
        </section>

        {/* ── Section 5: Availability ── */}
        <section>
          <h2>Availability schedule</h2>
          <div className="time-row">
            <div>
              <label>Opens at</label>
              <input name="openTime" type="time" value={form.openTime} onChange={handleChange} />
            </div>
            <div>
              <label>Closes at</label>
              <input name="closeTime" type="time" value={form.closeTime} onChange={handleChange} />
            </div>
          </div>
          <label style={{ marginTop: '0.5rem' }}>Open days</label>
          <div className="days-toggle">
            {DAYS.map(d => (
              <button key={d} type="button"
                className={form.daysOpen.includes(d) ? 'day-btn active' : 'day-btn'}
                onClick={() => toggleDay(d)}>{d}
              </button>
            ))}
          </div>
        </section>

        {/* ── Section 6: Booking Settings ── */}
        <section>
          <h2>Booking settings</h2>
          <label className="checkbox-label">
            <input name="autoApprove" type="checkbox"
              checked={form.autoApprove} onChange={handleChange} />
            Auto-approve bookings (drivers get instant confirmation)
          </label>
        </section>

        {error && <p className="error-msg">{error}</p>}

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Publishing listing…' : 'Publish listing'}
        </button>
      </form>
    </div>
  );
}
