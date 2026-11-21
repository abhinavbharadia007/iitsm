import AdminDashboard from './AdminDashboard';
import TechnicianDashboard from './TechnicianDashboard';
import EmployeeDashboard from './EmployeeDashboard';
import { useState } from 'react';
import './App.css';

const API = 'http://localhost:8080';

function App() {
  const [role, setRole] = useState('EMPLOYEE');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      if (!res.ok) {
        setError('Invalid username or password!');
        return;
      }
      const data = await res.json();           // { token, username, role }
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('username', data.username);
      setLoggedInUser({ username: data.username, role: data.role });
    } catch (err) {
      setError('Could not reach the server. Is the backend running on :8080?');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('username');
    setLoggedInUser(null);
    setUsername('');
    setPassword('');
    setRole('EMPLOYEE');
    setError('');
  };

  if (loggedInUser?.role === 'EMPLOYEE') {
    return <EmployeeDashboard username={loggedInUser.username} onLogout={handleLogout} />;
  }
  if (loggedInUser?.role === 'TECHNICIAN') {
    return <TechnicianDashboard username={loggedInUser.username} onLogout={handleLogout} />;
  }
  if (loggedInUser?.role === 'ADMINISTRATOR') {
    return <AdminDashboard username={loggedInUser.username} onLogout={handleLogout} />;
  }

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon">I</span>
          <span>I-ITSM</span>
        </div>
        <span className="nav-text">Smart Incident Management</span>
      </nav>

      <main className="login-layout">
        <section className="welcome-section">
          <p className="tagline">INTELLIGENT IT SUPPORT</p>
          <h1>IT issues?<br />We've got you<br /><span>covered.</span></h1>
          <p className="welcome-description">
            Report, track and resolve IT incidents through one intelligent platform.
          </p>
          <div className="feature-list">
            <p>✓ Easy incident reporting</p>
            <p>✓ Real-time incident tracking</p>
            <p>✓ Faster issue resolution</p>
          </div>
        </section>

        <section className="login-card">
          <div className="card-heading">
            <span className="welcome-label">WELCOME BACK</span>
            <h2>Sign in to I-ITSM</h2>
            <p>Enter your details to access your account.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label>Login as</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="EMPLOYEE">Employee</option>
              <option value="TECHNICIAN">Technician</option>
              <option value="ADMINISTRATOR">Admin</option>
            </select>

            <label>Username</label>
            <input
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <p className="login-error">{error}</p>}

            <button type="submit">Sign In →</button>
          </form>

          <p className="login-footer">Intelligent IT Service Management System</p>
        </section>
      </main>

      <footer>© 2026 I-ITSM. Intelligent support, simplified.</footer>
    </div>
  );
}

export default App;