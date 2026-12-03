import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/projects/dashboard/")
      .then((response) => setStats(response.data))
      .catch(() => setError("Unable to load dashboard statistics."));
  }, []);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const cards = [
    ["Total Projects", stats?.total_projects],
    ["Active Projects", stats?.active_projects],
    ["Total Tasks", stats?.total_tasks],
    ["Completed Tasks", stats?.completed_tasks],
    ["Pending Tasks", stats?.pending_tasks],
  ];

  return (
    <div className="app-layout">
      <header className="navbar">
        <Link to="/" className="brand">WorkSpace</Link>
        <nav>
          <Link to="/">Dashboard</Link>
          <Link to="/projects">Projects</Link>
          <button className="secondary-btn" onClick={handleLogout}>
            Logout
          </button>
        </nav>
      </header>

      <main className="container">
        <div className="page-heading">
          <div>
            <h1>Dashboard</h1>
            <p>Overview of your workspace and activities.</p>
          </div>
          <Link className="primary-link" to="/projects">
            View Projects
          </Link>
        </div>

        {error && <div className="error">{error}</div>}

        <section className="stats-grid">
          {cards.map(([label, value]) => (
            <div className="stat-card" key={label}>
              <p>{label}</p>
              <h2>{value ?? "—"}</h2>
            </div>
          ))}
        </section>

        <section className="welcome-card">
          <h2>Manage your work in one place.</h2>
          <p>
            Create projects, organize tasks, assign responsibilities
            and track progress with your team.
          </p>
          <Link to="/projects" className="primary-link">
            Explore Projects
          </Link>
        </section>
      </main>
    </div>
  );
}