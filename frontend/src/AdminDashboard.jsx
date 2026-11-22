import { useState, useEffect } from 'react';
import { PriorityDonut, StatusBar } from './Charts';
import SlaCountdown from './SlaCountdown';
import ThemeToggle from './ThemeToggle';
import { useToast } from './toastContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const COMPLETED_STATUSES = ['RESOLVED', 'VERIFIED', 'CLOSED'];

function getSlaInfo(incident) {
  if (!incident.resolutionDeadline) {
    return { label: 'Unavailable', className: 'unknown', remainingMs: null };
  }

  const deadline = new Date(incident.resolutionDeadline).getTime();
  const isCompleted = COMPLETED_STATUSES.includes(incident.status);

  if (isCompleted) {
    if (!incident.resolvedAt) {
      return { label: 'Resolved (time unavailable)', className: 'resolved', remainingMs: null };
    }
    const resolvedTime = new Date(incident.resolvedAt).getTime();
    const remainingMs = deadline - resolvedTime;
    return resolvedTime <= deadline
      ? { label: 'Resolved - SLA Met', className: 'met', remainingMs }
      : { label: 'Resolved - SLA Breached', className: 'breached', remainingMs };
  }

  const remainingMs = deadline - Date.now();
  if (remainingMs < 0) {
    return { label: 'Breached', className: 'breached', remainingMs };
  }

  const createdTime = new Date(incident.createdAt).getTime();
  const totalWindow = deadline - createdTime;
  if (totalWindow > 0 && remainingMs <= 0.25 * totalWindow) {
    return { label: 'Approaching Deadline', className: 'approaching', remainingMs };
  }

  return { label: 'On Track', className: 'on-track', remainingMs };
}

function formatSlaTime(milliseconds, isCompleted = false) {
  if (milliseconds === null || milliseconds === undefined) return 'N/A';

  const totalMinutes = Math.floor(Math.abs(milliseconds) / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (milliseconds < 0) {
    return `Overdue by ${hours}h ${minutes}m`;
  }

  return isCompleted
    ? `${hours}h ${minutes}m before deadline`
    : `${hours}h ${minutes}m remaining`;
}

function AdminDashboard({ username, onLogout }) {
  const toast = useToast();
  const [activePage, setActivePage] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [impactFilter, setImpactFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [technicianFilter, setTechnicianFilter] = useState('ALL');
  const [listIncidents, setListIncidents] = useState([]);
  const [sortOrder, setSortOrder] = useState('NEWEST');
  const [, setSlaClock] = useState(Date.now());
  const [reclassifyCategory, setReclassifyCategory] = useState({});
  const [aiHelp, setAiHelp] = useState({});
  const [aiLoading, setAiLoading] = useState({});
  const [recommendations, setRecommendations] = useState({});
  const [recsLoading, setRecsLoading] = useState({});
  const [assignmentStrategy, setAssignmentStrategy] = useState('LOAD');
  const [strategyLoading, setStrategyLoading] = useState(false);
  const [slaConfig, setSlaConfig] = useState([]);
  const [slaEdits, setSlaEdits] = useState({});
  const [slaSaving, setSlaSaving] = useState(false);
  const [thresholds, setThresholds] = useState({ p1Threshold: 32, p2Threshold: 16, p3Threshold: 6, userBumpLimit: 50 });
  const [thresholdEdits, setThresholdEdits] = useState(null);
  const [thresholdSaving, setThresholdSaving] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [audit, setAudit] = useState({ id: null, entries: [], loading: false, failed: false });
  const [slaLoadError, setSlaLoadError] = useState(false);
  const [thresholdLoadError, setThresholdLoadError] = useState(false);

  // Refresh SLA countdowns every minute
  useEffect(() => {
    const intervalId = setInterval(() => {
      setSlaClock(Date.now());
    }, 60000);

    return () => clearInterval(intervalId);
  }, []);

  const [incidents, setIncidents] = useState([]);
  const [error, setError] = useState('');

  const loadIncidents = async (attempt = 0) => {
    try {
      const res = await fetch(`${API}/incidents`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setIncidents(await res.json());
      setError('');
    } catch (err) {
      // A cold or slow backend often fails the very first request: retry before giving up.
      if (attempt < 2) {
        setTimeout(() => loadIncidents(attempt + 1), 2000);
        return;
      }
      setError(`Could not load incidents (${err.message}). Is the backend running on ${API}?`);
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await fetch(`${API}/notifications`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) setNotifications(await res.json());
    } catch (_) {}
  };

  const [catalog, setCatalog] = useState({ services: [], categories: [], technicians: [] });

  const loadCatalog = async () => {
    try {
      const [svcRes, catRes, techRes] = await Promise.all([
        fetch(`${API}/services`),
        fetch(`${API}/categories`),
        fetch(`${API}/technicians`),
      ]);
      if (!svcRes.ok || !catRes.ok || !techRes.ok) throw new Error('catalog');
      setCatalog({
        services: await svcRes.json(),
        categories: await catRes.json(),
        technicians: await techRes.json(),
      });
    } catch (_) {
      toast.error('Could not load services, categories and technicians.');
    }
  };

  const loadStrategy = async () => {
    try {
      const res = await fetch(`${API}/admin/assignment-strategy`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAssignmentStrategy(data.type);
      }
    } catch (_) {}
  };

  const loadSlaConfig = async () => {
    setSlaLoadError(false);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${API}/admin/sla`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) { setSlaLoadError(true); return; }
      const data = await res.json();
      setSlaConfig(data);
      const edits = {};
      data.forEach(e => { edits[e.priority] = { responseMinutes: e.responseMinutes, resolutionMinutes: e.resolutionMinutes }; });
      setSlaEdits(edits);
    } catch (_) { setSlaLoadError(true); }
  };

  const loadThresholds = async () => {
    setThresholdLoadError(false);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${API}/admin/priority-thresholds`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) { setThresholdLoadError(true); return; }
      const data = await res.json();
      setThresholds(data);
      setThresholdEdits(data);
    } catch (_) { setThresholdLoadError(true); }
  };

  const saveSla = async (priority) => {
    setSlaSaving(true);
    setError('');
    try {
      const edit = slaEdits[priority];
      const res = await fetch(`${API}/admin/sla`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ priority, responseMinutes: Number(edit.responseMinutes), resolutionMinutes: Number(edit.resolutionMinutes) }),
      });
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg.error || 'Failed to update SLA');
      }
      await loadSlaConfig();
      toast.success(`${priority} SLA updated (applies to new incidents)`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSlaSaving(false);
    }
  };

  const saveThresholds = async () => {
    setThresholdSaving(true);
    setError('');
    try {
      const res = await fetch(`${API}/admin/priority-thresholds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({
          p1Threshold: Number(thresholdEdits.p1Threshold),
          p2Threshold: Number(thresholdEdits.p2Threshold),
          p3Threshold: Number(thresholdEdits.p3Threshold),
          userBumpLimit: Number(thresholdEdits.userBumpLimit),
        }),
      });
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg.error || 'Failed to update thresholds');
      }
      await loadThresholds();
      toast.success('Priority thresholds updated (applies to new incidents)');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setThresholdSaving(false);
    }
  };

  useEffect(() => {
    loadIncidents();
    loadNotifications();
    loadCatalog();
    loadStrategy();
    loadSlaConfig();
    loadThresholds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeStrategy = async (type) => {
    setStrategyLoading(true);
    try {
      const res = await fetch(`${API}/admin/assignment-strategy?type=${type}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error('Failed to change strategy');
      const data = await res.json();
      setAssignmentStrategy(data.type);
      toast.success(`Assignment strategy set to ${data.type === 'SKILL' ? 'Skill-Based' : 'Load-Based'}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStrategyLoading(false);
    }
  };

  const openIncident = async (incident) => {
    setSelectedIncident(incident);
    setAudit({ id: incident.id, entries: [], loading: true, failed: false });
    try {
      const res = await fetch(`${API}/incidents/${incident.id}/audit`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error('Failed to load audit trail');
      const entries = await res.json();
      setAudit({ id: incident.id, entries: entries.reverse(), loading: false, failed: false });
    } catch (_) {
      setAudit({ id: incident.id, entries: [], loading: false, failed: true });
    }
  };

  const fetchRecommendations = async (incidentId) => {
    setRecsLoading((prev) => ({ ...prev, [incidentId]: true }));
    try {
      const res = await fetch(`${API}/incidents/${incidentId}/recommendations`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error('Failed to fetch recommendations');
      const data = await res.json();
      setRecommendations((prev) => ({ ...prev, [incidentId]: data }));
    } catch (err) {
      setRecommendations((prev) => ({ ...prev, [incidentId]: [] }));
      toast.error(err.message);
    } finally {
      setRecsLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  };

  const ADMIN_NEXT = {
    NEW: { action: 'classify', to: 'CLASSIFIED' },
    CLASSIFIED: { action: 'assign', to: 'ASSIGNED' },
    RESOLVED: { action: 'verify', to: 'VERIFIED' },
    VERIFIED: { action: 'close', to: 'CLOSED' },
  };

  const ADMIN_NOTE = {
    ASSIGNED: 'With technician',
    ACKNOWLEDGED: 'With technician',
    IN_PROGRESS: 'With technician',
    CLOSED: 'Closed',
  };

  const advance = async (id, action) => {
    setError('');
    try {
      const res = await fetch(`${API}/incidents/${id}/${action}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg.error || 'Transition failed');
      }
      const updated = await res.json().catch(() => ({}));
      await loadIncidents();
      loadNotifications();
      toast.success(`${id}: ${action} done${updated.status ? ` (now ${updated.status})` : ''}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const suggestResolution = async (incident) => {
    setAiLoading((prev) => ({ ...prev, [incident.id]: true }));
    try {
      const res = await fetch(`${API}/ai/suggest-resolution`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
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

  const reclassify = async (id) => {
    const catId = reclassifyCategory[id];
    if (!catId) return;
    setError('');
    try {
      const res = await fetch(`${API}/incidents/${id}/reclassify?categoryId=${catId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}));
        throw new Error(msg.error || 'Reclassify failed');
      }
      await loadIncidents();
      toast.success(`${id} reclassified to ${catId}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Re-fetch whenever the dashboard is opened so its stats never stay stale or empty.
  useEffect(() => {
    if (activePage === 'dashboard') loadIncidents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage]);

  // Status, priority, category, service and technician are filtered by the backend
  // (GET /incidents?...); search, impact and sort are applied on top of that result.
  useEffect(() => {
    if (activePage !== 'incidents') return undefined;
    let cancelled = false;
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (priorityFilter !== 'ALL') params.set('priority', priorityFilter);
    if (categoryFilter !== 'ALL') params.set('categoryId', categoryFilter);
    if (serviceFilter !== 'ALL') params.set('serviceId', serviceFilter);
    if (technicianFilter !== 'ALL') params.set('technicianId', technicianFilter);
    const query = params.toString();
    (async () => {
      try {
        const res = await fetch(`${API}/incidents${query ? `?${query}` : ''}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        });
        if (!res.ok) throw new Error('Failed to load incidents');
        const rows = await res.json();
        if (!cancelled) setListIncidents(rows);
      } catch (_) {
        if (!cancelled) toast.error('Could not apply filters. Is the backend running?');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, statusFilter, priorityFilter, categoryFilter, serviceFilter, technicianFilter, incidents]);

  const anyFilterActive = [statusFilter, priorityFilter, categoryFilter, serviceFilter, technicianFilter, impactFilter]
    .some(f => f !== 'ALL') || searchTerm !== '';

  const clearFilters = () => {
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setCategoryFilter('ALL');
    setServiceFilter('ALL');
    setTechnicianFilter('ALL');
    setImpactFilter('ALL');
    setSearchTerm('');
  };

  const filteredIncidents = listIncidents
    .filter(incident => {
      const matchesSearch =
        incident.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        incident.title.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesImpact =
        impactFilter === 'ALL' || incident.impact === impactFilter;

      return matchesSearch && matchesImpact;
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt);
      const dateB = new Date(b.createdAt);

      return sortOrder === 'NEWEST'
        ? dateB - dateA
        : dateA - dateB;
    });

  // Incident statistics
  const totalIncidents = incidents.length;

  const openIncidents = incidents.filter(
    incident => incident.status !== 'CLOSED'
  ).length;

  const resolvedIncidents = incidents.filter(
    incident =>
      ['RESOLVED', 'VERIFIED', 'CLOSED'].includes(incident.status)
  ).length;
  // Average Incident Resolution Time
const resolvedWithTime = incidents.filter(
  incident => incident.resolvedAt && incident.createdAt
);

const averageResolutionTime =
  resolvedWithTime.length === 0
    ? 0
    : resolvedWithTime.reduce((total, incident) => {
        const startTime = new Date(incident.createdAt).getTime();
        const endTime = new Date(incident.resolvedAt).getTime();

        return total + (endTime - startTime);
      }, 0) / resolvedWithTime.length;

const averageResolutionHours = Math.floor(
  averageResolutionTime / (1000 * 60 * 60)
);

const averageResolutionMinutes = Math.floor(
  (averageResolutionTime % (1000 * 60 * 60)) / (1000 * 60)
);

  // Incident Resolution Rate
  const resolutionRate =
    totalIncidents === 0
      ? 0
      : Math.round((resolvedIncidents / totalIncidents) * 100);

  const p1Incidents = incidents.filter(i => i.priority === 'P1').length;

  // SLA monitoring statistics
  const slaDetails = incidents.map(incident => ({
    ...incident,
    slaInfo: getSlaInfo(incident)
  }));

  const breachedIncidents = slaDetails.filter(
    incident => incident.slaInfo.className === 'breached'
  ).length;

  const approachingIncidents = slaDetails.filter(
    incident => incident.slaInfo.className === 'approaching'
  ).length;

  const onTrackIncidents = slaDetails.filter(
    incident => incident.slaInfo.className === 'on-track'
  ).length;

  const slaMetIncidents = slaDetails.filter(
    incident => incident.slaInfo.className === 'met'
  ).length;

  // SLA analytics
  const completedSlaIncidents = slaDetails.filter(incident =>
    ['met', 'breached'].includes(incident.slaInfo.className)
  ).length;

  const slaComplianceRate =
    completedSlaIncidents === 0
      ? 0
      : Math.round((slaMetIncidents / completedSlaIncidents) * 100);

  const p1SlaBreaches = slaDetails.filter(
    incident => incident.priority === 'P1' && incident.slaInfo.className === 'breached'
  ).length;

  const p2SlaBreaches = slaDetails.filter(
    incident => incident.priority === 'P2' && incident.slaInfo.className === 'breached'
  ).length;

  const p3SlaBreaches = slaDetails.filter(
    incident => incident.priority === 'P3' && incident.slaInfo.className === 'breached'
  ).length;

  const p4SlaBreaches = slaDetails.filter(
    incident => incident.priority === 'P4' && incident.slaInfo.className === 'breached'
  ).length;

  // Status colors
  const statusColors = {
    CLASSIFIED: '#64748b',
    ASSIGNED: '#2563eb',
    ACKNOWLEDGED: '#7c3aed',
    IN_PROGRESS: '#d97706',
    RESOLVED: '#16a34a',
    VERIFIED: '#0891b2',
    CLOSED: '#475569'
  };

  // Demo users
  const users = [
    {
      id: 1,
      username: 'asha',
      role: 'EMPLOYEE'
    },
    {
      id: 2,
      username: 'ravi',
      role: 'TECHNICIAN'
    },
    {
      id: 3,
      username: 'meera',
      role: 'ADMINISTRATOR'
    }
  ];

  // Technician Performance Analytics: driven by the technician catalog (T1-T5), not the demo users.
  const [selectedTechId, setSelectedTechId] = useState('');
  const activeTech = catalog.technicians.find(t => t.id === selectedTechId) || catalog.technicians[0];

  const technicianPerformance = (() => {
    if (!activeTech) return null;
    const technicianIncidents = incidents.filter(
      incident => incident.assignedTechnicianId === activeTech.id
    );
    const completed = technicianIncidents.filter(
      incident => ['RESOLVED', 'VERIFIED', 'CLOSED'].includes(incident.status)
    ).length;
    return {
      id: activeTech.id,
      name: activeTech.name,
      total: technicianIncidents.length,
      completed,
      pending: technicianIncidents.length - completed
    };
  })();

  // User statistics
  const totalEmployees = users.filter(
    user => user.role === 'EMPLOYEE'
  ).length;

  const totalTechnicians = catalog.technicians.length;

  return (
    <div className="dashboard-container">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>I-ITSM</h2>
        <p>Admin Panel</p>

        <button onClick={() => setActivePage('dashboard')}>
          Dashboard
        </button>

        <button onClick={() => setActivePage('incidents')}>
          All Incidents
        </button>

        <button onClick={() => setActivePage('users')}>
          Users Management
        </button>

        <button onClick={() => setActivePage('sla')}>
          SLA Monitoring
        </button>

        <button onClick={() => { setActivePage('notifications'); loadNotifications(); }}>
          Notifications{notifications.length > 0 ? ` (${notifications.length})` : ''}
        </button>

        <button onClick={() => { setActivePage('settings'); loadSlaConfig(); loadThresholds(); }}>
          Settings
        </button>

        <ThemeToggle />

        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </aside>

      <main className="main-content">

        {/* Header */}
        <header>
          <h1>
            {activePage === 'dashboard'
              ? 'Admin Dashboard'
              : activePage === 'incidents'
              ? 'All Incidents'
              : activePage === 'sla'
              ? 'SLA Monitoring'
              : activePage === 'settings'
              ? 'Admin Settings'
              : activePage === 'notifications'
              ? 'Notifications'
              : 'Users Management'}
          </h1>

          <p>Welcome, {username}</p>
        </header>

        {error && <p className="login-error" style={{ margin: '0 0 16px' }}>{error}</p>}

        {/* ADMIN DASHBOARD */}
        {activePage === 'dashboard' && (
          <>

            {/* Main Statistics */}
            <div className="stats-container">

              <div className="stat-card">
                <h3>Total Incidents</h3>
                <h2>{totalIncidents}</h2>
              </div>

              <div className="stat-card">
                <h3>Open Incidents</h3>
                <h2>{openIncidents}</h2>
              </div>

              <div className="stat-card">
                <h3>Resolved Incidents</h3>
                <h2>{resolvedIncidents}</h2>
              </div>

              <div className="stat-card">
  <h3>Resolution Rate</h3>
  <h2 style={{ display: 'block', visibility: 'visible', color: '#2563eb' }}>
    {resolutionRate}%
  </h2>
</div>
<div className="stat-card">
  <h3>Average Resolution Time</h3>
  <h2 style={{ display: 'block', visibility: 'visible', color: '#2563eb' }}>
    {averageResolutionHours}h {averageResolutionMinutes}m
  </h2>
</div>

              <div className="stat-card">
                <h3>P1 Incidents</h3>
                <h2>{p1Incidents}</h2>
              </div>

            </div>

            {/* Priority + Status Charts (click a slice, bar or legend row to filter) */}
            <div className="chart-card-row">
              <section className="incident-section">
                <h2>Incidents by Priority</h2>
                <PriorityDonut
                  incidents={incidents}
                  size={200}
                  onSelect={(p) => { setPriorityFilter(p); setStatusFilter('ALL'); setImpactFilter('ALL'); setSearchTerm(''); setActivePage('incidents'); }}
                />
              </section>

              <section className="incident-section">
                <h2>Incidents by Status</h2>
                <StatusBar
                  incidents={incidents}
                  onSelect={(s) => { setStatusFilter(s); setPriorityFilter('ALL'); setImpactFilter('ALL'); setSearchTerm(''); setActivePage('incidents'); }}
                />
              </section>
            </div>

            {/* Technician Performance Analytics */}
            <section className="incident-section">
              <h2>Technician Performance Analytics</h2>

              <label>
                Technician:{' '}
                <select
                  value={technicianPerformance ? technicianPerformance.id : ''}
                  onChange={(e) => setSelectedTechId(e.target.value)}
                >
                  {catalog.technicians.map(t => (
                    <option key={t.id} value={t.id}>{t.id} - {t.name}</option>
                  ))}
                </select>
              </label>

              {technicianPerformance && (
                <div className="incident-card" key={technicianPerformance.id}>

                  <h3>Technician: {technicianPerformance.name}</h3>

                  <div className="stats-container">

                    <div className="stat-card">
                      <h3>Total Assigned</h3>
                      <h2>{technicianPerformance.total}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Completed</h3>
                      <h2>{technicianPerformance.completed}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Pending</h3>
                      <h2>{technicianPerformance.pending}</h2>
                    </div>

                  </div>

                </div>
              )}
            </section>

            {/* SLA Monitoring Overview */}
            <section className="incident-section">
              <h2>SLA Monitoring Overview</h2>

              <div className="stats-container">
                <div className="stat-card">
                  <h3>On Track</h3>
                  <h2>{onTrackIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>Approaching Deadline</h3>
                  <h2>{approachingIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>SLA Breached</h3>
                  <h2>{breachedIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>Resolved Within SLA</h3>
                  <h2>{slaMetIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>SLA Compliance</h3>
                  <h2 style={{ display: 'block', visibility: 'visible', color: '#2563eb' }}>
                    {slaComplianceRate}%
                  </h2>
                </div>
              </div>

              <h3 style={{ marginTop: '20px', marginBottom: '15px' }}>SLA Breaches by Priority</h3>
              <div className="stats-container">
                <div className="stat-card">
                  <h3>P1 Breaches</h3>
                  <h2>{p1SlaBreaches}</h2>
                </div>
                <div className="stat-card">
                  <h3>P2 Breaches</h3>
                  <h2>{p2SlaBreaches}</h2>
                </div>
                <div className="stat-card">
                  <h3>P3 Breaches</h3>
                  <h2>{p3SlaBreaches}</h2>
                </div>
                <div className="stat-card">
                  <h3>P4 Breaches</h3>
                  <h2>{p4SlaBreaches}</h2>
                </div>
              </div>

              <button onClick={() => setActivePage('sla')}>
                View SLA Details
              </button>
            </section>

            {/* Assignment Strategy */}
            <section className="incident-section" style={{ marginBottom: '25px' }}>
              <h2>Assignment Strategy</h2>
              <p style={{ marginBottom: '12px', color: 'var(--color-muted)' }}>
                Controls how technicians are assigned to incidents. <strong>{assignmentStrategy}</strong> is active.
              </p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => changeStrategy('LOAD')}
                  disabled={strategyLoading || assignmentStrategy === 'LOAD'}
                  style={{
                    background: assignmentStrategy === 'LOAD' ? '#2563eb' : 'var(--color-surface-2)',
                    color: assignmentStrategy === 'LOAD' ? '#fff' : 'var(--color-text)',
                    border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600,
                  }}
                >
                  Load-Based
                </button>
                <button
                  onClick={() => changeStrategy('SKILL')}
                  disabled={strategyLoading || assignmentStrategy === 'SKILL'}
                  style={{
                    background: assignmentStrategy === 'SKILL' ? '#2563eb' : 'var(--color-surface-2)',
                    color: assignmentStrategy === 'SKILL' ? '#fff' : 'var(--color-text)',
                    border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600,
                  }}
                >
                  Skill-Based
                </button>
              </div>
            </section>

            {/* Recent Incidents */}
            <section className="incident-section">
              <h2>Recent Incidents</h2>

              {incidents.length === 0 ? (
                <p>No incidents have been reported yet.</p>
              ) : (
                incidents.slice(0, 5).map(incident => (
                  <div className="incident-card" key={incident.id}>

                    <h3>{incident.title}</h3>

                    <p>
                      <strong>ID:</strong> {incident.id}
                    </p>

                    <p>
                      <strong>Service:</strong> {incident.serviceId}
                    </p>

                    <p>
                      <strong>Status: </strong>
                      <span className={`status-badge status-${incident.status.toLowerCase().replace('_', '-')}`}>
                        {incident.status.replace('_', ' ')}
                      </span>
                    </p>

                  </div>
                ))
              )}
            </section>

          </>
        )}

        {/* SLA MONITORING */}
        {activePage === 'sla' && (
          <section className="incident-section">
            <h2>SLA Resolution Targets</h2>
            <div className="stats-container">
              <div className="stat-card"><h3>P1</h3><h2>30 min</h2></div>
              <div className="stat-card"><h3>P2</h3><h2>2 hrs</h2></div>
              <div className="stat-card"><h3>P3</h3><h2>8 hrs</h2></div>
              <div className="stat-card"><h3>P4</h3><h2>24 hrs</h2></div>
            </div>

            <h2>Incident SLA Status</h2>

            {slaDetails.length === 0 ? (
              <p>No incidents available for SLA monitoring.</p>
            ) : (
              slaDetails.map(incident => (
                <div className="incident-card" key={incident.id}>
                  <h3>{incident.title}</h3>

                  <p>
                    <strong>Incident ID:</strong> {incident.id}
                  </p>

                  <p>
                    <strong>Priority:</strong> {incident.priority}
                  </p>

                  <p>
                    <strong>Resolution Deadline:</strong>{' '}
                    {incident.resolutionDeadline
                      ? new Date(incident.resolutionDeadline).toLocaleString()
                      : 'Not set'}
                  </p>

                  <p>
                    <strong>Current Status:</strong> {incident.status.replace('_', ' ')}
                  </p>

                  <p>
                    <strong>SLA Result:</strong>{' '}
                    <span className={`sla-badge sla-${incident.slaInfo.className}`}>
                      {incident.slaInfo.label}
                    </span>
                  </p>

                  <p>
                    <strong>Time:</strong>{' '}
                    {formatSlaTime(
                      incident.slaInfo.remainingMs,
                      COMPLETED_STATUSES.includes(incident.status)
                    )}
                  </p>

                  <p>
                    <strong>Assigned Technician:</strong>{' '}
                    {incident.assignedTechnicianId || 'Not assigned'}
                  </p>
                </div>
              ))
            )}
          </section>
        )}

        {/* ALL INCIDENTS */}
        {activePage === 'incidents' && (
          <section className="incident-section">

            <h2>All Reported Incidents</h2>

            {/* Search and Filters */}
            <div style={{
              display: 'flex',
              gap: '15px',
              marginBottom: '20px',
              flexWrap: 'wrap'
            }}>

              <input
                type="text"
                placeholder="Search by Incident ID or Title"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ padding: '10px', flex: 1 }}
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">NEW</option>
                <option value="CLASSIFIED">CLASSIFIED</option>
                <option value="ASSIGNED">ASSIGNED</option>
                <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="CLOSED">CLOSED</option>
              </select>

              <select
                value={impactFilter}
                onChange={(e) => setImpactFilter(e.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="ALL">All Impact</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="ALL">All Priorities</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
                <option value="P4">P4</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="ALL">All Categories</option>
                {catalog.categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="ALL">All Services</option>
                {catalog.services.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>

              <select
                value={technicianFilter}
                onChange={(e) => setTechnicianFilter(e.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="ALL">All Technicians</option>
                {catalog.technicians.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                style={{ padding: '10px', width: '180px' }}
              >
                <option value="NEWEST">Newest First</option>
                <option value="OLDEST">Oldest First</option>
              </select>

              <button
                type="button"
                onClick={clearFilters}
                disabled={!anyFilterActive}
                style={{ padding: '10px 16px' }}
              >
                Clear filters
              </button>

            </div>

            <p style={{ color: 'var(--color-muted)', marginBottom: '12px' }}>
              Showing {filteredIncidents.length} of {incidents.length} incidents
            </p>

            {/* Incident List */}
            {filteredIncidents.length === 0 ? (
              <p>No incidents available.</p>
            ) : (
              filteredIncidents.map(incident => (
                <div className="incident-card" key={incident.id}>

                  <h3>{incident.title}</h3>

                  <SlaCountdown incident={incident} />

                  <p>
                    <strong>Incident ID:</strong> {incident.id}
                  </p>

                  <p>
                    <strong>Description:</strong> {incident.description}
                  </p>

                  <p>
                    <strong>Category:</strong> {incident.categoryId}
                  </p>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', margin: '6px 0' }}>
                    <select
                      value={reclassifyCategory[incident.id] || ''}
                      onChange={(e) => setReclassifyCategory(prev => ({ ...prev, [incident.id]: e.target.value }))}
                      style={{ padding: '6px' }}
                    >
                      <option value="">Change category…</option>
                      {catalog.categories.filter(c => c.id !== incident.categoryId).map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    {reclassifyCategory[incident.id] && (
                      <button onClick={() => reclassify(incident.id)} style={{ background: '#0891b2', padding: '6px 12px' }}>
                        reclassify
                      </button>
                    )}
                  </div>

                  <p>
                    <strong>Service ID:</strong> {incident.serviceId}
                  </p>

                  <p>
                    <strong>Priority: </strong>
                    <span className={`priority-badge priority-${(incident.priority || '').toLowerCase()}`}>
                      {incident.priority}
                    </span>
                  </p>

                  <p>
                    <strong>Impact:</strong> {incident.impact}
                  </p>

                  <p>
                    <strong>Urgency:</strong> {incident.urgency}
                  </p>

                  <p>
                    <strong>Affected Users:</strong> {incident.affectedUsers}
                  </p>

                  <p>
                    <strong>Status:</strong>{' '}
                    <span style={{
                      color: statusColors[incident.status] || '#222',
                      fontWeight: 'bold'
                    }}>
                      {incident.status}
                    </span>
                  </p>

                  <p>
                    <strong>Created:</strong> {new Date(incident.createdAt).toLocaleString()}
                  </p>

                  <p>
                    <strong>Assigned Technician:</strong>{' '}
                    {incident.assignedTechnicianId || 'Not assigned'}
                  </p>

                  {ADMIN_NEXT[incident.status] ? (
                    <button onClick={() => advance(incident.id, ADMIN_NEXT[incident.status].action)}>
                      {ADMIN_NEXT[incident.status].action} → {ADMIN_NEXT[incident.status].to}
                    </button>
                  ) : (
                    <>
                      <p style={{ color: 'var(--color-muted)', fontStyle: 'italic' }}>{ADMIN_NOTE[incident.status]}</p>
                      {['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS'].includes(incident.status) && (
                        <button onClick={() => advance(incident.id, 'reassign')} style={{ background: '#7c3aed' }}>
                          reassign technician
                        </button>
                      )}
                    </>
                  )}

                  {(incident.status === 'RESOLVED' || incident.status === 'VERIFIED') && (
                    <button onClick={() => advance(incident.id, 'reopen')} style={{ background: '#d97706' }}>
                      reopen → IN_PROGRESS
                    </button>
                  )}

                  <button
                    onClick={() => openIncident(incident)}
                  >
                    View Details
                  </button>

                </div>
              ))
            )}

          </section>
        )}

        {selectedIncident && (
          <div
            onClick={() => setSelectedIncident(null)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ background: 'var(--color-surface)', color: 'var(--color-text)', borderRadius: '12px', padding: '24px', maxWidth: '520px', width: '100%', maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 10px 40px rgba(0,0,0,0.3)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h2 style={{ margin: 0 }}>{selectedIncident.title}</h2>
                <button onClick={() => setSelectedIncident(null)} style={{ fontSize: '22px', border: 'none', background: 'none', cursor: 'pointer', lineHeight: 1, color: 'var(--color-text)' }}>×</button>
              </div>
              <SlaCountdown incident={selectedIncident} />
              <p><strong>Incident ID:</strong> {selectedIncident.id}</p>
              <p><strong>Description:</strong> {selectedIncident.description}</p>
              <p><strong>Category:</strong> {selectedIncident.categoryId}</p>
              <p><strong>Service ID:</strong> {selectedIncident.serviceId}</p>
              <p><strong>Priority:</strong> {selectedIncident.priority}</p>
              <p><strong>Impact:</strong> {selectedIncident.impact}</p>
              <p><strong>Urgency:</strong> {selectedIncident.urgency}</p>
              <p><strong>Affected Users:</strong> {selectedIncident.affectedUsers}</p>
              <p><strong>Status:</strong> {selectedIncident.status}</p>
              <p><strong>Assigned:</strong> {selectedIncident.assignedTechnicianId || 'Not assigned'}</p>
              <p><strong>Created:</strong> {new Date(selectedIncident.createdAt).toLocaleString()}</p>

              <button
                type="button"
                onClick={() => suggestResolution(selectedIncident)}
                disabled={aiLoading[selectedIncident.id]}
                style={{ marginTop: '12px', background: '#7c3aed', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}
              >
                {aiLoading[selectedIncident.id] ? 'Getting AI Help...' : 'AI Suggest Resolution'}
              </button>

              {aiHelp[selectedIncident.id] && (
                <div style={{ background: 'var(--color-surface-2)', borderRadius: '8px', padding: '12px', marginTop: '10px', whiteSpace: 'pre-wrap', fontSize: '14px', color: 'var(--color-text)' }}>
                  <strong>AI Suggestion:</strong>
                  <p style={{ margin: '6px 0 0' }}>{aiHelp[selectedIncident.id]}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => fetchRecommendations(selectedIncident.id)}
                disabled={recsLoading[selectedIncident.id]}
                style={{ marginTop: '10px', background: '#0891b2', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}
              >
                {recsLoading[selectedIncident.id] ? 'Loading...' : 'Recommend Technician'}
              </button>

              {recommendations[selectedIncident.id] && (
                <div style={{ background: 'var(--color-surface-2)', borderRadius: '8px', padding: '12px', marginTop: '10px', fontSize: '14px', color: 'var(--color-text)' }}>
                  <strong>Recommended Technicians:</strong>
                  {recommendations[selectedIncident.id].length === 0 ? (
                    <p style={{ margin: '6px 0 0' }}>No technicians available.</p>
                  ) : (
                    <table style={{ width: '100%', marginTop: '8px', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--color-border)' }}>
                          <th style={{ padding: '6px 8px' }}>Rank</th>
                          <th style={{ padding: '6px 8px' }}>ID</th>
                          <th style={{ padding: '6px 8px' }}>Name</th>
                          <th style={{ padding: '6px 8px' }}>Active Incidents</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recommendations[selectedIncident.id].map((rec, i) => (
                          <tr key={rec.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                            <td style={{ padding: '6px 8px' }}>{i + 1}</td>
                            <td style={{ padding: '6px 8px' }}>{rec.id}</td>
                            <td style={{ padding: '6px 8px' }}>{rec.name}</td>
                            <td style={{ padding: '6px 8px' }}>{rec.activeIncidents}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              <h3 style={{ marginTop: '20px', marginBottom: '8px' }}>Audit Trail</h3>
              {audit.id === selectedIncident.id && audit.loading && <p style={{ color: 'var(--color-muted)' }}>Loading audit trail…</p>}
              {audit.id === selectedIncident.id && audit.failed && <p style={{ color: '#dc2626' }}>Couldn't load the audit trail.</p>}
              {audit.id === selectedIncident.id && !audit.loading && !audit.failed && audit.entries.length === 0 && (
                <p style={{ color: 'var(--color-muted)' }}>No audit records yet.</p>
              )}
              {audit.id === selectedIncident.id && audit.entries.length > 0 && (
                <ul className="audit-list">
                  {audit.entries.map((e, i) => (
                    <li key={i}>
                      <div className="audit-head">
                        <span className="audit-action">{e.action.replace('_', ' ')}</span>
                        <span className="audit-actor">by {e.actor}</span>
                      </div>
                      <div className="audit-meta">
                        {e.fromStatus} → {e.toStatus} · {new Date(e.timestamp).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* USERS MANAGEMENT */}
        {activePage === 'users' && (
          <section className="incident-section">

            <h2>Users Management</h2>

            <div className="stats-container">

              <div className="stat-card">
                <h3>Total Users</h3>
                <h2>{users.length}</h2>
              </div>

              <div className="stat-card">
                <h3>Employees</h3>
                <h2>{totalEmployees}</h2>
              </div>

              <div className="stat-card">
                <h3>Technicians</h3>
                <h2>{totalTechnicians}</h2>
              </div>

            </div>

            <h2>Registered Users</h2>

            {users.map(user => (
              <div className="incident-card" key={user.id}>

                <h3>{user.username}</h3>

                <p>
                  <strong>User ID:</strong> {user.id}
                </p>

                <p>
                  <strong>Username:</strong> {user.username}
                </p>

                <p>
                  <strong>Role:</strong> {user.role}
                </p>

              </div>
            ))}

          </section>
        )}

        {/* NOTIFICATIONS */}
        {activePage === 'notifications' && (
          <section className="incident-section">
            {notifications.length === 0 ? (
              <div className="empty-state">
                <h2>No notifications yet</h2>
                <p>Notifications about incident activity will appear here.</p>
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

        {/* ADMIN SETTINGS */}
        {activePage === 'settings' && (
          <>
            <section className="incident-section">
              <h2>SLA Policies</h2>
              <p style={{ color: 'var(--color-muted)', marginBottom: '16px' }}>
                Configure response and resolution targets per priority. Changes apply to new incidents only.
              </p>

              {slaLoadError ? (
                <div style={{ color: '#dc2626', marginBottom: '12px' }}>
                  <p>Couldn't load configuration.</p>
                  <button onClick={loadSlaConfig} style={{ marginTop: '8px' }}>Retry</button>
                </div>
              ) : slaConfig.length === 0 ? (
                <p>Loading SLA configuration...</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  {slaConfig.map(entry => (
                    <div className="incident-card" key={entry.priority}>
                      <h3>{entry.priority}</h3>
                      <label style={{ display: 'block', marginBottom: '8px' }}>
                        <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-muted)' }}>Response (minutes)</span>
                        <input
                          type="number"
                          min="1"
                          value={slaEdits[entry.priority]?.responseMinutes ?? entry.responseMinutes}
                          onChange={(e) => setSlaEdits(prev => ({ ...prev, [entry.priority]: { ...prev[entry.priority], responseMinutes: e.target.value } }))}
                          style={{ width: '100%', padding: '8px', marginTop: '4px', borderRadius: '6px', border: '1px solid var(--color-border)' }}
                        />
                      </label>
                      <label style={{ display: 'block', marginBottom: '12px' }}>
                        <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-muted)' }}>Resolution (minutes)</span>
                        <input
                          type="number"
                          min="1"
                          value={slaEdits[entry.priority]?.resolutionMinutes ?? entry.resolutionMinutes}
                          onChange={(e) => setSlaEdits(prev => ({ ...prev, [entry.priority]: { ...prev[entry.priority], resolutionMinutes: e.target.value } }))}
                          style={{ width: '100%', padding: '8px', marginTop: '4px', borderRadius: '6px', border: '1px solid var(--color-border)' }}
                        />
                      </label>
                      <button
                        onClick={() => saveSla(entry.priority)}
                        disabled={slaSaving}
                        style={{ width: '100%' }}
                      >
                        {slaSaving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="incident-section" style={{ marginTop: '24px' }}>
              <h2>Priority Score Thresholds</h2>
              <p style={{ color: 'var(--color-muted)', marginBottom: '16px' }}>
                Priority = Impact x Urgency x BusinessCriticality. Score thresholds determine priority level. Must be ordered P1 &gt; P2 &gt; P3 &gt; 0. Changes apply to new incidents only.
              </p>

              {thresholdLoadError ? (
                <div style={{ color: '#dc2626', marginBottom: '12px' }}>
                  <p>Couldn't load thresholds.</p>
                  <button onClick={loadThresholds} style={{ marginTop: '8px' }}>Retry</button>
                </div>
              ) : !thresholdEdits ? (
                <p>Loading threshold configuration...</p>
              ) : null}

              {thresholdEdits && !thresholdLoadError && (
                <div className="incident-card">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                    {[
                      { key: 'p1Threshold', label: 'P1 Threshold (Critical)' },
                      { key: 'p2Threshold', label: 'P2 Threshold (High)' },
                      { key: 'p3Threshold', label: 'P3 Threshold (Medium)' },
                      { key: 'userBumpLimit', label: 'User Bump Limit' },
                    ].map(({ key, label }) => (
                      <label key={key} style={{ display: 'block' }}>
                        <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-muted)' }}>{label}</span>
                        <input
                          type="number"
                          min="1"
                          value={thresholdEdits[key]}
                          onChange={(e) => setThresholdEdits(prev => ({ ...prev, [key]: e.target.value }))}
                          style={{ width: '100%', padding: '8px', marginTop: '4px', borderRadius: '6px', border: '1px solid var(--color-border)' }}
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    onClick={saveThresholds}
                    disabled={thresholdSaving}
                    style={{ marginTop: '16px' }}
                  >
                    {thresholdSaving ? 'Saving...' : 'Save Thresholds'}
                  </button>
                </div>
              )}
            </section>
          </>
        )}

      </main>
    </div>
  );
}

export default AdminDashboard;
