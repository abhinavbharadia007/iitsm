
import { useState, useEffect } from 'react';


// SLA resolution targets based on incident impact (in hours)
const SLA_LIMITS = {
  CRITICAL: 4,
  HIGH: 8,
  MEDIUM: 24,
  LOW: 72
};

const COMPLETED_STATUSES = ['RESOLVED', 'VERIFIED', 'CLOSED'];

function getSlaInfo(incident) {
  const slaHours = SLA_LIMITS[incident.impact];

  if (!slaHours || !incident.createdAt) {
    return { label: 'Unavailable', className: 'unknown', remainingMs: null };
  }

  const createdTime = new Date(incident.createdAt).getTime();

  if (Number.isNaN(createdTime)) {
    return { label: 'Unavailable', className: 'unknown', remainingMs: null };
  }

  const deadline = createdTime + slaHours * 60 * 60 * 1000;
  const isCompleted = COMPLETED_STATUSES.includes(incident.status);

  // Older resolved incidents may not have a resolvedAt timestamp.
  if (isCompleted && !incident.resolvedAt) {
    return { label: 'Resolved (time unavailable)', className: 'resolved', remainingMs: null };
  }

  const endTime = isCompleted
    ? new Date(incident.resolvedAt).getTime()
    : Date.now();

  if (Number.isNaN(endTime)) {
    return { label: 'Unavailable', className: 'unknown', remainingMs: null };
  }

  const remainingMs = deadline - endTime;

  if (isCompleted) {
    return remainingMs >= 0
      ? { label: 'Resolved - SLA Met', className: 'met', remainingMs }
      : { label: 'Resolved - SLA Breached', className: 'breached', remainingMs };
  }

  if (remainingMs < 0) {
    return { label: 'Breached', className: 'breached', remainingMs };
  }

  if (remainingMs <= slaHours * 60 * 60 * 1000 * 0.25) {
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
  const [activePage, setActivePage] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [impactFilter, setImpactFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('NEWEST');
  const [, setSlaClock] = useState(Date.now());

  // Refresh SLA countdowns every minute
  useEffect(() => {
    const intervalId = setInterval(() => {
      setSlaClock(Date.now());
    }, 60000);

    return () => clearInterval(intervalId);
  }, []);

  // Read incidents from localStorage
  const [incidents, setIncidents] = useState(() => {
    const savedIncidents = localStorage.getItem('employeeIncidents');
    return savedIncidents ? JSON.parse(savedIncidents) : [];
  });

  // Save incidents
  useEffect(() => {
    localStorage.setItem(
      'employeeIncidents',
      JSON.stringify(incidents)
    );
  }, [incidents]);

  // Assign technician
  const assignTechnician = (incidentId, technicianUsername) => {
    setIncidents(prevIncidents =>
      prevIncidents.map(incident =>
        incident.id === incidentId
          ? { ...incident, assignedTechnician: technicianUsername }
          : incident
      )
    );

    setSelectedIncident(null);
  };

  // Search, filter and sort incidents
  const filteredIncidents = incidents
    .filter(incident => {
      const matchesSearch =
        incident.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        incident.title.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' || incident.status === statusFilter;

      const matchesImpact =
        impactFilter === 'ALL' || incident.impact === impactFilter;

      return matchesSearch && matchesStatus && matchesImpact;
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

  // Priority statistics
  const criticalIncidents = incidents.filter(
    incident => incident.impact === 'CRITICAL'
  ).length;

  const highPriorityIncidents = incidents.filter(
    incident => incident.impact === 'HIGH'
  ).length;

  const mediumPriorityIncidents = incidents.filter(
    incident => incident.impact === 'MEDIUM'
  ).length;

  const lowPriorityIncidents = incidents.filter(
    incident => incident.impact === 'LOW'
  ).length;

  // Status statistics
  const statusCounts = {
    CLASSIFIED: 0,
    ASSIGNED: 0,
    ACKNOWLEDGED: 0,
    IN_PROGRESS: 0,
    RESOLVED: 0,
    VERIFIED: 0,
    CLOSED: 0
  };

  incidents.forEach(incident => {
    if (statusCounts[incident.status] !== undefined) {
      statusCounts[incident.status]++;
    }
  });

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

  const criticalSlaBreaches = slaDetails.filter(
    incident => incident.impact === 'CRITICAL' && incident.slaInfo.className === 'breached'
  ).length;

  const highSlaBreaches = slaDetails.filter(
    incident => incident.impact === 'HIGH' && incident.slaInfo.className === 'breached'
  ).length;

  const mediumSlaBreaches = slaDetails.filter(
    incident => incident.impact === 'MEDIUM' && incident.slaInfo.className === 'breached'
  ).length;

  const lowSlaBreaches = slaDetails.filter(
    incident => incident.impact === 'LOW' && incident.slaInfo.className === 'breached'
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
      role: 'ADMIN'
    }
  ];

  // Technician Performance Analytics
  const technicians = users.filter(
    user => user.role === 'TECHNICIAN'
  );

  const technicianPerformance = technicians.map(technician => {
    const technicianIncidents = incidents.filter(
      incident => incident.assignedTechnician === technician.username
    );

    const completed = technicianIncidents.filter(
      incident =>
        ['RESOLVED', 'VERIFIED', 'CLOSED'].includes(incident.status)
    ).length;

    const pending = technicianIncidents.length - completed;

    return {
      username: technician.username,
      total: technicianIncidents.length,
      completed,
      pending
    };
  });

  // User statistics
  const totalEmployees = users.filter(
    user => user.role === 'EMPLOYEE'
  ).length;

  const totalTechnicians = users.filter(
    user => user.role === 'TECHNICIAN'
  ).length;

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

        <button onClick={onLogout}>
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
              : 'Users Management'}
          </h1>

          <p>Welcome, {username}</p>
        </header>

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
                <h3>Critical Incidents</h3>
                <h2>{criticalIncidents}</h2>
              </div>

            </div>

            {/* Incident Priority Analytics */}
            <section className="incident-section">
              <h2>Incident Priority Analytics</h2>

              <div className="stats-container">

                <div className="stat-card">
                  <h3>Critical Priority</h3>
                  <h2>{criticalIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>High Priority</h3>
                  <h2>{highPriorityIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>Medium Priority</h3>
                  <h2>{mediumPriorityIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>Low Priority</h3>
                  <h2>{lowPriorityIncidents}</h2>
                </div>

              </div>
            </section>

            {/* Incident Status Overview */}
            <section className="incident-section">
              <h2>Incident Status Overview</h2>

              <div className="stats-container">

                {Object.entries(statusCounts).map(([status, count]) => (
                  <div className="stat-card" key={status}>
                    <h3>{status.replace('_', ' ')}</h3>
                    <h2>{count}</h2>
                  </div>
                ))}

              </div>
            </section>

            {/* Technician Performance Analytics */}
            <section className="incident-section">
              <h2>Technician Performance Analytics</h2>

              {technicianPerformance.map(technician => (
                <div className="incident-card" key={technician.username}>

                  <h3>Technician: {technician.username}</h3>

                  <div className="stats-container">

                    <div className="stat-card">
                      <h3>Total Assigned</h3>
                      <h2>{technician.total}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Completed</h3>
                      <h2>{technician.completed}</h2>
                    </div>

                    <div className="stat-card">
                      <h3>Pending</h3>
                      <h2>{technician.pending}</h2>
                    </div>

                  </div>

                </div>
              ))}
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
                  <h3>Critical Breaches</h3>
                  <h2>{criticalSlaBreaches}</h2>
                </div>
                <div className="stat-card">
                  <h3>High Breaches</h3>
                  <h2>{highSlaBreaches}</h2>
                </div>
                <div className="stat-card">
                  <h3>Medium Breaches</h3>
                  <h2>{mediumSlaBreaches}</h2>
                </div>
                <div className="stat-card">
                  <h3>Low Breaches</h3>
                  <h2>{lowSlaBreaches}</h2>
                </div>
              </div>

              <button onClick={() => setActivePage('sla')}>
                View SLA Details
              </button>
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
            <h2>SLA Time Limits</h2>
            <div className="stats-container">
              {Object.entries(SLA_LIMITS).map(([priority, hours]) => (
                <div className="stat-card" key={priority}>
                  <h3>{priority} Priority</h3>
                  <h2>{hours} Hours</h2>
                </div>
              ))}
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
                    <strong>Priority:</strong> {incident.impact}
                  </p>

                  <p>
                    <strong>SLA Target:</strong>{' '}
                    {SLA_LIMITS[incident.impact]
                      ? `${SLA_LIMITS[incident.impact]} hours`
                      : 'Not defined'}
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
                    {incident.assignedTechnician || 'Not assigned'}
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
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                style={{ padding: '10px', width: '180px' }}
              >
                <option value="NEWEST">Newest First</option>
                <option value="OLDEST">Oldest First</option>
              </select>

            </div>

            {/* Incident List */}
            {filteredIncidents.length === 0 ? (
              <p>No incidents available.</p>
            ) : (
              filteredIncidents.map(incident => (
                <div className="incident-card" key={incident.id}>

                  <h3>{incident.title}</h3>

                  <p>
                    <strong>Incident ID:</strong> {incident.id}
                  </p>

                  <p>
                    <strong>Description:</strong> {incident.description}
                  </p>

                  <p>
                    <strong>Category:</strong> {incident.category}
                  </p>

                  <p>
                    <strong>Service ID:</strong> {incident.serviceId}
                  </p>

                  <p>
                    <strong>Impact: </strong>
                    <span className={`priority-badge priority-${incident.impact.toLowerCase()}`}>
                      {incident.impact}
                    </span>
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
                    <strong>Created:</strong> {incident.createdAt}
                  </p>

                  <p>
                    <strong>Assigned Technician:</strong>
                  </p>

                  <select
                    value={incident.assignedTechnician || ''}
                    onChange={(e) =>
                      assignTechnician(incident.id, e.target.value)
                    }
                    style={{ width: '180px', padding: '10px' }}
                  >
                    <option value="">Select Technician</option>

                    {users
                      .filter(user => user.role === 'TECHNICIAN')
                      .map(technician => (
                        <option
                          key={technician.id}
                          value={technician.username}
                        >
                          {technician.username}
                        </option>
                      ))}
                  </select>

                  <button
                    onClick={() => setSelectedIncident(incident)}
                  >
                    View Details
                  </button>

                </div>
              ))
            )}

          </section>
        )}

        {/* Selected Incident Details */}
        {selectedIncident && (
          <section className="incident-section">
            <h2>Incident Details</h2>

            <div className="incident-card">

              <h3>{selectedIncident.title}</h3>

              <p><strong>Incident ID:</strong> {selectedIncident.id}</p>
              <p><strong>Description:</strong> {selectedIncident.description}</p>
              <p><strong>Category:</strong> {selectedIncident.category}</p>
              <p><strong>Service ID:</strong> {selectedIncident.serviceId}</p>
              <p><strong>Impact:</strong> {selectedIncident.impact}</p>
              <p><strong>Urgency:</strong> {selectedIncident.urgency}</p>
              <p><strong>Affected Users:</strong> {selectedIncident.affectedUsers}</p>
              <p><strong>Status:</strong> {selectedIncident.status}</p>
              <p><strong>Created:</strong> {selectedIncident.createdAt}</p>

              <button onClick={() => setSelectedIncident(null)}>
                Back to All Incidents
              </button>

            </div>
          </section>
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

      </main>
    </div>
  );
}

export default AdminDashboard;
