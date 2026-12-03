
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function Projects() {
  const [projects, setProjects] = useState([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [editingProject, setEditingProject] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Load projects
  async function loadProjects() {
    try {
      setLoading(true);

      const response = await api.get("/projects/");

      setProjects(response.data.results || response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  // Create project
  async function createProject(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    try {
      await api.post("/projects/", {
        name,
        description,
      });

      setName("");
      setDescription("");

      setMessage("Project created successfully.");

      await loadProjects();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to create project."
          )
      );
    }
  }

  // Start editing
  function startEditing(project) {
    setEditingProject(project);
    setEditName(project.name);
    setEditDescription(project.description || "");

    setError("");
    setMessage("");
  }

  // Cancel editing
  function cancelEditing() {
    setEditingProject(null);
    setEditName("");
    setEditDescription("");
  }

  // Update project
  async function updateProject(e) {
    e.preventDefault();

    if (!editingProject) return;

    setError("");
    setMessage("");

    try {
      await api.patch(`/projects/${editingProject.id}/`, {
        name: editName,
        description: editDescription,
      });

      setMessage("Project updated successfully.");

      cancelEditing();
      await loadProjects();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to update project."
          )
      );
    }
  }

  // Delete project
  async function deleteProject(projectId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project? Its tasks and memberships will also be deleted."
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await api.delete(`/projects/${projectId}/`);

      if (editingProject?.id === projectId) {
        cancelEditing();
      }

      setMessage("Project deleted successfully.");

      await loadProjects();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to delete project."
          )
      );
    }
  }

  return (
    <div className="app-layout">
      <header className="navbar">
        <Link to="/" className="brand">
          WorkSpace
        </Link>

        <nav>
          <Link to="/">Dashboard</Link>
          <Link to="/projects">Projects</Link>
        </nav>
      </header>

      <main className="container">
        <div className="page-heading">
          <div>
            <h1>Projects</h1>
            <p>Create and manage your workspace projects.</p>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}

        {/* Create project */}
        <form className="panel project-form" onSubmit={createProject}>
          <h2>Create a new project</h2>

          <label>Project name</label>
          <input
            type="text"
            placeholder="Enter project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Description</label>
          <textarea
            placeholder="Describe your project"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
            required
          />

          <button type="submit" className="primary-btn">
            Create Project
          </button>
        </form>

        {/* Edit project */}
        {editingProject && (
          <form className="panel project-form" onSubmit={updateProject}>
            <h2>Edit project</h2>

            <label>Project name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />

            <label>Description</label>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows="3"
              required
            />

            <div className="form-actions">
              <button type="submit" className="primary-btn">
                Save Changes
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={cancelEditing}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Project list */}
        <section className="projects-section">
          <div className="section-heading">
            <h2>Your Projects</h2>
            <span>{projects.length} projects</span>
          </div>

          {loading ? (
            <div className="empty-state">Loading projects...</div>
          ) : projects.length === 0 ? (
            <div className="empty-state">
              No projects yet. Create your first project above.
            </div>
          ) : (
            <div className="projects-grid">
              {projects.map((project) => (
                <article className="project-card" key={project.id}>
                  <div className="project-card-content">
                    <h3>{project.name}</h3>

                    <p>
                      {project.description || "No description provided."}
                    </p>

                    <span className="project-date">
                      Created:{" "}
                      {project.created_at
                        ? new Date(project.created_at).toLocaleDateString()
                        : "Not available"}
                    </span>
                  </div>

                  <div className="project-card-actions">
                    <Link
                      to={`/projects/${project.id}`}
                      className="primary-btn"
                    >
                      Open Project
                    </Link>

                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => startEditing(project)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="danger-btn"
                      onClick={() => deleteProject(project.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
