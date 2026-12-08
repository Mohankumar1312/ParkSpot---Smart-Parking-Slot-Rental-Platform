import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';

export default function BlockDates() {
  const { id } = useParams();
  const [slot, setSlot] = useState(null);
  const [blockedDates, setBlockedDates] = useState([]);
  const [newDate, setNewDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/slots/${id}`).then(({ data }) => {
      setSlot(data);
      setBlockedDates((data.blockedDates || []).map(d => d.slice(0, 10)));
      setLoading(false);
    });
  }, [id]);

  const addDate = () => {
    if (!newDate || blockedDates.includes(newDate)) return;
    setBlockedDates(prev => [...prev, newDate].sort());
    setNewDate('');
  };

  const removeDate = (d) => setBlockedDates(prev => prev.filter(x => x !== d));

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/slots/${id}`, { blockedDates });
      alert('Blocked dates saved.');
    } catch (err) {
      alert('Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="page-loading">Loading…</div>;

  return (
    <div className="form-page">
      <Link to="/owner/dashboard" className="btn-ghost-sm" style={{ marginBottom: '1rem', display: 'inline-block' }}>← Back to dashboard</Link>
      <h1>Block unavailable dates</h1>
      <p style={{ marginBottom: '1.5rem' }}>Listing: <strong>{slot?.title}</strong></p>

      <div className="block-dates-add">
        <input
          type="date"
          value={newDate}
          onChange={e => setNewDate(e.target.value)}
          min={new Date().toISOString().slice(0, 10)}
        />
        <button className="btn-primary" onClick={addDate}>Add date</button>
      </div>

      {blockedDates.length === 0 ? (
        <p className="empty-msg" style={{ marginTop: '1.5rem' }}>No dates blocked. The slot is available on all days.</p>
      ) : (
        <div className="blocked-list">
          <h3>Blocked dates ({blockedDates.length})</h3>
          {blockedDates.map(d => (
            <div key={d} className="blocked-date-row">
              <span>{new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
              <button className="btn-danger-sm" onClick={() => removeDate(d)}>Remove</button>
            </div>
          ))}
        </div>
      )}

      <button className="btn-primary" style={{ marginTop: '1.5rem' }} onClick={save} disabled={saving}>
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </div>
  );
}
