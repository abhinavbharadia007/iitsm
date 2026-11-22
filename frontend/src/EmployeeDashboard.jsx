import { useState, useEffect } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

function EmployeeDashboard({ username, onLogout }) {
  const [activePage, setActivePage] = useState('dashboard');
  const [incidents, setIncidents] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const token = localStorage.getItem('token');
  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };

  // Load this employee's incidents from the backend
  const loadIncidents = async () => {
    try {
      const res = await fetch(`${API}/incidents`, { headers: authHeaders });
      if (!res.ok) throw new Error('Failed to load incidents');
      const all = await res.json();
      setIncidents(all.filter((i) => i.reporterId === username));
      setError('');
    } catch (err) {
      setError('Could not load incidents. Is the backend running on :8080?');
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await fetch(`${API}/notifications`, { headers: authHeaders });
      if (res.ok) setNotifications(await res.json());
    } catch (_) {}
  };

  useEffect(() => {
    loadIncidents();
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoryLabels = { HW: 'Hardware', SW: 'Software', NET: 'Network', ACC: 'Access' };
  const getCategoryName = (c) => categoryLabels[c] || c;

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'HW',
    serviceId: '',
    impact: 'MEDIUM',
    urgency: 'MEDIUM',
    affectedUsers: 1,
  });
  const [suggesting, setSuggesting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const suggestCategory = async () => {
    if (!form.description.trim()) return;
    setSuggesting(true);
    try {
      const res = await fetch(`${API}/ai/classify`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ description: form.description }),
      });
      if (!res.ok) throw new Error('AI suggestion failed');
      const data = await res.json();
      setForm((prev) => ({ ...prev, category: data.category }));
    } catch (err) {
      setError('Could not get AI suggestion. Try selecting manually.');
    } finally {
      setSuggesting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`${API}/incidents`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          description: form.description,
          title: form.title,
          serviceId: form.serviceId,
          categoryId: form.category,
          impact: form.impact,
          urgency: form.urgency,
          affectedUsers: Number(form.affectedUsers),
        }),
      });
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg.error || 'Failed to create incident');
      }
      await loadIncidents();
      setForm({ title: '', description: '', category: 'HW', serviceId: '', impact: 'MEDIUM', urgency: 'MEDIUM', affectedUsers: 1 });
      setActivePage('incidents');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = (incident) => {
    setSelectedIncident(incident);
    setActivePage('details');
  };

  // Point 7: NEW is the first step in the lifecycle
  const statusSteps = ['NEW', 'CLASSIFIED', 'ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'VERIFIED', 'CLOSED'];

  const getStatusClass = (status) => `status-${(status || '').toLowerCase().replace('_', '-')}`;

  // Point 6: backend returns priority as P1–P4; map to existing badge colors
  const priorityClass = (p) => ({ P1: 'priority-critical', P2: 'priority-high', P3: 'priority-medium', P4: 'priority-low' }[p] || 'priority-medium');

  const formatDate = (iso) => (iso ? new Date(iso).toLocaleString() : '');

  const openCount = incidents.filter((i) => i.status !== 'RESOLVED' && i.status !== 'CLOSED').length;
  const resolvedCount = incidents.filter((i) => i.status === 'RESOLVED').length;

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <h2>I-ITSM</h2>
        <p className="sidebar-user">Employee: {username}</p>
        <button onClick={() => setActivePage('dashboard')}>Dashboard</button>
        <button onClick={() => setActivePage('report')}>+ Report Incident</button>
        <button onClick={() => { setActivePage('incidents'); loadIncidents(); }}>My Incidents</button>
        <button onClick={() => { setActivePage('notifications'); loadNotifications(); }}>Notifications{notifications.length > 0 ? ` (${notifications.length})` : ''}</button>
        <button className="logout-button" onClick={onLogout}>Logout</button>
      </aside>

      <main className="main-content">
        <header>
          <div>
            <h1>
              {activePage === 'dashboard' && 'Employee Dashboard'}
              {activePage === 'report' && 'Report an Incident'}
              {activePage === 'incidents' && 'My Incidents'}
              {activePage === 'details' && 'Incident Details'}
              {activePage === 'notifications' && 'Notifications'}
            </h1>
            <p>Welcome back, {username}!</p>
          </div>
        </header>

        {error && <p className="login-error" style={{ margin: '0 0 16px' }}>{error}</p>}

        {activePage === 'dashboard' && (
          <section>
            <div className="stats-container">
              <div className="stat-card"><h3>{incidents.length}</h3><p>Total Incidents</p></div>
              <div className="stat-card"><h3>{openCount}</h3><p>Open Incidents</p></div>
              <div className="stat-card"><h3>{resolvedCount}</h3><p>Resolved Incidents</p></div>
            </div>
            <div className="incident-section">
              <h2>How can we help you?</h2>
              <p>Facing an IT problem? Report it and our support team will help you resolve it.</p>
              <button onClick={() => setActivePage('report')}>Report New Incident →</button>
            </div>
          </section>
        )}

        {activePage === 'report' && (
          <section className="incident-section">
            <h2>Incident Details</h2>
            <form onSubmit={handleSubmit}>
              <label>Incident Title</label>
              <input name="title" value={form.title} onChange={handleChange} placeholder="Example: Laptop not starting" required />

              <label>Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} placeholder="Explain your IT problem..." required />

              <label>Category</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <select name="category" value={form.category} onChange={handleChange} style={{ flex: 1 }}>
                  <option value="HW">Hardware</option>
                  <option value="SW">Software</option>
                  <option value="NET">Network</option>
                  <option value="ACC">Access</option>
                </select>
                <button
                  type="button"
                  onClick={suggestCategory}
                  disabled={suggesting || !form.description.trim()}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {suggesting ? 'Suggesting...' : 'AI Suggest'}
                </button>
              </div>

              <label>Service ID</label>
              <select name="serviceId" value={form.serviceId} onChange={handleChange} required>
                <option value="">Select a Service</option>
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={`SVC-${index + 1}`}>SVC-{index + 1}</option>
                ))}
              </select>

              <label>Impact</label>
              <select name="impact" value={form.impact} onChange={handleChange}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              <label>Urgency</label>
              <select name="urgency" value={form.urgency} onChange={handleChange}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              <label>Number of affected users</label>
              <input type="number" name="affectedUsers" min="1" value={form.affectedUsers} onChange={handleChange} required />

              <button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Incident →'}
              </button>
            </form>
          </section>
        )}

        {activePage === 'incidents' && (
          <section className="incident-section">
            {incidents.length === 0 ? (
              <div className="empty-state">
                <h2>No incidents reported yet</h2>
                <p>Your reported incidents will appear here.</p>
                <button onClick={() => setActivePage('report')}>Report an Incident</button>
              </div>
            ) : (
              incidents.map((incident) => (
                <div className="incident-card" key={incident.id}>
                  <h3>{incident.title}</h3>
                  <p>
                    <strong>Priority: </strong>
                    <span className={`priority-badge ${priorityClass(incident.priority)}`}>
                      {incident.priority}
                    </span>
                  </p>
                  <p><strong>ID:</strong> {incident.id}</p>
                  <p><strong>Category:</strong> {getCategoryName(incident.categoryId)}</p>
                  <p><strong>Service ID:</strong> {incident.serviceId}</p>
                  <p><strong>Impact:</strong> {incident.impact}</p>
                  <p><strong>Urgency:</strong> {incident.urgency}</p>
                  <p><strong>Status:</strong> {incident.status}</p>
                  <p><strong>Reported:</strong> {formatDate(incident.createdAt)}</p>
                  <button onClick={() => openDetails(incident)}>View Details →</button>
                </div>
              ))
            )}
          </section>
        )}

        {activePage === 'details' && selectedIncident && (
          <section className="incident-section">
            <h2>{selectedIncident.title}</h2>
            <p><strong>Incident ID:</strong> {selectedIncident.id}</p>
            <p><strong>Description:</strong> {selectedIncident.description}</p>
            <p><strong>Category:</strong> {getCategoryName(selectedIncident.categoryId)}</p>
            <p><strong>Service ID:</strong> {selectedIncident.serviceId}</p>
            <p><strong>Priority:</strong> {selectedIncident.priority}</p>
            <p><strong>Impact:</strong> {selectedIncident.impact}</p>
            <p><strong>Urgency:</strong> {selectedIncident.urgency}</p>
            <p><strong>Affected Users:</strong> {selectedIncident.affectedUsers}</p>
            <p><strong>Status:</strong> {selectedIncident.status}</p>

            <p>
              <strong>Current Status: </strong>
              <span className={`status-badge ${getStatusClass(selectedIncident.status)}`}>
                {selectedIncident.status}
              </span>
            </p>

            <div className="progress-tracker">
              {statusSteps.map((step, index) => {
                const currentIndex = statusSteps.indexOf(selectedIncident.status);
                return (
                  <div
                    className={`progress-step ${index <= currentIndex ? 'completed' : ''} ${index === currentIndex ? 'current' : ''}`}
                    key={step}
                  >
                    <div className="progress-circle">{index < currentIndex ? '✓' : index + 1}</div>
                    <span>{step.replace('_', ' ')}</span>
                  </div>
                );
              })}
            </div>

            <p><strong>Date Reported:</strong> {formatDate(selectedIncident.createdAt)}</p>
            <button onClick={() => setActivePage('incidents')}>← Back to My Incidents</button>
          </section>
        )}

        {activePage === 'notifications' && (
          <section className="incident-section">
            {notifications.length === 0 ? (
              <div className="empty-state">
                <h2>No notifications yet</h2>
                <p>Notifications about your incidents will appear here.</p>
              </div>
            ) : (
              notifications.map((msg, i) => (
                <div className="incident-card" key={i}>
                  <p>{msg}</p>
                </div>
              ))
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default EmployeeDashboard;