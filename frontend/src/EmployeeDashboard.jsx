
import { useState, useEffect } from 'react';

function EmployeeDashboard({ username, onLogout }) {
  const [activePage, setActivePage] = useState('dashboard');

  const [incidents, setIncidents] = useState(() => {
    const savedIncidents = localStorage.getItem('employeeIncidents');
    return savedIncidents ? JSON.parse(savedIncidents) : [];
  });

  useEffect(() => {
    localStorage.setItem(
      'employeeIncidents',
      JSON.stringify(incidents)
    );
  }, [incidents]);

  const [selectedIncident, setSelectedIncident] = useState(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Hardware',
    serviceId: '',
    impact: 'MEDIUM',
    urgency: 'MEDIUM',
    affectedUsers: 1
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newIncident = {
      ...form,
      id: `INC-${Date.now()}`,
      status: 'CLASSIFIED',
      createdAt: new Date().toLocaleString()
    };

    setIncidents((previous) => [newIncident, ...previous]);

    setForm({
      title: '',
      description: '',
      category: 'Hardware',
      serviceId: '',
      impact: 'MEDIUM',
      urgency: 'MEDIUM',
      affectedUsers: 1
    });

    setActivePage('incidents');
    alert('Incident reported successfully!');
  };

  const openDetails = (incident) => {
    setSelectedIncident(incident);
    setActivePage('details');
  };

const statusSteps = [
  'CLASSIFIED',
  'ASSIGNED',
  'ACKNOWLEDGED',
  'IN_PROGRESS',
  'RESOLVED',
  'VERIFIED',
  'CLOSED'
];

const getStatusClass = (status) => {
  return `status-${status.toLowerCase().replace('_', '-')}`;
};

const getPriority = (incident) => {
  if (
    incident.impact === 'HIGH' &&
    incident.urgency === 'HIGH'
  ) {
    return 'HIGH';
  }

  if (
    incident.impact === 'LOW' ||
    incident.urgency === 'LOW'
  ) {
    return 'LOW';
  }

  return 'MEDIUM';
};

  return (
    <div className="employee-dashboard">

      <aside className="employee-sidebar">
        <h2>I-ITSM</h2>
        <p className="sidebar-user">Employee: {username}</p>

        <button onClick={() => setActivePage('dashboard')}>
          Dashboard
        </button>

        <button onClick={() => setActivePage('report')}>
          + Report Incident
        </button>

        <button onClick={() => setActivePage('incidents')}>
          My Incidents
        </button>

        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </aside>

      <main className="employee-main">

        <header className="employee-header">
          <div>
            <h1>
              {activePage === 'dashboard' && 'Employee Dashboard'}
              {activePage === 'report' && 'Report an Incident'}
              {activePage === 'incidents' && 'My Incidents'}
              {activePage === 'details' && 'Incident Details'}
            </h1>
            <p>Welcome back, {username}!</p>
          </div>
        </header>

        {activePage === 'dashboard' && (
          <section>
            <div className="employee-stats">
              <div className="stat-card">
                <h3>{incidents.length}</h3>
                <p>Total Incidents</p>
              </div>

              <div className="stat-card">
                <h3>
                  {incidents.filter(
                    i => i.status !== 'RESOLVED' &&
                         i.status !== 'CLOSED'
                  ).length}
                </h3>
                <p>Open Incidents</p>
              </div>

              <div className="stat-card">
                <h3>
                  {incidents.filter(
                    i => i.status === 'RESOLVED'
                  ).length}
                </h3>
                <p>Resolved Incidents</p>
              </div>
            </div>

            <div className="employee-welcome">
              <h2>How can we help you?</h2>
              <p>
                Facing an IT problem? Report it and our support
                team will help you resolve it.
              </p>

              <button onClick={() => setActivePage('report')}>
                Report New Incident →
              </button>
            </div>
          </section>
        )}

        {activePage === 'report' && (
          <section className="incident-form-card">
            <h2>Incident Details</h2>

            <form onSubmit={handleSubmit}>
              <label>Incident Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Laptop not starting"
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Explain your IT problem..."
                required
              />

              <label>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                <option>Hardware</option>
                <option>Software</option>
                <option>Network</option>
                <option>Access</option>
                <option>Other</option>
              </select>

              <label>Service ID</label>
              <input
                name="serviceId"
                value={form.serviceId}
                onChange={handleChange}
                placeholder="Example: SVC-12"
                required
              />

              <label>Impact</label>
              <select
                name="impact"
                value={form.impact}
                onChange={handleChange}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>

              <label>Urgency</label>
              <select
                name="urgency"
                value={form.urgency}
                onChange={handleChange}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>

              <label>Number of affected users</label>
              <input
                type="number"
                name="affectedUsers"
                min="1"
                value={form.affectedUsers}
                onChange={handleChange}
                required
              />

              <button type="submit">
                Submit Incident →
              </button>
            </form>
          </section>
        )}

        {activePage === 'incidents' && (
          <section className="incident-list">

            {incidents.length === 0 ? (
              <div className="empty-state">
                <h2>No incidents reported yet</h2>
                <p>Your reported incidents will appear here.</p>
                <button onClick={() => setActivePage('report')}>
                  Report an Incident
                </button>
              </div>
            ) : (
              incidents.map((incident) => (
                <div className="incident-item" key={incident.id}>
                  <h3>{incident.title}</h3>
                  <p>
  <strong>Priority: </strong>
  <span className={`priority-badge priority-${getPriority(incident).toLowerCase()}`}>
    {getPriority(incident)}
  </span>
</p>

                  <p><strong>ID:</strong> {incident.id}</p>
                  <p><strong>Category:</strong> {incident.category}</p>
                  <p><strong>Service ID:</strong> {incident.serviceId}</p>
                  <p><strong>Impact:</strong> {incident.impact}</p>
                  <p><strong>Urgency:</strong> {incident.urgency}</p>
                  <p><strong>Status:</strong> {incident.status}</p>
                  <p><strong>Reported:</strong> {incident.createdAt}</p>

                  <button onClick={() => openDetails(incident)}>
                    View Details →
                  </button>
                </div>
              ))
            )}

          </section>
        )}

        {activePage === 'details' && selectedIncident && (
          <section className="incident-form-card">
            <h2>{selectedIncident.title}</h2>

            <p><strong>Incident ID:</strong> {selectedIncident.id}</p>
            <p><strong>Description:</strong> {selectedIncident.description}</p>
            <p><strong>Category:</strong> {selectedIncident.category}</p>
            <p><strong>Service ID:</strong> {selectedIncident.serviceId}</p>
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
        className={`progress-step ${
          index <= currentIndex ? 'completed' : ''
        } ${index === currentIndex ? 'current' : ''}`}
        key={step}
      >
        <div className="progress-circle">
          {index < currentIndex ? '✓' : index + 1}
        </div>

        <span>{step.replace('_', ' ')}</span>
      </div>
    );
  })}
</div>
            <p><strong>Date Reported:</strong> {selectedIncident.createdAt}</p>

            <button onClick={() => setActivePage('incidents')}>
              ← Back to My Incidents
            </button>
          </section>
        )}

      </main>
    </div>
  );
}

export default EmployeeDashboard;
