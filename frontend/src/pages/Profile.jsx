import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Profile() {
  const { user, login } = useAuth();
  const [editing, setEditing]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [success, setSuccess]   = useState('');
  const [error, setError]       = useState('');

  const [form, setForm] = useState({
    name:     user?.name || '',
    phone:    user?.phone || '',
    vehicles: user?.vehicles || [],
  });

  const handleChange = e =>
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const addVehicle = () => {
    if (form.vehicles.length >= 5) return;
    setForm(p => ({ ...p, vehicles: [...p.vehicles, { type: '4-wheeler', licensePlate: '' }] }));
  };

  const updateVehicle = (i, field, value) => {
    const updated = form.vehicles.map((v, idx) =>
      idx === i ? { ...v, [field]: value } : v
    );
    setForm(p => ({ ...p, vehicles: updated }));
  };

  const removeVehicle = i =>
    setForm(p => ({ ...p, vehicles: p.vehicles.filter((_, idx) => idx !== i) }));

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.put('/users/me', {
        name:     form.name.trim(),
        phone:    form.phone.trim(),
        vehicles: form.vehicles.filter(v => v.licensePlate.trim()),
      });
      setSuccess('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const roleBadge = { driver: 'Driver', owner: 'Parking Owner', admin: 'Admin' };
  const roleColor = { driver: '#0369a1', owner: '#854d0e', admin: '#9d174d' };
  const roleBg    = { driver: '#e0f2fe', owner: '#fef9c3', admin: '#fce7f3' };

  return (
    <div className="profile-page">
      <div className="profile-card">

        {/* Header */}
        <div className="profile-header">
          <div className="profile-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1>{user?.name}</h1>
            <p>{user?.email}</p>
            <span className="role-pill" style={{
              color: roleColor[user?.role],
              background: roleBg[user?.role],
              marginTop: '0.4rem',
              display: 'inline-block',
            }}>
              {roleBadge[user?.role]}
            </span>
          </div>
          {!editing && (
            <button className="btn-secondary" style={{ marginLeft: 'auto' }}
              onClick={() => { setEditing(true); setSuccess(''); }}>
              Edit profile
            </button>
          )}
        </div>

        {success && <p className="success-msg">✓ {success}</p>}
        {error   && <p className="error-msg">{error}</p>}

        {/* View mode */}
        {!editing && (
          <div className="profile-details">
            <div className="profile-row">
              <span className="profile-label">Full name</span>
              <span>{user?.name || '—'}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label">Email</span>
              <span>{user?.email}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label">Phone</span>
              <span>{user?.phone || '—'}</span>
            </div>
            <div className="profile-row">
              <span className="profile-label">Role</span>
              <span style={{ textTransform: 'capitalize' }}>{user?.role}</span>
            </div>

            {user?.vehicles?.length > 0 && (
              <div className="profile-vehicles">
                <p className="profile-label" style={{ marginBottom: '0.5rem' }}>Registered vehicles</p>
                {user.vehicles.map((v, i) => (
                  <div key={i} className="vehicle-chip">
                    <span>{v.type === '2-wheeler' ? '🛵' : '🚗'}</span>
                    <span>{v.type}</span>
                    <strong>{v.licensePlate}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Edit mode */}
        {editing && (
          <form className="profile-form" onSubmit={handleSave}>
            <label>Full name</label>
            <input name="name" value={form.name}
              onChange={handleChange} required maxLength={80} />

            <label>Phone</label>
            <input name="phone" type="tel" value={form.phone}
              onChange={handleChange} maxLength={20} />

            <div className="vehicles-section">
              <div className="vehicles-header">
                <label>Vehicles (max 5)</label>
                {form.vehicles.length < 5 && (
                  <button type="button" className="btn-ghost-sm" onClick={addVehicle}>
                    + Add vehicle
                  </button>
                )}
              </div>

              {form.vehicles.map((v, i) => (
                <div key={i} className="vehicle-row">
                  <select value={v.type}
                    onChange={e => updateVehicle(i, 'type', e.target.value)}>
                    <option value="4-wheeler">4-wheeler</option>
                    <option value="2-wheeler">2-wheeler</option>
                  </select>
                  <input
                    placeholder="Licence plate e.g. KA01AB1234"
                    value={v.licensePlate}
                    onChange={e => updateVehicle(i, 'licensePlate', e.target.value)}
                    maxLength={20}
                  />
                  <button type="button" className="btn-danger-sm"
                    onClick={() => removeVehicle(i)}>✕</button>
                </div>
              ))}
            </div>

            <div className="profile-form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button type="button" className="btn-ghost"
                onClick={() => { setEditing(false); setError(''); }}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
