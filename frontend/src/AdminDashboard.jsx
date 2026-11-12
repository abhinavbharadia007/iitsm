import { useState, useEffect } from 'react';

function AdminDashboard({ username, onLogout }) {
  const [activePage, setActivePage] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
const [statusFilter, setStatusFilter] = useState('ALL');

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
  const filteredIncidents = incidents.filter(incident => {
  const matchesSearch =
    incident.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    incident.title.toLowerCase().includes(searchTerm.toLowerCase());

  const matchesStatus =
    statusFilter === 'ALL' || incident.status === statusFilter;

  return matchesSearch && matchesStatus;
});
  const totalIncidents = incidents.length;

  const openIncidents = incidents.filter(
    incident => incident.status !== 'CLOSED'
  ).length;

  const resolvedIncidents = incidents.filter(
    incident =>
      incident.status === 'RESOLVED' ||
      incident.status === 'VERIFIED' ||
      incident.status === 'CLOSED'
  ).length;

  const criticalIncidents = incidents.filter(
    incident => incident.impact === 'CRITICAL'
  ).length;

  const statusColors = {
    CLASSIFIED: '#64748b',
    ASSIGNED: '#2563eb',
    ACKNOWLEDGED: '#7c3aed',
    IN_PROGRESS: '#d97706',
    RESOLVED: '#16a34a',
    VERIFIED: '#0891b2',
    CLOSED: '#475569'
  };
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

const totalEmployees = users.filter(
  user => user.role === 'EMPLOYEE'
).length;

const totalTechnicians = users.filter(
  user => user.role === 'TECHNICIAN'
).length;

  return (
    <div className="dashboard-container">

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

        <button onClick={onLogout}>
          Logout
        </button>
      </aside>

      <main className="main-content">

        <header>
          <h1>
  {activePage === 'dashboard'
    ? 'Admin Dashboard'
    : activePage === 'incidents'
    ? 'All Incidents'
    : 'Users Management'}
</h1>

          <p>Welcome, {username}</p>
        </header>

        {activePage === 'dashboard' && (
          <>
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
                <h3>Critical Incidents</h3>
                <h2>{criticalIncidents}</h2>
              </div>

            </div>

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
                      <strong>Status:</strong>{' '}
                      <span
                        style={{
                          color: statusColors[incident.status] || '#222',
                          fontWeight: 'bold'
                        }}
                      >
                        {incident.status}
                      </span>
                    </p>
                  </div>
                ))
              )}

            </section>
          </>
        )}

        {activePage === 'incidents' && (
  <section className="incident-section">

    <h2>All Reported Incidents</h2>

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

    </div>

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
                    <span
                      style={{
                        color: statusColors[incident.status] || '#222',
                        fontWeight: 'bold'
                      }}
                    >
                      {incident.status}
                    </span>
                  </p>

                  <p>
                    <strong>Created:</strong> {incident.createdAt}
                  </p>

                </div>
              ))
            )}

          </section>
        )}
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