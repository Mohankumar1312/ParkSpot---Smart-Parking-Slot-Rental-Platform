import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <h1>Park smarter, <br />not longer.</h1>
          <p>Find and reserve private parking near metro stations, offices, and commercial hubs — before you leave home.</p>
          <form className="search-bar" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Enter location, landmark, or area…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <button type="submit" className="btn-primary">Find parking</button>
          </form>
        </div>
      </section>

      <section className="how-it-works">
        <h2>How it works</h2>
        <div className="steps">
          <div className="step">
            <div className="step-icon">📍</div>
            <h3>Search</h3>
            <p>Enter your destination and find nearby available parking slots on the map.</p>
          </div>
          <div className="step">
            <div className="step-icon">📅</div>
            <h3>Reserve</h3>
            <p>Pick your time slot, vehicle type, and book in seconds. Instant or owner-approved.</p>
          </div>
          <div className="step">
            <div className="step-icon">🚗</div>
            <h3>Park</h3>
            <p>Show up at your reserved time. Your spot is waiting for you.</p>
          </div>
        </div>
      </section>

      <section className="cta-owner">
        <div className="cta-content">
          <h2>Have unused parking space?</h2>
          <p>List it on ParkSpot and earn from your empty slots — near your home, office, or commercial property.</p>
          <a href="/register?role=owner" className="btn-secondary">List your space</a>
        </div>
      </section>
    </div>
  );
}
