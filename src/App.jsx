import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const pages = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FileText },
  { id: 'tasks', label: 'Tasks', icon: CheckCircle2 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const emptyProjectForm = {
  name: '',
  description: '',
  status: 'Planning',
  priority: 'Medium',
  startDate: '',
  dueDate: '',
}

const emptyTaskForm = {
  projectId: '',
  title: '',
  description: '',
  status: 'Todo',
  priority: 'Medium',
  assignedTo: '',
  dueDate: '',
}

const emptyInviteForm = { name: '', email: '' }

function request(path, options = {}, token) {
  return fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  }).then(async response => {
    const text = await response.text()
    const data = text ? JSON.parse(text) : null
    if (!response.ok) throw new Error(data?.message || 'Request failed')
    return data
  })
}

function badgeClass(value) {
  return value.toLowerCase().replaceAll(' ', '-')
}

function StatusBadge({ value }) {
  return <span className={`badge ${badgeClass(value)}`}>{value}</span>
}

function Sidebar({ page, setPage }) {
  return (
    <aside className="sidebar">
      <div className="logo">
        <span>TF</span>
        <strong>TaskFlow</strong>
      </div>
      <nav>
        {pages.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => setPage(id)}>
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>
    </aside>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={event => event.stopPropagation()}>
        <div className="modal-head">
          <strong>{title}</strong>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function AuthScreen({ onLogin, onRegister, busy, error }) {
  const [mode, setMode] = useState('login')
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', workspaceName: '' })

  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <p className="eyebrow">TaskFlow / Local Demo</p>
        <h1>Run the workspace, not a placeholder.</h1>
        <p>
          The app connects to your local API and PostgreSQL database, then shows projects, tasks, comments, team members, and working controls instead of static sample cards.
        </p>
      </section>
      <section className="auth-card">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Sign in</p>
            <h2>{mode === 'login' ? 'Log in to your workspace' : 'Create a new workspace'}</h2>
          </div>
        </div>
        <div className="auth-switch">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Register</button>
        </div>
        {mode === 'login' ? (
          <form
            className="stack-form"
            onSubmit={event => {
              event.preventDefault()
              onLogin(loginForm)
            }}
          >
            <input value={loginForm.email} onChange={event => setLoginForm({ ...loginForm, email: event.target.value })} placeholder="Email" />
            <input
              value={loginForm.password}
              onChange={event => setLoginForm({ ...loginForm, password: event.target.value })}
              placeholder="Password"
              type="password"
            />
            <button className="primary full" type="submit" disabled={busy}>
              <LogOut size={16} /> {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form
            className="stack-form"
            onSubmit={event => {
              event.preventDefault()
              onRegister(registerForm)
            }}
          >
            <input value={registerForm.name} onChange={event => setRegisterForm({ ...registerForm, name: event.target.value })} placeholder="Name" />
            <input value={registerForm.email} onChange={event => setRegisterForm({ ...registerForm, email: event.target.value })} placeholder="Email" />
            <input
              value={registerForm.password}
              onChange={event => setRegisterForm({ ...registerForm, password: event.target.value })}
              placeholder="Password"
              type="password"
            />
            <input
              value={registerForm.workspaceName}
              onChange={event => setRegisterForm({ ...registerForm, workspaceName: event.target.value })}
              placeholder="Workspace name"
            />
            <button className="primary full" type="submit" disabled={busy}>
              <Plus size={16} /> {busy ? 'Creating...' : 'Create workspace'}
            </button>
          </form>
        )}
        {error && <p className="error">{error}</p>}
      </section>
    </main>
  )
}

function PageHeader({ page, title, subtitle, action }) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">Workspace / {page}</p>
        <h1>{title}</h1>
        <p className="page-note">{subtitle}</p>
      </div>
      {action}
    </header>
  )
}

function StatCard({ label, value, hint }) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </article>
  )
}

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('taskflow-session') || 'null'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState('dashboard')
  const [dashboard, setDashboard] = useState(null)
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [team, setTeam] = useState([])
  const [notifications, setNotifications] = useState([])
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [projectModal, setProjectModal] = useState(null)
  const [taskModal, setTaskModal] = useState(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [settings, setSettings] = useState(() => JSON.parse(localStorage.getItem('taskflow-settings') || '{"workspaceName":"TaskFlow Demo","accent":"Green"}'))
  const [projectForm, setProjectForm] = useState(emptyProjectForm)
  const [taskForm, setTaskForm] = useState(emptyTaskForm)
  const [inviteForm, setInviteForm] = useState(emptyInviteForm)
  const [taskQuery, setTaskQuery] = useState('')
  const [taskComment, setTaskComment] = useState('')
  const [comments, setComments] = useState([])

  const token = session?.token
  const selectedTask = useMemo(() => tasks.find(task => task.id === selectedTaskId) || null, [tasks, selectedTaskId])
  const teamOptions = team.map(member => ({ value: member.user_id || member.id, label: member.name, role: member.role }))
  const filteredTasks = useMemo(
    () => tasks.filter(task => `${task.title} ${task.project_name || ''} ${task.assigned_name || ''}`.toLowerCase().includes(taskQuery.toLowerCase())),
    [tasks, taskQuery]
  )
  const taskStatusCounts = useMemo(
    () => ['Todo', 'In Progress', 'Review', 'Completed'].map(status => ({ status, count: tasks.filter(task => task.status === status).length })),
    [tasks]
  )

  async function loadWorkspace(currentToken) {
    const [dashboardData, projectsData, tasksData, teamData] = await Promise.all([
      request('/dashboard', {}, currentToken),
      request('/projects', {}, currentToken),
      request('/tasks?limit=100', {}, currentToken),
      request('/team', {}, currentToken),
    ])
    setDashboard(dashboardData)
    setProjects(projectsData.data || [])
    setTasks(tasksData.data || [])
    setTeam(teamData.data || [])
    const recent = dashboardData.recentProjects || []
    setNotifications(
      recent.map(project => ({
        id: project.id,
        title: `${project.name} updated`,
        body: `Progress is ${project.progress}% and status is ${project.status}.`,
        time: 'Recently',
      }))
    )
  }

  async function loginWorkspace(credentials) {
    setBusy(true)
    setError('')
    try {
      const auth = await request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
      const nextSession = { user: auth.user, token: auth.token }
      localStorage.setItem('taskflow-session', JSON.stringify(nextSession))
      setSession(nextSession)
      await loadWorkspace(auth.token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function registerWorkspace(form) {
    setBusy(true)
    setError('')
    try {
      const auth = await request('/auth/register', { method: 'POST', body: JSON.stringify(form) })
      const nextSession = { user: auth.user, token: auth.token }
      localStorage.setItem('taskflow-session', JSON.stringify(nextSession))
      setSession(nextSession)
      await loadWorkspace(auth.token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    if (!token) return
    await loadWorkspace(token)
  }

  useEffect(() => {
    if (!token) return
    refresh().catch(err => setError(err.message))
  }, [token])

  useEffect(() => {
    if (!selectedTaskId || !token) {
      setComments([])
      return
    }
    loadComments(selectedTaskId).catch(err => setError(err.message))
  }, [selectedTaskId, token])

  function logout() {
    localStorage.removeItem('taskflow-session')
    setSession(null)
    setDashboard(null)
    setProjects([])
    setTasks([])
    setTeam([])
    setNotifications([])
    setPage('dashboard')
    setSelectedTaskId(null)
    setProjectModal(null)
    setTaskModal(null)
    setInviteOpen(false)
  }

  function openProjectModal(project = null) {
    setProjectModal(project?.id || 'new')
    setProjectForm(
      project
        ? {
            name: project.name || '',
            description: project.description || '',
            status: project.status || 'Planning',
            priority: project.priority || 'Medium',
            startDate: project.start_date || project.startDate || '',
            dueDate: project.due_date || project.dueDate || '',
          }
        : emptyProjectForm
    )
  }

  function openTaskModal(task = null) {
    setTaskModal(task?.id || 'new')
    setTaskForm(
      task
        ? {
            projectId: task.project_id,
            title: task.title,
            description: task.description || '',
            status: task.status,
            priority: task.priority,
            assignedTo: task.assigned_to || '',
            dueDate: task.due_date || '',
          }
        : { ...emptyTaskForm, projectId: projects[0]?.id || '', assignedTo: team[0]?.user_id || team[0]?.id || '' }
    )
  }

  async function saveProject(event) {
    event.preventDefault()
    try {
      if (projectModal === 'new') {
        await request('/projects', { method: 'POST', body: JSON.stringify(projectForm) }, token)
      } else {
        await request(`/projects/${projectModal}`, { method: 'PUT', body: JSON.stringify(projectForm) }, token)
      }
      setProjectModal(null)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeProject(id) {
    try {
      await request(`/projects/${id}`, { method: 'DELETE' }, token)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function saveTask(event) {
    event.preventDefault()
    try {
      const body = {
        projectId: taskForm.projectId,
        title: taskForm.title,
        description: taskForm.description,
        status: taskForm.status,
        priority: taskForm.priority,
        assignedTo: taskForm.assignedTo || null,
        dueDate: taskForm.dueDate || null,
      }
      if (taskModal === 'new') {
        await request('/tasks', { method: 'POST', body: JSON.stringify(body) }, token)
      } else {
        await request(`/tasks/${taskModal}`, { method: 'PUT', body: JSON.stringify(body) }, token)
      }
      setTaskModal(null)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeTask(id) {
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' }, token)
      setSelectedTaskId(null)
      setTaskModal(null)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function updateTaskStatus(id, status) {
    try {
      await request(`/tasks/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, token)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function addComment(event) {
    event.preventDefault()
    if (!selectedTaskId || !taskComment.trim()) return
    try {
      await request(`/tasks/${selectedTaskId}/comments`, { method: 'POST', body: JSON.stringify({ content: taskComment.trim() }) }, token)
      setTaskComment('')
      await loadComments(selectedTaskId)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function loadComments(taskId) {
    const result = await request(`/tasks/${taskId}/comments`, {}, token)
    setComments(result.data || [])
  }

  async function inviteMember(event) {
    event.preventDefault()
    try {
      await request('/team/invite', { method: 'POST', body: JSON.stringify(inviteForm) }, token)
      setInviteOpen(false)
      setInviteForm(emptyInviteForm)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function changeRole(id, role) {
    try {
      await request(`/team/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }, token)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeMember(id) {
    try {
      await request(`/team/${id}`, { method: 'DELETE' }, token)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  function saveSettings(event) {
    event.preventDefault()
    localStorage.setItem('taskflow-settings', JSON.stringify(settings))
  }

  if (!session) {
    return <AuthScreen onLogin={loginWorkspace} onRegister={registerWorkspace} busy={busy} error={error} />
  }

  const stats = dashboard?.stats || {}
  const titleMap = {
    dashboard: `Welcome back, ${session.user.name?.split(' ')[0] || 'there'}`,
    projects: 'Project workspace',
    tasks: 'Task board',
    team: 'Team directory',
    notifications: 'Notifications',
    settings: 'Settings',
  }
  const subtitleMap = {
    dashboard: 'Track projects, tasks, and team progress in one place.',
    projects: 'Inspect the project list and keep delivery moving.',
    tasks: 'Move work between statuses and scan the current workload.',
    team: 'See who is in the workspace and what they are carrying.',
    notifications: 'Review recent activity and assignment updates.',
    settings: 'Workspace and API details for the local TaskFlow build.',
  }

  const pageContent = {
    dashboard: (
      <>
        <section className="stats-grid">
          <StatCard label="Total Projects" value={stats.total_projects ?? 0} hint={`${stats.active_projects ?? 0} active`} />
          <StatCard label="Total Tasks" value={stats.total_tasks ?? 0} hint={`${stats.completed_tasks ?? 0} completed`} />
          <StatCard label="Overdue" value={stats.overdue_tasks ?? 0} hint="Needs attention" />
          <StatCard label="Team Members" value={team.length} hint="Workspace users" />
        </section>

        <section className="workspace-grid">
          <div className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">Recent Projects</p>
                <h2>Project health</h2>
              </div>
              <button className="primary" type="button" onClick={() => openProjectModal()}>
                <Plus size={16} /> Project
              </button>
            </div>
            <div className="project-list">
              {projects.map(project => (
                <article className="project-row" key={project.id}>
                  <div>
                    <strong>{project.name}</strong>
                    <span>
                      <CalendarDays size={14} /> Due {project.due_date || project.dueDate || 'No date'}
                    </span>
                  </div>
                  <StatusBadge value={project.status} />
                  <div className="progress">
                    <span style={{ width: `${project.progress || 0}%` }} />
                  </div>
                  <b>{project.progress || 0}%</b>
                  <div className="row-actions">
                    <button className="ghost-button" type="button" onClick={() => openProjectModal(project)}>Edit</button>
                    <button className="danger-button" type="button" onClick={() => removeProject(project.id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">Team Snapshot</p>
                <h2>Who is carrying work</h2>
              </div>
              <button className="ghost-button" type="button" onClick={() => setPage('team')}>
                <Users size={16} /> Team
              </button>
            </div>
            <div className="stack-list">
              {team.map(member => (
                <article className="stack-row" key={member.id}>
                  <div>
                    <strong>{member.name}</strong>
                    <span>{member.email}</span>
                  </div>
                  <StatusBadge value={member.role} />
                  <b>{member.taskCount || 0} tasks</b>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="board-section">
          <div className="panel-head board-head">
            <div>
              <p className="eyebrow">Task Board</p>
              <h2>Kanban workflow</h2>
            </div>
            <div className="toolbar-actions">
              <button className="ghost-button" type="button" onClick={() => openTaskModal()}>
                <Plus size={16} /> New task
              </button>
              <button className="ghost-button" type="button" onClick={() => setPage('tasks')}>
                <PanelLeft size={16} /> Full board
              </button>
            </div>
          </div>

          <div className="kanban">
            {['Todo', 'In Progress', 'Review', 'Completed'].map(column => (
              <section className="kanban-column" key={column}>
                <header>
                  <span>{column}</span>
                  <b>{taskStatusCounts.find(item => item.status === column)?.count || 0}</b>
                </header>
                {tasks.filter(task => task.status === column).slice(0, 3).map(task => (
                  <article className="task-card" key={task.id} onClick={() => setSelectedTaskId(task.id)}>
                    <div className="task-title">
                      {task.status === 'Completed' ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                      <strong>{task.title}</strong>
                    </div>
                    <p>{task.project_name || 'Project'}</p>
                    <div className="task-meta">
                      <span>{task.assigned_name || 'Unassigned'}</span>
                      <StatusBadge value={task.priority} />
                    </div>
                  </article>
                ))}
              </section>
            ))}
          </div>

          <div className="panel-footnote">
            <MessageSquareText size={16} />
            <span>{notifications.length} notifications waiting in the inbox.</span>
          </div>
        </section>
      </>
    ),
    projects: (
      <section className="board-section">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Projects</p>
            <h2>All project records</h2>
          </div>
          <button className="primary" type="button" onClick={() => openProjectModal()}>
            <Plus size={16} /> New project
          </button>
        </div>
        <div className="table-list">
          {projects.map(project => (
            <article className="table-row" key={project.id}>
              <div>
                <strong>{project.name}</strong>
                <span>Due {project.due_date || project.dueDate || 'No date'}</span>
              </div>
              <StatusBadge value={project.status} />
              <StatusBadge value={project.priority} />
              <b>{project.progress || 0}%</b>
              <div className="row-actions">
                <button className="ghost-button" type="button" onClick={() => openProjectModal(project)}>Edit</button>
                <button className="danger-button" type="button" onClick={() => removeProject(project.id)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    ),
    tasks: (
      <section className="board-section">
        <div className="panel-head board-head">
          <div>
            <p className="eyebrow">Tasks</p>
            <h2>Kanban board</h2>
          </div>
          <div className="toolbar-actions">
            <button className="ghost-button" type="button" onClick={() => openTaskModal()}>
              <Plus size={16} /> New task
            </button>
            <label className="search">
              <Search size={16} />
              <input value={taskQuery} onChange={event => setTaskQuery(event.target.value)} placeholder="Search tasks" />
            </label>
          </div>
        </div>

        <div className="kanban">
          {['Todo', 'In Progress', 'Review', 'Completed'].map(column => (
            <section className="kanban-column" key={column}>
              <header>
                <span>{column}</span>
                <b>{filteredTasks.filter(task => task.status === column).length}</b>
              </header>
              {filteredTasks.filter(task => task.status === column).map(task => (
                <article className="task-card" key={task.id} onClick={() => setSelectedTaskId(task.id)}>
                  <div className="task-title">
                    {task.status === 'Completed' ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    <strong>{task.title}</strong>
                  </div>
                  <p>{task.project_name || 'Project'}</p>
                  <div className="task-meta">
                    <span>{task.assigned_name || 'Unassigned'}</span>
                    <StatusBadge value={task.priority} />
                  </div>
                  <select
                    value={task.status}
                    onClick={event => event.stopPropagation()}
                    onChange={event => updateTaskStatus(task.id, event.target.value)}
                  >
                    {['Todo', 'In Progress', 'Review', 'Completed'].map(status => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          ))}
        </div>
      </section>
    ),
    team: (
      <section className="board-section">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Team</p>
            <h2>Workspace members</h2>
          </div>
          <button className="primary" type="button" onClick={() => setInviteOpen(true)}>
            <Plus size={16} /> Invite member
          </button>
        </div>
        <div className="stack-list">
          {team.map(member => (
            <article className="stack-row" key={member.id}>
              <div>
                <strong>{member.name}</strong>
                <span>{member.email}</span>
              </div>
              <select value={member.role} onChange={event => changeRole(member.id, event.target.value)}>
                <option value="admin">admin</option>
                <option value="member">member</option>
              </select>
              <b>{member.taskCount || 0} tasks</b>
              <button className="danger-button" type="button" onClick={() => removeMember(member.id)}>
                <Trash2 size={14} /> Remove
              </button>
            </article>
          ))}
        </div>
      </section>
    ),
    notifications: (
      <section className="board-section">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Notifications</p>
            <h2>Recent activity</h2>
          </div>
          <button className="ghost-button" type="button" onClick={() => setNotifications([])}>
            <Clock3 size={16} /> Mark all read
          </button>
        </div>
        <div className="stack-list">
          {notifications.length === 0 ? (
            <article className="empty-state">No notifications right now.</article>
          ) : (
            notifications.map(item => (
              <article className="notification-row" key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                </div>
                <b>{item.time}</b>
              </article>
            ))
          )}
        </div>
      </section>
    ),
    settings: (
      <section className="board-section">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Settings</p>
            <h2>Workspace preferences</h2>
          </div>
        </div>
        <form className="stack-form settings-form" onSubmit={saveSettings}>
          <label>
            Workspace name
            <input value={settings.workspaceName} onChange={event => setSettings({ ...settings, workspaceName: event.target.value })} />
          </label>
          <label>
            Theme accent
            <input value={settings.accent} onChange={event => setSettings({ ...settings, accent: event.target.value })} />
          </label>
          <label>
            API URL
            <input value={API} readOnly />
          </label>
          <button className="primary" type="submit">
            <Settings size={16} /> Save settings
          </button>
        </form>
        <div className="settings-grid">
          <article className="setting-card">
            <strong>Database</strong>
            <p>taskflow on localhost:5433</p>
            <span>Check rows in pgAdmin or psql.</span>
          </article>
          <article className="setting-card">
            <strong>Auth</strong>
            <p>JWT + email login</p>
            <span>Use your workspace account to sign in.</span>
          </article>
          <article className="setting-card">
            <strong>Swagger</strong>
            <p>/api-docs</p>
            <span>Browse the REST endpoints in the browser.</span>
          </article>
        </div>
      </section>
    ),
  }

  const currentPage = pages.find(item => item.id === page)?.label || 'Dashboard'

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} />
      <main className="main">
        <PageHeader
          page={currentPage}
          title={titleMap[page]}
          subtitle={subtitleMap[page]}
          action={
            <button className="icon-button" type="button" aria-label="Sign out" onClick={logout}>
              <LogOut size={18} />
            </button>
          }
        />
        {error && <p className="error">{error}</p>}
        {pageContent[page]}
      </main>

      {projectModal && (
        <Modal title={projectModal === 'new' ? 'Create project' : 'Edit project'} onClose={() => setProjectModal(null)}>
          <form className="stack-form" onSubmit={saveProject}>
            <input value={projectForm.name} onChange={event => setProjectForm({ ...projectForm, name: event.target.value })} placeholder="Project name" />
            <textarea value={projectForm.description} onChange={event => setProjectForm({ ...projectForm, description: event.target.value })} placeholder="Description" rows="4" />
            <select value={projectForm.status} onChange={event => setProjectForm({ ...projectForm, status: event.target.value })}>
              {['Planning', 'Active', 'On Hold', 'Completed', 'Archived'].map(status => <option key={status}>{status}</option>)}
            </select>
            <select value={projectForm.priority} onChange={event => setProjectForm({ ...projectForm, priority: event.target.value })}>
              {['Low', 'Medium', 'High', 'Urgent'].map(priority => <option key={priority}>{priority}</option>)}
            </select>
            <input type="date" value={projectForm.startDate} onChange={event => setProjectForm({ ...projectForm, startDate: event.target.value })} />
            <input type="date" value={projectForm.dueDate} onChange={event => setProjectForm({ ...projectForm, dueDate: event.target.value })} />
            <button className="primary" type="submit">Save project</button>
          </form>
        </Modal>
      )}

      {taskModal && (
        <Modal title={taskModal === 'new' ? 'Create task' : 'Edit task'} onClose={() => setTaskModal(null)}>
          <form className="stack-form" onSubmit={saveTask}>
            <select value={taskForm.projectId} onChange={event => setTaskForm({ ...taskForm, projectId: event.target.value })}>
              <option value="">Select project</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            <input value={taskForm.title} onChange={event => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="Task title" />
            <textarea value={taskForm.description} onChange={event => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Description" rows="4" />
            <select value={taskForm.status} onChange={event => setTaskForm({ ...taskForm, status: event.target.value })}>
              {['Todo', 'In Progress', 'Review', 'Completed'].map(status => <option key={status}>{status}</option>)}
            </select>
            <select value={taskForm.priority} onChange={event => setTaskForm({ ...taskForm, priority: event.target.value })}>
              {['Low', 'Medium', 'High', 'Urgent'].map(priority => <option key={priority}>{priority}</option>)}
            </select>
            <select value={taskForm.assignedTo} onChange={event => setTaskForm({ ...taskForm, assignedTo: event.target.value })}>
              <option value="">Unassigned</option>
              {teamOptions.map(member => (
                <option key={member.value} value={member.value}>
                  {member.label}
                </option>
              ))}
            </select>
            <input type="date" value={taskForm.dueDate} onChange={event => setTaskForm({ ...taskForm, dueDate: event.target.value })} />
            <button className="primary" type="submit">Save task</button>
          </form>
        </Modal>
      )}

      {selectedTask && (
        <Modal title={selectedTask.title} onClose={() => setSelectedTaskId(null)}>
          <div className="task-detail">
            <div className="detail-grid">
              <div>
                <span>Project</span>
                <strong>{selectedTask.project_name || 'Project'}</strong>
              </div>
              <div>
                <span>Status</span>
                <StatusBadge value={selectedTask.status} />
              </div>
              <div>
                <span>Priority</span>
                <StatusBadge value={selectedTask.priority} />
              </div>
              <div>
                <span>Assigned</span>
                <strong>{selectedTask.assigned_name || 'Unassigned'}</strong>
              </div>
            </div>
            <p className="page-note">{selectedTask.description || 'No description'}</p>
            <div className="comment-list">
              <strong>Comments</strong>
              {comments.length === 0 ? (
                <p className="empty-state">No comments yet.</p>
              ) : (
                comments.map(comment => (
                  <article className="comment-row" key={comment.id}>
                    <div>
                      <strong>{comment.user_name}</strong>
                      <span>{comment.content}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
            <div className="toolbar-actions">
              <button className="ghost-button" type="button" onClick={() => openTaskModal(selectedTask)}>
                Edit
              </button>
              <button className="danger-button" type="button" onClick={() => removeTask(selectedTask.id)}>
                <Trash2 size={14} /> Delete
              </button>
            </div>
            <form className="stack-form" onSubmit={addComment}>
              <input value={taskComment} onChange={event => setTaskComment(event.target.value)} placeholder="Add a comment" />
              <button className="primary" type="submit">Comment</button>
            </form>
          </div>
        </Modal>
      )}

      {inviteOpen && (
        <Modal title="Invite member" onClose={() => setInviteOpen(false)}>
          <form className="stack-form" onSubmit={inviteMember}>
            <input value={inviteForm.name} onChange={event => setInviteForm({ ...inviteForm, name: event.target.value })} placeholder="Name" />
            <input value={inviteForm.email} onChange={event => setInviteForm({ ...inviteForm, email: event.target.value })} placeholder="Email" />
            <button className="primary" type="submit">Invite member</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
