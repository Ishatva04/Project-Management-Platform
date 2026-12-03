
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function ProjectDetails() {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Task form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [assignee, setAssignee] = useState("");

  // Member form state
  const [memberEmail, setMemberEmail] = useState("");

  // Editing state
  const [editingTask, setEditingTask] = useState(null);

  // -----------------------------
  // Load project
  // -----------------------------
  async function loadProject() {
    try {
      const response = await api.get(`/projects/${id}/`);
      setProject(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load project."
      );
    }
  }

  // -----------------------------
  // Load project members
  // -----------------------------
  async function loadMembers() {
    try {
      const response = await api.get(`/projects/${id}/members/`);
      setMembers(response.data);
    } catch (err) {
      console.error("Unable to load members:", err);
    }
  }

  // -----------------------------
  // Load tasks
  // -----------------------------
  async function loadTasks() {
    try {
      const response = await api.get(`/projects/${id}/tasks/`, {
        params: {
          search: search || undefined,
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
        },
      });

      setTasks(response.data.results || response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load tasks."
      );
    }
  }

  useEffect(() => {
    loadProject();
    loadMembers();
  }, [id]);

  useEffect(() => {
    loadTasks();
  }, [id, search, statusFilter, priorityFilter]);

  // -----------------------------
  // Reset task form
  // -----------------------------
  function resetTaskForm() {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setPriority("MEDIUM");
    setDueDate("");
    setAssignee("");
  }

  // -----------------------------
  // Start editing a task
  // -----------------------------
  function startEditing(task) {
    setEditingTask(task);
    setTitle(task.title || "");
    setDescription(task.description || "");
    setPriority(task.priority || "MEDIUM");
    setDueDate(task.due_date || "");

    // Support assignee returned as an ID, object or email.
    let assigneeId = "";

    if (task.assignee && typeof task.assignee === "object") {
      assigneeId = task.assignee.id;
    } else if (task.assignee) {
      const matchingMember = members.find(
        (member) =>
          String(member.id) === String(task.assignee) ||
          member.email === task.assignee
      );

      assigneeId = matchingMember
        ? matchingMember.id
        : task.assignee;
    }

    setAssignee(assigneeId ? String(assigneeId) : "");

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // -----------------------------
  // Create or update task
  // -----------------------------
  async function saveTask(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    const taskData = {
      title,
      description,
      priority,
      due_date: dueDate || null,
      assignee: assignee ? Number(assignee) : null,
    };

    try {
      if (editingTask) {
        await api.patch(
          `/projects/tasks/${editingTask.id}/`,
          taskData
        );

        setMessage("Task updated successfully.");
      } else {
        await api.post(`/projects/${id}/tasks/`, taskData);

        setMessage("Task created successfully.");
      }

      resetTaskForm();
      await loadTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to save task."
          )
      );
    }
  }

  // -----------------------------
  // Update task status
  // -----------------------------
  async function updateTaskStatus(taskId, newStatus) {
    setError("");
    setMessage("");

    try {
      await api.patch(`/projects/tasks/${taskId}/`, {
        status: newStatus,
      });

      setMessage("Task status updated successfully.");
      await loadTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to update task status."
          )
      );

      await loadTasks();
    }
  }

  // -----------------------------
  // Delete task
  // -----------------------------
  async function deleteTask(taskId) {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(`/projects/tasks/${taskId}/`);

      if (editingTask?.id === taskId) {
        resetTaskForm();
      }

      setMessage("Task deleted successfully.");
      await loadTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete task."
      );
    }
  }

  // -----------------------------
  // Add project member
  // -----------------------------
  async function addMember(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    try {
      const response = await api.post(
        `/projects/${id}/members/`,
        { email: memberEmail }
      );

      setMemberEmail("");
      setMessage(
        response.data.message || "Member added successfully."
      );

      await loadMembers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to add member."
          )
      );
    }
  }

  // -----------------------------
  // Remove project member
  // -----------------------------
  async function removeMember(userId) {
    if (!window.confirm("Remove this member from the project?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(
        `/projects/${id}/members/${userId}/`
      );

      setMessage("Member removed successfully.");
      await loadMembers();
      await loadTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          JSON.stringify(
            err.response?.data || "Unable to remove member."
          )
      );
    }
  }

  // -----------------------------
  // Display assignee email
  // -----------------------------
  function getAssigneeLabel(task) {
    if (!task.assignee) {
      return "Unassigned";
    }

    if (typeof task.assignee === "object") {
      return task.assignee.email || "Assigned";
    }

    const member = members.find(
      (item) =>
        String(item.id) === String(task.assignee) ||
        item.email === task.assignee
    );

    return member?.email || task.assignee;
  }

  // -----------------------------
  // UI
  // -----------------------------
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
        <Link to="/projects" className="back-link">
          ← Back to projects
        </Link>

        {project && (
          <div className="page-heading">
            <div>
              <h1>{project.name}</h1>
              <p>{project.description}</p>
            </div>
          </div>
        )}

        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}

        <div className="details-grid">
          {/* Task form */}
          <form className="panel" onSubmit={saveTask}>
            <h2>
              {editingTask ? "Edit task" : "Create a task"}
            </h2>

            <label>Task title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title"
              required
            />

            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Task description"
              rows="3"
              required
            />

            <label>Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>

            <label>Assign to</label>
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            >
              <option value="">Unassigned</option>

              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.email}
                </option>
              ))}
            </select>

            <label>Due date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />

            <div className="form-actions">
              <button className="primary-btn" type="submit">
                {editingTask ? "Save Changes" : "Create Task"}
              </button>

              {editingTask && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={resetTaskForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Project members */}
          <div className="panel">
            <form onSubmit={addMember}>
              <h2>Add a project member</h2>

              <label>Member email</label>
              <input
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="member@example.com"
                required
              />

              <button className="primary-btn" type="submit">
                Add Member
              </button>

              <p className="helper-text">
                The user must already have an account.
              </p>
            </form>

            <div className="members-section">
              <h3>Project Members ({members.length})</h3>

              {members.length === 0 ? (
                <p className="helper-text">No members found.</p>
              ) : (
                <div className="members-list">
                  {members.map((member) => (
                    <div className="member-item" key={member.id}>
                      <span>{member.email}</span>

                      <button
                        type="button"
                        className="danger-btn"
                        onClick={() => removeMember(member.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tasks section */}
        <section className="tasks-section">
          <div className="section-heading">
            <h2>Tasks</h2>
            <span>{tasks.length} shown</span>
          </div>

          <div className="filters">
            <input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="TODO">Todo</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="">All priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state">
              No tasks found.
            </div>
          ) : (
            <div className="tasks-list">
              {tasks.map((task) => (
                <article className="task-card" key={task.id}>
                  <div className="task-info">
                    <h3>{task.title}</h3>
                    <p>{task.description}</p>

                    <div className="task-meta">
                      <span
                        className={`priority ${task.priority.toLowerCase()}`}
                      >
                        {task.priority}
                      </span>

                      <span>
                        {task.due_date || "No due date"}
                      </span>

                      <span>{getAssigneeLabel(task)}</span>
                    </div>
                  </div>

                  <div className="task-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => startEditing(task)}
                    >
                      Edit
                    </button>

                    <select
                      value={task.status}
                      onChange={(e) =>
                        updateTaskStatus(task.id, e.target.value)
                      }
                    >
                      <option value="TODO">Todo</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>

                    <button
                      type="button"
                      className="danger-btn"
                      onClick={() => deleteTask(task.id)}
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
