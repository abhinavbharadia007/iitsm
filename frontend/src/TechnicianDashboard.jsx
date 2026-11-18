
import { useState, useEffect } from 'react';

function TechnicianDashboard({ username, onLogout }) {
  const [activePage, setActivePage] = useState('dashboard');

  // Read incidents submitted by employees
  const [incidents, setIncidents] = useState(() => {
    const saved = localStorage.getItem('employeeIncidents');
    return saved ? JSON.parse(saved) : [];
  });

  // Show only incidents assigned to this technician
  const assignedIncidents = incidents.filter(
    incident => incident.assignedTechnician === username
  );

  const statuses = [
    'CLASSIFIED',
    'ASSIGNED',
    'ACKNOWLEDGED',
    'IN_PROGRESS',
    'RESOLVED',
    'VERIFIED',
    'CLOSED'
  ];

  // Save status updates
  useEffect(() => {
    localStorage.setItem(
      'employeeIncidents',
      JSON.stringify(incidents)
    );
  }, [incidents]);

  // Update incident status
const updateStatus = (id, newStatus) => {
  setIncidents(previous =>
    previous.map(incident =>
      incident.id === id
        ? {
            ...incident,
            status: newStatus,

            // Record resolution time
            ...(newStatus === 'RESOLVED'
              ? { resolvedAt: new Date().toISOString() }
              : {})
          }
        : incident
    )
  );

  alert('Incident status updated!');
};

  // Technician statistics
  const totalAssigned = assignedIncidents.length;

  const pendingIncidents = assignedIncidents.filter(
    incident =>
      !['RESOLVED', 'VERIFIED', 'CLOSED'].includes(incident.status)
  ).length;

  const completedIncidents = assignedIncidents.filter(
    incident =>
      ['RESOLVED', 'VERIFIED', 'CLOSED'].includes(incident.status)
  ).length;
  // Incident Priority Breakdown
const criticalIncidents = assignedIncidents.filter(
  incident => incident.impact === 'CRITICAL'
).length;

const highPriorityIncidents = assignedIncidents.filter(
  incident => incident.impact === 'HIGH'
).length;

const mediumPriorityIncidents = assignedIncidents.filter(
  incident => incident.impact === 'MEDIUM'
).length;

const lowPriorityIncidents = assignedIncidents.filter(
  incident => incident.impact === 'LOW'
).length;

  return (
    <div className="employee-dashboard">

      <aside className="employee-sidebar">
        <h2>I-ITSM</h2>

        <p className="sidebar-user">
          Technician: {username}
        </p>

        <button onClick={() => setActivePage('dashboard')}>
          Dashboard
        </button>

        <button onClick={() => setActivePage('incidents')}>
          Assigned Incidents
        </button>

        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </aside>

      <main className="employee-main">

        <header className="employee-header">
          <div>
            <h1>
              {activePage === 'dashboard'
                ? 'Technician Dashboard'
                : 'Assigned Incidents'}
            </h1>

            <p>Welcome back, {username}!</p>
          </div>
        </header>

        {activePage === 'dashboard' && (
          <section>

            {/* Technician Statistics */}
            <div className="employee-stats">

              <div className="stat-card">
                <h3>{totalAssigned}</h3>
                <p>Total Assigned</p>
              </div>

              <div className="stat-card">
                <h3>{pendingIncidents}</h3>
                <p>Pending Incidents</p>
              </div>

              <div className="stat-card">
                <h3>{completedIncidents}</h3>
                <p>Completed Incidents</p>
              </div>

            </div>

            {/* Welcome Panel */}
            <div className="employee-welcome">
              <h2>Technician Portal</h2>

              <p>
                View reported incidents and update their
                progress through the resolution process.
              </p>

              <button onClick={() => setActivePage('incidents')}>
                View Incidents →
              </button>
            </div>

            {/* NEW: Workload Overview */}
            <div className="incident-section">
              <h2>My Workload Overview</h2>

              <div className="stats-container">

                <div className="stat-card">
                  <h3>Assigned</h3>
                  <h2>{totalAssigned}</h2>
                </div>

                <div className="stat-card">
                  <h3>Pending</h3>
                  <h2>{pendingIncidents}</h2>
                </div>

                <div className="stat-card">
                  <h3>Completed</h3>
                  <h2>{completedIncidents}</h2>
                </div>

              </div>
            </div>
            {/* Incident Priority Breakdown */}
<div className="incident-section">
  <h2>Incident Priority Breakdown</h2>

  <div className="stats-container">

    <div className="stat-card">
      <h3>Critical</h3>
      <h2>{criticalIncidents}</h2>
    </div>

    <div className="stat-card">
      <h3>High</h3>
      <h2>{highPriorityIncidents}</h2>
    </div>

    <div className="stat-card">
      <h3>Medium</h3>
      <h2>{mediumPriorityIncidents}</h2>
    </div>

    <div className="stat-card">
      <h3>Low</h3>
      <h2>{lowPriorityIncidents}</h2>
    </div>

  </div>
</div>

          </section>
        )}

        {activePage === 'incidents' && (
          <section className="incident-list">

            {assignedIncidents.length === 0 ? (
              <div className="empty-state">
                <h2>No assigned incidents</h2>
                <p>
                  Incidents assigned to you by the Admin
                  will appear here.
                </p>
              </div>
            ) : (

              assignedIncidents.map(incident => {
                const currentIndex = statuses.indexOf(
                  incident.status
                );

                const nextStatus = statuses[currentIndex + 1];

                return (
                  <div className="incident-item" key={incident.id}>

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
                      <strong>Impact:</strong> {incident.impact}
                    </p>

                    <p>
                      <strong>Urgency:</strong> {incident.urgency}
                    </p>

                    <p>
                      <strong>Current Status:</strong> {incident.status}
                    </p>

                    {/* Incident Progress Tracker */}
                    <div className="progress-tracker">
                      {statuses.map((status, index) => {
                        const currentIndex = statuses.indexOf(
                          incident.status
                        );

                        return (
                          <div
                            key={status}
                            className={`progress-step ${
                              index <= currentIndex ? 'completed' : ''
                            }`}
                          >
                            <div className="progress-circle">
                              {index + 1}
                            </div>

                            <span>{status.replace('_', ' ')}</span>
                          </div>
                        );
                      })}
                    </div>

                    {nextStatus && (
                      <button
                        onClick={() =>
                          updateStatus(incident.id, nextStatus)
                        }
                      >
                        Move to {nextStatus} →
                      </button>
                    )}

                    {!nextStatus && (
                      <p>Incident lifecycle completed.</p>
                    )}

                  </div>
                );
              })

            )}

          </section>
        )}

      </main>
    </div>
  );
}

export default TechnicianDashboard;
