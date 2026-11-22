import { useState, useEffect } from 'react';
import { PriorityDonut } from './Charts';
import SlaCountdown from './SlaCountdown';
import ThemeToggle from './ThemeToggle';
import { useToast } from './toastContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

// Full lifecycle for the progress tracker
const STATUS_STEPS = ['NEW', 'CLASSIFIED', 'ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'VERIFIED', 'CLOSED'];

// Technician-only transitions
const TECH_NEXT = {
  ASSIGNED: { action: 'acknowledge', to: 'ACKNOWLEDGED' },
  ACKNOWLEDGED: { action: 'start', to: 'IN_PROGRESS' },
  IN_PROGRESS: { action: 'resolve', to: 'RESOLVED' },
};

const STATUS_NOTE = {
  NEW: 'Awaiting admin assignment',
  CLASSIFIED: 'Awaiting admin assignment',
  RESOLVED: 'Awaiting admin verification',
  VERIFIED: 'Awaiting admin closure',
  CLOSED: 'Closed',
};

function TechnicianDashboard({ username, onLogout }) {
  const toast = useToast();
  const [activePage, setActivePage] = useState('dashboard');
  const [incidents, setIncidents] = useState([]);
  const [error, setError] = useState('');
  const [aiHelp, setAiHelp] = useState({});
  const [aiLoading, setAiLoading] = useState({});
  const [notifications, setNotifications] = useState([]);

  const token = localStorage.getItem('token');
  const authHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };

  // NOTE: showing all incidents as the technician's work queue. Proper per-technician
  // filtering needs the auth-user <-> domain-technician (ravi <-> T1) mapping (parked task).
  const loadIncidents = async () => {
    try {
      const res = await fetch(`${API}/incidents`, { headers: authHeaders });
      if (!res.ok) throw new Error('Failed to load incidents');
      setIncidents(await res.json());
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

  // Advance an incident by calling the backend transition endpoint
  const advance = async (id, action) => {
    setError('');
    try {
      const res = await fetch(`${API}/incidents/${id}/${action}`, { method: 'POST', headers: authHeaders });
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg.error || 'Transition failed');
      }
      const updated = await res.json().catch(() => ({}));
      await loadIncidents();
      toast.success(`${id} is now ${updated.status || action}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const suggestResolution = async (incident) => {
    setAiLoading((prev) => ({ ...prev, [incident.id]: true }));
    try {
      const res = await fetch(`${API}/ai/suggest-resolution`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ title: incident.title, description: incident.description }),
      });
      if (!res.ok) throw new Error('AI suggestion failed');
      const data = await res.json();
      setAiHelp((prev) => ({ ...prev, [incident.id]: data.suggestion }));
    } catch (err) {
      setAiHelp((prev) => ({ ...prev, [incident.id]: 'Could not get AI suggestion.' }));
      toast.error('Could not get AI suggestion.');
    } finally {
      setAiLoading((prev) => ({ ...prev, [incident.id]: false }));
    }
  };

  const categoryLabels = { HW: 'Hardware', SW: 'Software', NET: 'Network', ACC: 'Access' };
  const catName = (c) => categoryLabels[c] || c;
  const priorityClass = (p) => ({ P1: 'priority-critical', P2: 'priority-high', P3: 'priority-medium', P4: 'priority-low' }[p] || 'priority-medium');

  const total = incidents.length;
  const pending = incidents.filter((i) => !['RESOLVED', 'VERIFIED', 'CLOSED'].includes(i.status)).length;
  const completed = incidents.filter((i) => ['RESOLVED', 'VERIFIED', 'CLOSED'].includes(i.status)).length;

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <h2>I-ITSM</h2>
        <p className="sidebar-user">Technician: {username}</p>
        <button onClick={() => setActivePage('dashboard')}>Dashboard</button>
        <button onClick={() => { setActivePage('incidents'); loadIncidents(); }}>Incident Queue</button>
        <button onClick={() => { setActivePage('notifications'); loadNotifications(); }}>Notifications{notifications.length > 0 ? ` (${notifications.length})` : ''}</button>
        <ThemeToggle />
        <button className="logout-button" onClick={onLogout}>Logout</button>
      </aside>

      <main className="main-content">
        <header>
          <div>
            <h1>{activePage === 'dashboard' ? 'Technician Dashboard' : activePage === 'notifications' ? 'Notifications' : 'Incident Queue'}</h1>
            <p>Welcome back, {username}!</p>
          </div>
        </header>

        {error && <p className="login-error" style={{ margin: '0 0 16px' }}>{error}</p>}

        {activePage === 'dashboard' && (
          <section>
            <div className="stats-container">
              <div className="stat-card"><h3>{total}</h3><p>Total Incidents</p></div>
              <div className="stat-card"><h3>{pending}</h3><p>Pending</p></div>
              <div className="stat-card"><h3>{completed}</h3><p>Completed</p></div>
            </div>

            <div className="incident-section">
              <h2>Technician Portal</h2>
              <p>View reported incidents and advance them through the resolution lifecycle.</p>
              <button onClick={() => setActivePage('incidents')}>View Incident Queue →</button>
            </div>

            <div className="incident-section">
              <h2>Incidents by Priority</h2>
              <PriorityDonut incidents={incidents} size={150} />
            </div>
          </section>
        )}

        {activePage === 'incidents' && (
          <section className="incident-section">
            {incidents.length === 0 ? (
              <div className="empty-state">
                <h2>No incidents in the queue</h2>
                <p>Incidents reported by employees will appear here.</p>
              </div>
            ) : (
              incidents.map((incident) => {
                const next = TECH_NEXT[incident.status];
                const note = STATUS_NOTE[incident.status];
                const currentIndex = STATUS_STEPS.indexOf(incident.status);
                return (
                  <div className="incident-card" key={incident.id}>
                    <h3>{incident.title}</h3>
                    <p>
                      <strong>Priority: </strong>
                      <span className={`priority-badge ${priorityClass(incident.priority)}`}>{incident.priority}</span>
                    </p>
                    <SlaCountdown incident={incident} />
                    <p><strong>Incident ID:</strong> {incident.id}</p>
                    <p><strong>Description:</strong> {incident.description}</p>
                    <p><strong>Category:</strong> {catName(incident.categoryId)}</p>
                    <p><strong>Service ID:</strong> {incident.serviceId}</p>
                    <p><strong>Impact:</strong> {incident.impact}</p>
                    <p><strong>Urgency:</strong> {incident.urgency}</p>
                    <p><strong>Assigned to:</strong> {incident.assignedTechnicianId || '—'}</p>
                    <p><strong>Current Status:</strong> {incident.status}</p>

                    <div className="progress-tracker">
                      {STATUS_STEPS.map((status, index) => (
                        <div key={status} className={`progress-step ${index <= currentIndex ? 'completed' : ''} ${index === currentIndex ? 'current' : ''}`}>
                          <div className="progress-circle">{index < currentIndex ? '✓' : index + 1}</div>
                          <span>{status.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => suggestResolution(incident)}
                      disabled={aiLoading[incident.id]}
                      style={{ marginBottom: '8px', background: '#7c3aed' }}
                    >
                      {aiLoading[incident.id] ? 'Getting AI Help...' : 'AI Suggest Resolution'}
                    </button>

                    {aiHelp[incident.id] && (
                      <div style={{ background: 'var(--color-surface-2)', borderRadius: '8px', padding: '12px', marginBottom: '8px', whiteSpace: 'pre-wrap', fontSize: '14px', color: 'var(--color-text)' }}>
                        <strong>AI Suggestion:</strong>
                        <p style={{ margin: '6px 0 0' }}>{aiHelp[incident.id]}</p>
                      </div>
                    )}

                    {next ? (
                      <button onClick={() => advance(incident.id, next.action)}>
                        {next.action} → {next.to}
                      </button>
                    ) : (
                      <p style={{ color: 'var(--color-muted)', fontStyle: 'italic' }}>{note}</p>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {activePage === 'notifications' && (
          <section className="incident-section">
            {notifications.length === 0 ? (
              <div className="empty-state">
                <h2>No notifications yet</h2>
                <p>Notifications about incidents will appear here.</p>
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

export default TechnicianDashboard;
