import { useState, useEffect } from 'react';
import api from '../utils/api';

const TABS = ['Overview', 'Users', 'Slots', 'Bookings', 'Disputes', 'Reports'];

const STATUS_COLORS = {
  pending: '#f59e0b', confirmed: '#10b981', cancelled: '#ef4444', completed: '#6366f1',
};

export default function AdminDashboard() {
  const [tab, setTab] = useState('Overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [revenue, setRevenue] = useState([]);
  const [utilization, setUtilization] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTab(tab);
  }, [tab]);

  const loadTab = async (t) => {
    setLoading(true);
    try {
      if (t === 'Overview') {
        const { data } = await api.get('/admin/stats');
        setStats(data);
      } else if (t === 'Users') {
        const { data } = await api.get('/admin/users');
        setUsers(data);
      } else if (t === 'Slots') {
        const { data } = await api.get('/admin/slots');
        setSlots(data);
      } else if (t === 'Bookings') {
        const { data } = await api.get('/admin/bookings');
        setBookings(data);
      } else if (t === 'Disputes') {
        const { data } = await api.get('/disputes');
        setDisputes(data);
      } else if (t === 'Reports') {
        const [rev, util] = await Promise.all([
          api.get('/admin/reports/revenue'),
          api.get('/admin/reports/utilization'),
        ]);
        setRevenue(rev.data);
        setUtilization(util.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const verifySlot = async (id, isVerified) => {
    await api.patch(`/admin/slots/${id}/verify`, { isVerified });
    setSlots(prev => prev.map(s => s._id === id ? { ...s, isVerified } : s));
  };

  const deactivateSlot = async (id) => {
    if (!window.confirm('Deactivate this listing?')) return;
    await api.delete(`/admin/slots/${id}`);
    setSlots(prev => prev.map(s => s._id === id ? { ...s, isActive: false } : s));
  };

  const removeUser = async (id) => {
    if (!window.confirm('Delete this user permanently?')) return;
    await api.delete(`/admin/users/${id}`);
    setUsers(prev => prev.filter(u => u._id !== id));
  };

  const updateBookingStatus = async (id, status) => {
    await api.patch(`/admin/bookings/${id}/status`, { status });
    setBookings(prev => prev.map(b => b._id === id ? { ...b, status } : b));
  };

  const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <span className="admin-badge">Admin</span>
      </div>

      <div className="admin-tabs">
        {TABS.map(t => (
          <button key={t} className={`admin-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {loading && <div className="page-loading">Loading…</div>}

      {/* ── Overview ── */}
      {!loading && tab === 'Overview' && stats && (
        <div className="admin-content">
          <div className="stat-grid">
            <div className="stat-card"><div className="stat-val">{stats.totalUsers}</div><div className="stat-label">Registered drivers</div></div>
            <div className="stat-card"><div className="stat-val">{stats.totalOwners}</div><div className="stat-label">Parking owners</div></div>
            <div className="stat-card"><div className="stat-val">{stats.totalSlots}</div><div className="stat-label">Active listings</div></div>
            <div className="stat-card accent"><div className="stat-val">₹{stats.totalRevenue.toLocaleString()}</div><div className="stat-label">Total revenue</div></div>
          </div>

          <h2 style={{ marginBottom: '1rem' }}>Bookings by status</h2>
          <div className="stat-grid">
            {Object.entries(stats.bookingsByStatus).map(([status, count]) => (
              <div key={status} className="stat-card mini">
                <div className="stat-val" style={{ color: STATUS_COLORS[status] }}>{count}</div>
                <div className="stat-label" style={{ textTransform: 'capitalize' }}>{status}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Users ── */}
      {!loading && tab === 'Users' && (
        <div className="admin-content">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Joined</th><th>Action</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className={`role-pill role-${u.role}`}>{u.role}</span></td>
                    <td>{u.phone || '—'}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      {u.role !== 'admin' && (
                        <button className="btn-danger-sm" onClick={() => removeUser(u._id)}>Remove</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Slots ── */}
      {!loading && tab === 'Slots' && (
        <div className="admin-content">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Title</th><th>Owner</th><th>Address</th><th>Slots</th><th>Verified</th><th>Active</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {slots.map(s => (
                  <tr key={s._id}>
                    <td>{s.title}</td>
                    <td>{s.owner?.name}<br /><span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{s.owner?.email}</span></td>
                    <td style={{ fontSize: '0.8rem' }}>{s.address}</td>
                    <td>{s.totalSlots}</td>
                    <td>
                      <span className={`status-pill ${s.isVerified ? 'active' : 'paused'}`}>
                        {s.isVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${s.isActive ? 'active' : 'paused'}`}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {!s.isVerified
                        ? <button className="btn-ghost-sm" onClick={() => verifySlot(s._id, true)}>Verify</button>
                        : <button className="btn-ghost-sm" onClick={() => verifySlot(s._id, false)}>Unverify</button>
                      }
                      {s.isActive && (
                        <button className="btn-danger-sm" onClick={() => deactivateSlot(s._id)}>Deactivate</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Bookings ── */}
      {!loading && tab === 'Bookings' && (
        <div className="admin-content">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>User</th><th>Slot</th><th>Vehicle</th><th>From</th><th>To</th><th>Amount</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b._id}>
                    <td>{b.user?.name}<br /><span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{b.user?.email}</span></td>
                    <td>{b.slot?.title}</td>
                    <td style={{ fontSize: '0.8rem' }}>{b.vehicle?.type}<br />{b.vehicle?.licensePlate}</td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(b.startTime).toLocaleString()}</td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(b.endTime).toLocaleString()}</td>
                    <td>₹{b.totalAmount}</td>
                    <td>
                      <span className="status-badge" style={{ background: STATUS_COLORS[b.status] }}>
                        {b.status}
                      </span>
                    </td>
                    <td>
                      <select
                        value={b.status}
                        onChange={e => updateBookingStatus(b._id, e.target.value)}
                        style={{ fontSize: '0.8rem', padding: '0.25rem', width: 'auto' }}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="completed">Completed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Disputes ── */}
      {!loading && tab === 'Disputes' && (
        <div className="admin-content">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Raised by</th><th>Against</th><th>Booking</th><th>Reason</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {disputes.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: '#9ca3af' }}>No disputes raised yet</td></tr>
                )}
                {disputes.map(d => (
                  <tr key={d._id}>
                    <td><strong>{d.raisedBy?.name}</strong><br /><span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{d.raisedBy?.role}</span></td>
                    <td>{d.against?.name}<br /><span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{d.against?.role}</span></td>
                    <td style={{ fontSize: '0.78rem' }}>{d.booking?.slot?.title || '—'}<br />{d.booking?.status && <span className={`status-pill ${['confirmed','completed'].includes(d.booking.status) ? 'active' : 'paused'}`}>{d.booking.status}</span>}</td>
                    <td style={{ fontSize: '0.82rem', maxWidth: '160px' }}><strong>{d.reason}</strong><br /><span style={{ color: '#6b7280' }}>{d.description?.slice(0, 80)}{d.description?.length > 80 ? '…' : ''}</span></td>
                    <td>
                      <span className="status-badge" style={{
                        background: d.status === 'open' ? '#f59e0b' : d.status === 'under_review' ? '#6366f1' : d.status === 'resolved' ? '#10b981' : '#6b7280'
                      }}>{d.status.replace('_', ' ')}</span>
                    </td>
                    <td>
                      <select
                        value={d.status}
                        onChange={async e => {
                          await api.patch(`/disputes/${d._id}`, { status: e.target.value });
                          setDisputes(prev => prev.map(x => x._id === d._id ? { ...x, status: e.target.value } : x));
                        }}
                        style={{ fontSize: '0.8rem', padding: '0.25rem', width: 'auto' }}
                      >
                        <option value="open">Open</option>
                        <option value="under_review">Under review</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Reports ── */}
      {!loading && tab === 'Reports' && (
        <div className="admin-content">
          <h2>Revenue — last 6 months</h2>
          <div className="report-chart">
            {revenue.length === 0 && <p className="empty-msg">No revenue data yet.</p>}
            {revenue.map((r, i) => {
              const maxRev = Math.max(...revenue.map(x => x.revenue), 1);
              return (
                <div key={i} className="chart-col">
                  <div className="chart-bar-wrap">
                    <div
                      className="chart-bar"
                      style={{ height: `${(r.revenue / maxRev) * 100}%` }}
                      title={`₹${r.revenue}`}
                    />
                  </div>
                  <div className="chart-label">
                    {MONTH_NAMES[r._id.month - 1]}<br />
                    <strong>₹{r.revenue.toLocaleString()}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          <h2 style={{ marginTop: '2.5rem' }}>Top slots by utilization</h2>
          <div className="admin-table-wrap" style={{ marginTop: '1rem' }}>
            <table className="admin-table">
              <thead>
                <tr><th>Slot</th><th>Address</th><th>Bookings</th><th>Revenue</th></tr>
              </thead>
              <tbody>
                {utilization.map((u, i) => (
                  <tr key={i}>
                    <td>{u.slot?.title}</td>
                    <td style={{ fontSize: '0.8rem' }}>{u.slot?.address}</td>
                    <td>{u.bookings}</td>
                    <td>₹{u.revenue?.toLocaleString()}</td>
                  </tr>
                ))}
                {utilization.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: '#9ca3af' }}>No data yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
