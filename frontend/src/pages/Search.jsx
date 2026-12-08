import { useState, useEffect, useCallback } from 'react';
import {
  MapContainer, TileLayer, Marker, Popup, Circle, useMap
} from 'react-leaflet';
import L from 'leaflet';
import { useSlots } from '../hooks/useSlots';
import SlotCard from '../components/SlotCard';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [12.9716, 77.5946];

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});
const slotIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

function FlyToLocation({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 15, { duration: 1.2 });
  }, [position, map]);
  return null;
}

function LocateButton({ onLocate, locating }) {
  return (
    <div className="locate-btn" title="Use my current location"
      onClick={onLocate} role="button" aria-label="Find my location">
      {locating ? '⏳' : '📍'}
    </div>
  );
}

// Today's date-time string for min attribute
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function Search() {
  const [vehicleType, setVehicleType]     = useState('');
  const [dateFrom, setDateFrom]           = useState('');
  const [dateTo, setDateTo]               = useState('');
  const [userLocation, setUserLocation]   = useState(null);
  const [mapCenter, setMapCenter]         = useState(DEFAULT_CENTER);
  const [flyTo, setFlyTo]                 = useState(null);
  const [locating, setLocating]           = useState(false);
  const [locationError, setLocationError] = useState('');
  const [radius, setRadius]               = useState(5000);
  const [selectedSlot, setSelectedSlot]   = useState(null);
  const [dateError, setDateError]         = useState('');
  const { slots, loading, error, searchSlots } = useSlots();

  useEffect(() => { locateUser(false); }, []);

  const locateUser = useCallback((showError = true) => {
    if (!navigator.geolocation) {
      if (showError) setLocationError('Geolocation not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pos = [coords.latitude, coords.longitude];
        setUserLocation(pos);
        setMapCenter(pos);
        setFlyTo(pos);
        setLocating(false);
        searchSlots({ lat: coords.latitude, lng: coords.longitude, vehicleType, maxDistance: radius });
      },
      (err) => {
        setLocating(false);
        if (showError) {
          const msgs = {
            1: 'Location access denied. Please allow location in your browser settings.',
            2: 'Location unavailable. Please try again.',
            3: 'Location request timed out.',
          };
          setLocationError(msgs[err.code] || 'Could not get your location.');
        }
        searchSlots({ vehicleType, maxDistance: radius });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [vehicleType, radius]);

  const validateDates = () => {
    if (dateFrom && dateTo) {
      if (new Date(dateTo) <= new Date(dateFrom)) {
        setDateError('End date/time must be after start date/time.');
        return false;
      }
    }
    setDateError('');
    return true;
  };

  const handleSearch = () => {
    if (!validateDates()) return;
    if (userLocation) {
      searchSlots({ lat: userLocation[0], lng: userLocation[1], vehicleType, maxDistance: radius });
    } else {
      locateUser(true);
    }
  };

  const clearDates = () => { setDateFrom(''); setDateTo(''); setDateError(''); };

  // Duration label
  const getDuration = () => {
    if (!dateFrom || !dateTo) return null;
    const diff = (new Date(dateTo) - new Date(dateFrom)) / (1000 * 60 * 60);
    if (diff <= 0) return null;
    if (diff < 24) return `${Math.ceil(diff)} hour${Math.ceil(diff) > 1 ? 's' : ''}`;
    return `${Math.ceil(diff / 24)} day${Math.ceil(diff / 24) > 1 ? 's' : ''}`;
  };

  return (
    <div className="search-page">

      {/* ── Sidebar ── */}
      <aside className="search-sidebar">
        <div className="search-filters">
          <h2>Find parking</h2>

          {/* Location */}
          <div className="location-status">
            {userLocation ? (
              <div className="location-found">
                <span className="location-dot" /> Using your current location
                <button className="refresh-loc-btn"
                  onClick={() => locateUser(true)} disabled={locating}>
                  {locating ? 'Locating…' : 'Refresh'}
                </button>
              </div>
            ) : (
              <button className="btn-locate-sidebar"
                onClick={() => locateUser(true)} disabled={locating}>
                {locating ? '⏳ Locating…' : '📍 Use my location'}
              </button>
            )}
            {locationError && <p className="error-msg" style={{ marginTop: '0.5rem' }}>{locationError}</p>}
          </div>

          {/* ── Date & Time filter ── */}
          <div className="filter-section">
            <div className="filter-section-header">
              <label>📅 Date &amp; time</label>
              {(dateFrom || dateTo) && (
                <button className="clear-btn" onClick={clearDates}>Clear</button>
              )}
            </div>

            <div className="datetime-row">
              <div className="datetime-field">
                <span className="datetime-sublabel">From</span>
                <input
                  type="datetime-local"
                  value={dateFrom}
                  min={nowLocal()}
                  onChange={e => { setDateFrom(e.target.value); setDateError(''); }}
                />
              </div>
              <div className="datetime-field">
                <span className="datetime-sublabel">To</span>
                <input
                  type="datetime-local"
                  value={dateTo}
                  min={dateFrom || nowLocal()}
                  onChange={e => { setDateTo(e.target.value); setDateError(''); }}
                />
              </div>
            </div>

            {dateError && <p className="error-msg" style={{ fontSize: '0.78rem' }}>{dateError}</p>}

            {getDuration() && (
              <div className="duration-badge">
                ⏱ {getDuration()} parking session
              </div>
            )}
          </div>

          {/* Vehicle type */}
          <div className="filter-section">
            <label>🚗 Vehicle type</label>
            <select value={vehicleType} onChange={e => setVehicleType(e.target.value)}>
              <option value="">All types</option>
              <option value="2-wheeler">2-wheeler</option>
              <option value="4-wheeler">4-wheeler</option>
            </select>
          </div>

          {/* Radius */}
          <div className="filter-section">
            <label>📏 Search radius</label>
            <select value={radius} onChange={e => setRadius(Number(e.target.value))}>
              <option value={1000}>1 km</option>
              <option value={2000}>2 km</option>
              <option value={5000}>5 km</option>
              <option value={10000}>10 km</option>
            </select>
          </div>

          <button className="btn-primary" onClick={handleSearch} disabled={loading}
            style={{ width: '100%' }}>
            {loading ? 'Searching…' : 'Search parking'}
          </button>
        </div>

        {/* Results */}
        <div className="slot-results">
          {loading && (
            <div className="loading-state">
              <div className="spinner" />
              <p>Searching nearby slots…</p>
            </div>
          )}
          {error && <p className="error-msg" style={{ padding: '1rem' }}>{error}</p>}
          {!loading && !error && slots.length === 0 && (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <p style={{ fontSize: '2rem' }}>🅿️</p>
              <p>No slots found nearby.</p>
              <p style={{ fontSize: '0.8rem' }}>Try increasing the search radius or changing filters.</p>
            </div>
          )}
          {!loading && slots.length > 0 && (
            <p className="results-count">
              {slots.length} slot{slots.length > 1 ? 's' : ''} found
              {getDuration() ? ` for ${getDuration()}` : ''}
            </p>
          )}
          {slots.map(slot => (
            <div key={slot._id}
              onClick={() => setSelectedSlot(slot._id)}
              className={selectedSlot === slot._id ? 'slot-card-wrapper selected' : 'slot-card-wrapper'}>
              <SlotCard slot={slot} dateFrom={dateFrom} dateTo={dateTo} />
            </div>
          ))}
        </div>
      </aside>

      {/* ── Map ── */}
      <div className="map-container">
        <MapContainer center={mapCenter} zoom={14}
          style={{ height: '100%', width: '100%' }} zoomControl>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {flyTo && <FlyToLocation position={flyTo} />}

          {userLocation && (
            <>
              <Marker position={userLocation} icon={userIcon}>
                <Popup>
                  <strong>📍 You are here</strong><br />
                  Searching within {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`}
                </Popup>
              </Marker>
              <Circle center={userLocation} radius={radius}
                pathOptions={{ color: '#2563eb', fillColor: '#2563eb',
                  fillOpacity: 0.06, weight: 1.5, dashArray: '6 4' }} />
            </>
          )}

          {slots.map(slot => (
            <Marker
              key={slot._id}
              position={[slot.location.coordinates[1], slot.location.coordinates[0]]}
              icon={slotIcon}
              eventHandlers={{ click: () => setSelectedSlot(slot._id) }}
            >
              <Popup>
                <div style={{ minWidth: '170px' }}>
                  <strong>{slot.title}</strong><br />
                  <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{slot.address}</span><br />
                  <div style={{ marginTop: '0.4rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {slot.pricing?.hourly && (
                      <span className="tag">₹{slot.pricing.hourly}/hr</span>
                    )}
                    {slot.pricing?.daily && (
                      <span className="tag">₹{slot.pricing.daily}/day</span>
                    )}
                  </div>
                  {dateFrom && dateTo && getDuration() && (
                    <p style={{ fontSize: '0.78rem', marginTop: '0.4rem', color: '#374151' }}>
                      ⏱ {getDuration()} session
                    </p>
                  )}
                  <a href={`/slots/${slot._id}${dateFrom ? `?from=${encodeURIComponent(dateFrom)}&to=${encodeURIComponent(dateTo)}` : ''}`}
                    style={{ display: 'inline-block', marginTop: '0.5rem',
                      fontSize: '0.8rem', color: '#2563eb', fontWeight: 600 }}>
                    View &amp; Book →
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}

          <div className="map-controls">
            <LocateButton onLocate={() => locateUser(true)} locating={locating} />
          </div>
        </MapContainer>

        <div className="map-legend">
          <div className="legend-item"><span className="legend-dot blue" />Your location</div>
          <div className="legend-item"><span className="legend-dot red" />Parking slot</div>
        </div>
      </div>
    </div>
  );
}
