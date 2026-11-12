
import { useState, useEffect } from 'react';

function TechnicianDashboard({ username, onLogout }) {
  const [activePage, setActivePage] = useState('dashboard');

  // Read incidents submitted by employees
  const [incidents, setIncidents] = useState(() => {
    const saved = localStorage.getItem('employeeIncidents');
    return saved ? JSON.parse(saved) : [];
  });

  const statuses = [
    'CLASSIFIED',
    'ASSIGNED',
    'ACKNOWLEDGED',
    'IN_PROGRESS',
    'RESOLVED',
    'VERIFIED',
    'CLOSED'
  ];

  // Save status updates in browser storage
  useEffect(() => {
    localStorage.setItem(
      'employeeIncidents',
      JSON.stringify(incidents)
    );
  }, [incidents]);

  const updateStatus = (id, newStatus) => {
    setIncidents(previous =>
      previous.map(incident =>
        incident.id === id
          ? { ...incident, status: newStatus }
          : incident
      )
    );

    alert('Incident status updated!');
  };

  const total = incidents.length;

  const active = incidents.filter(
    i => !['RESOLVED', 'CLOSED'].includes(i.status)
  ).length;

  const resolved = incidents.filter(
    i => ['RESOLVED', 'CLOSED'].includes(i.status)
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

            <div className="employee-stats">

              <div className="stat-card">
                <h3>{total}</h3>
                <p>Total Incidents</p>
              </div>

              <div className="stat-card">
                <h3>{active}</h3>
                <p>Active Incidents</p>
              </div>

              <div className="stat-card">
                <h3>{resolved}</h3>
                <p>Resolved Incidents</p>
              </div>

            </div>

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

          </section>
        )}

        {activePage === 'incidents' && (
          <section className="incident-list">

            {incidents.length === 0 ? (
              <div className="empty-state">
                <h2>No incidents available</h2>
                <p>Employee-reported incidents will appear here.</p>
              </div>
            ) : (

              incidents.map(incident => {
                const currentIndex = statuses.indexOf(
                  incident.status
                );

                const nextStatus =
                  statuses[currentIndex + 1];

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
