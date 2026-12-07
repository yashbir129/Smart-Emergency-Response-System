import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import {
  createUser,
  closeEmergency,
  fetchEmergencies,
  fetchEmergencyGuidance,
  fetchUsers,
  initializeSession,
  login,
  logout,
  markFalseAlarm,
  predictCrowdRisk,
  rejectResolution,
  register,
  reportEmergency,
  requestResolution,
  resolveEmergency,
  setupAdmin,
  setupRequired as checkSetupRequired,
  verifyEmergency,
} from './services/api'

const roles = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'FACULTY', label: 'Faculty / staff' },
  { value: 'GUARD', label: 'Campus guard' },
  { value: 'SECURITY', label: 'Security verifier' },
  { value: 'ADMIN', label: 'Administrator' },
]

const floorMaps = [
  {
    value: 'Ground Floor',
    image: '/floors/ground-floor.png',
    imageWidth: 576,
    imageHeight: 282,
    rooms: [
      { name: 'Admin Office (G-01)', x: 9, y: 21, width: 9.5, height: 17 },
      { name: 'Admission Cell (G-02)', x: 18.5, y: 21, width: 8.2, height: 17 },
      { name: 'Accounts Office (G-03)', x: 26.7, y: 21, width: 9, height: 17 },
      { name: 'Reading Room (G-05)', x: 47.8, y: 21, width: 8.8, height: 17 },
      { name: 'Visitor Lounge (G-06)', x: 56.6, y: 21, width: 7.5, height: 17 },
      { name: 'Staff Room (G-07)', x: 64.1, y: 21, width: 8.2, height: 17 },
      { name: 'Seminar Hall 1 (G-08)', x: 72.3, y: 21, width: 8.2, height: 17 },
      { name: 'Auditorium (G-09)', x: 9, y: 43, width: 22, height: 28 },
      { name: 'Atrium / Open Courtyard', x: 32, y: 45, width: 23, height: 25 },
      { name: 'Medical Room (G-13)', x: 62, y: 44, width: 10, height: 28 },
      { name: 'Canteen (G-10)', x: 9, y: 74, width: 17, height: 18 },
      { name: 'Reception (G-11)', x: 30, y: 72, width: 14, height: 17 },
      { name: 'Security (G-12)', x: 49, y: 72, width: 12, height: 17 },
      { name: 'Common Lounge', x: 62, y: 74, width: 13, height: 18 },
    ],
  },
  {
    value: 'First Floor',
    image: '/floors/first-floor.png',
    imageWidth: 576,
    imageHeight: 282,
    rooms: [
      { name: 'Lecture Room 101', x: 11, y: 19, width: 10, height: 18 },
      { name: 'Lecture Room 102', x: 21.5, y: 19, width: 10.2, height: 18 },
      { name: 'Lecture Room 103', x: 32, y: 19, width: 10.2, height: 18 },
      { name: 'Lecture Room 104', x: 42.5, y: 19, width: 10.2, height: 18 },
      { name: 'Lecture Room 105', x: 53, y: 19, width: 10.3, height: 18 },
      { name: 'Classroom 114', x: 8, y: 42, width: 10.5, height: 18 },
      { name: 'Classroom 113', x: 8, y: 61, width: 10.5, height: 18 },
      { name: 'Classroom 107', x: 63.5, y: 42, width: 11, height: 18 },
      { name: 'Classroom 106', x: 63.5, y: 61, width: 11, height: 18 },
      { name: 'Classroom 112', x: 8, y: 81, width: 10, height: 17 },
      { name: 'Classroom 111', x: 18, y: 81, width: 10, height: 17 },
      { name: 'Classroom 110', x: 28.5, y: 81, width: 10, height: 17 },
      { name: 'Classroom 109', x: 39, y: 81, width: 10, height: 17 },
      { name: 'Classroom 108', x: 49.5, y: 81, width: 10, height: 17 },
    ],
  },
  {
    value: 'Lower Ground Floor',
    image: '/floors/lower-ground-floor.png',
    imageWidth: 576,
    imageHeight: 201,
    rooms: [
      { name: 'Computer Lab (LG-01)', x: 8, y: 25, width: 12, height: 28 },
      { name: 'Software Lab (LG-02)', x: 20, y: 25, width: 13, height: 28 },
      { name: 'Network Lab (LG-03)', x: 33.5, y: 25, width: 13, height: 28 },
      { name: 'AI & ML Lab (LG-04)', x: 47, y: 25, width: 14, height: 28 },
      { name: 'Data Science Lab (LG-05)', x: 61, y: 25, width: 14, height: 28 },
      { name: 'Electronics Lab (LG-06)', x: 8, y: 61, width: 14, height: 28 },
      { name: 'Electrical Lab (LG-07)', x: 22, y: 61, width: 13, height: 28 },
      { name: 'Physics Lab (LG-08)', x: 47, y: 61, width: 14, height: 28 },
      { name: 'Chemistry Lab (LG-09)', x: 61, y: 61, width: 15, height: 28 },
    ],
  },
  {
    value: 'Second Floor',
    image: '/floors/second-floor.png',
    imageWidth: 576,
    imageHeight: 201,
    rooms: [
      { name: 'HOD Office 201', x: 8, y: 24, width: 11, height: 23 },
      { name: 'Faculty Room 202', x: 19, y: 24, width: 11, height: 23 },
      { name: 'Department Office 203', x: 30, y: 24, width: 11, height: 23 },
      { name: 'Meeting Room 204', x: 41, y: 24, width: 11, height: 23 },
      { name: 'Faculty Room 205', x: 52, y: 24, width: 11, height: 23 },
      { name: 'HOD Office 206', x: 63, y: 24, width: 12, height: 23 },
      { name: 'Staff Room 207', x: 8, y: 51, width: 12, height: 24 },
      { name: 'Conference Room 208', x: 63, y: 51, width: 12, height: 24 },
      { name: 'Classroom 209', x: 8, y: 75, width: 14, height: 17 },
      { name: 'Classroom 210', x: 22, y: 75, width: 14, height: 17 },
      { name: 'Classroom 211', x: 51, y: 75, width: 14, height: 17 },
      { name: 'Classroom 212', x: 65, y: 75, width: 11, height: 17 },
    ],
  },
  {
    value: 'Third Floor',
    image: '/floors/third-floor.png',
    imageWidth: 576,
    imageHeight: 194,
    rooms: [
      { name: 'Seminar Hall 2 (301)', x: 9, y: 24, width: 15, height: 22 },
      { name: 'Seminar Hall 3 (302)', x: 24, y: 24, width: 14, height: 22 },
      { name: 'Training Room (303)', x: 38, y: 24, width: 14, height: 22 },
      { name: 'Language Lab (304)', x: 52, y: 24, width: 14, height: 22 },
      { name: 'Moot Court (305)', x: 66, y: 24, width: 16, height: 22 },
      { name: 'Digital Library (306)', x: 8, y: 51, width: 18, height: 23 },
      { name: 'Research Room (307)', x: 61, y: 51, width: 16, height: 23 },
      { name: 'Classroom 308', x: 8, y: 76, width: 18, height: 18 },
      { name: 'Classroom 309', x: 26, y: 76, width: 14, height: 18 },
      { name: 'Classroom 310', x: 46, y: 76, width: 15, height: 18 },
      { name: 'Classroom 311', x: 61, y: 76, width: 16, height: 18 },
    ],
  },
  {
    value: 'Fourth Floor',
    image: '/floors/fourth-floor.png',
    imageWidth: 576,
    imageHeight: 194,
    rooms: [
      { name: 'Indoor Sports Room', x: 10, y: 24, width: 21, height: 44 },
      { name: 'Gym / Fitness Room', x: 31, y: 25, width: 21, height: 29 },
      { name: 'Yoga / Meditation Room', x: 52, y: 25, width: 22, height: 29 },
      { name: 'Terrace Garden', x: 33, y: 67, width: 38, height: 18 },
      { name: 'Changing Room', x: 63, y: 64, width: 12, height: 25 },
    ],
  },
]

const initialForm = { type: 'FIRE', description: '', severity: 'HIGH' }
const MAP_ZOOM_MIN = 0.5
const MAP_ZOOM_MAX = 3
const MAP_ZOOM_STEP = 0.25
const isOpenAlert = (incident) => ['ACTIVE', 'RESOLUTION_REQUESTED'].includes(incident.status)
const formatDate = (date) => date ? new Date(date).toLocaleString() : '—'
const incidentSymbols = {
  FIRE: '🔥',
  MEDICAL: '✚',
  SECURITY: '⚠',
  EARTHQUAKE: '〰',
  GAS_LEAK: '☣',
  FLOOD: '≋',
  OTHER: '!',
}
function App() {
  const [user, setUser] = useState(null)
  const [setupRequired, setSetupRequired] = useState(false)
  const [booting, setBooting] = useState(true)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'STUDENT' })
  const [authMessage, setAuthMessage] = useState('')
  const [incidents, setIncidents] = useState([])
  const [users, setUsers] = useState([])
  const [status, setStatus] = useState('Connecting to emergency services...')
  const [formData, setFormData] = useState(initialForm)
  const [selectedFloor, setSelectedFloor] = useState('')
  const [mapZoom, setMapZoom] = useState(1)
  const [selectedRoom, setSelectedRoom] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formMessage, setFormMessage] = useState('')
  const [guidance, setGuidance] = useState(null)
  const [guidanceMessage, setGuidanceMessage] = useState('')
  const [resolutionNotes, setResolutionNotes] = useState({})
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '', role: 'SECURITY' })
  const [adminMessage, setAdminMessage] = useState('')
  const [adminError, setAdminError] = useState('')
  const [working, setWorking] = useState({})
  const [crowdForm, setCrowdForm] = useState({
    building: 'School',
    hour: '12',
    students: '100',
    emergency_type: 'FIRE',
  })
  const [crowdPrediction, setCrowdPrediction] = useState(null)
  const [crowdError, setCrowdError] = useState('')
  const [crowdLoading, setCrowdLoading] = useState(false)
  const [selectedSection, setSelectedSection] = useState('overview')
  const selectedFloorMap = floorMaps.find((floor) => floor.value === selectedFloor)

  const loadEmergencies = useCallback(async () => {
    try {
      const data = await fetchEmergencies()
      setIncidents(data)
      setStatus(`Last updated ${new Date().toLocaleTimeString()}`)
    } catch (error) {
      setStatus(error.message || 'Unable to load incidents.')
    }
  }, [])

  const loadUsers = useCallback(async () => {
    if (user?.role !== 'ADMIN') return
    try {
      setUsers(await fetchUsers())
    } catch (error) {
      setAdminError(error.message)
    }
  }, [user])

  useEffect(() => {
    let active = true
    Promise.all([initializeSession(), checkSetupRequired()])
      .then(([sessionUser, isSetupRequired]) => {
        if (!active) return
        setUser(sessionUser)
        setSetupRequired(isSetupRequired)
        setBooting(false)
      })
      .catch((error) => {
        if (!active) return
        setAuthMessage(error.message || 'Unable to connect to the backend.')
        setBooting(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    loadEmergencies()
    const timer = window.setInterval(loadEmergencies, 5000)
    return () => window.clearInterval(timer)
  }, [user, loadEmergencies])

  useEffect(() => {
    if (user?.role === 'ADMIN') loadUsers()
  }, [user, loadUsers])

  const activeIncidents = useMemo(() => incidents.filter(isOpenAlert), [incidents])
  const pendingIncidents = useMemo(() => incidents.filter((item) => item.status === 'REPORTED'), [incidents])
  const pendingResolutions = useMemo(
    () => incidents.filter((item) => item.status === 'RESOLUTION_REQUESTED'),
    [incidents],
  )
  const activeReviewIncidents = useMemo(
    () => incidents.filter((item) => item.status === 'ACTIVE'),
    [incidents],
  )
  const myPendingIncidents = useMemo(
    () => incidents.filter((item) => item.reportedBy === user?.id && item.status === 'REPORTED'),
    [incidents, user],
  )
  const activeSectionTitle = {
    overview: 'Campus safety overview',
    alerts: 'Verified campus alerts',
    mapReport: 'Campus map & report',
    analytics: 'Crowd estimate',
    review: 'Review queue',
    accounts: 'Manage accounts',
  }[selectedSection]

  const handleAuthSubmit = async (event) => {
    event.preventDefault()
    setAuthMessage('')
    try {
      if (setupRequired) {
        await setupAdmin(authForm)
        setSetupRequired(false)
        setAuthMessage('Administrator created. Sign in with the new account.')
        setAuthMode('login')
        return
      }
      if (authMode === 'register') {
        await register(authForm)
        setAuthMessage('Account created. Sign in to continue.')
        setAuthMode('login')
        return
      }
      const signedInUser = await login(authForm)
      setUser(signedInUser)
      setAuthMessage('')
    } catch (error) {
      setAuthMessage(error.message || 'Unable to authenticate.')
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      setUser(null)
      setIncidents([])
      setUsers([])
      setAuthForm({ name: '', email: '', password: '', role: 'STUDENT' })
    }
  }

  const handleReport = async (event) => {
    event.preventDefault()
    if (!selectedFloorMap || !selectedRoom) {
      setFormMessage(selectedFloorMap
        ? 'Select a room on the floor plan before reporting.'
        : 'Select a floor and then a room on its map.')
      return
    }
    setSubmitting(true)
    setFormMessage('Sending report to campus security for verification...')
    try {
      await reportEmergency({ ...formData, building: 'School', floor: selectedFloor, room: selectedRoom })
      setFormMessage('Report sent. It will become a campus-wide alert only after security verifies it.')
      setFormData(initialForm)
      setSelectedRoom('')
      await loadEmergencies()
    } catch (error) {
      setFormMessage(error.message || 'Unable to report the emergency.')
    } finally {
      setSubmitting(false)
    }
  }

  const runAction = async (id, action) => {
    setWorking((current) => ({ ...current, [id]: true }))
    setAdminError('')
    try {
      await action()
      await loadEmergencies()
    } catch (error) {
      setAdminError(error.message || 'The action could not be completed.')
    } finally {
      setWorking((current) => ({ ...current, [id]: false }))
    }
  }

  const handleGuidance = async () => {
    if (!selectedFloorMap || !selectedRoom) {
      setGuidanceMessage('Select a floor and a room on its map first.')
      return
    }
    setGuidanceMessage('')
    try {
      setGuidance(await fetchEmergencyGuidance({
        emergencyType: formData.type,
        severity: formData.severity,
        audience: user.role === 'SECURITY' || user.role === 'GUARD' || user.role === 'ADMIN'
          ? 'GUARD'
          : user.role,
        building: 'School',
        location: `${selectedFloor} - ${selectedRoom}`,
      }))
    } catch (error) {
      setGuidanceMessage(error.message || 'Unable to load guidance.')
    }
  }

  const handleCreateUser = async (event) => {
    event.preventDefault()
    setAdminMessage('')
    setAdminError('')
    try {
      await createUser(adminForm)
      setAdminMessage(`${adminForm.role} account created.`)
      setAdminForm({ name: '', email: '', password: '', role: 'SECURITY' })
      await loadUsers()
    } catch (error) {
      setAdminError(error.message || 'Unable to create account.')
    }
  }

  const handleCrowdPrediction = async (event) => {
    event.preventDefault()
    setCrowdLoading(true)
    setCrowdError('')
    setCrowdPrediction(null)
    try {
      const prediction = await predictCrowdRisk({
        ...crowdForm,
        hour: Number(crowdForm.hour),
        students: Number(crowdForm.students),
      })
      setCrowdPrediction(prediction)
    } catch (error) {
      setCrowdError(error.message || 'Unable to estimate crowd risk.')
    } finally {
      setCrowdLoading(false)
    }
  }

  if (booting) {
    return <main className="auth-shell"><p>Connecting to the emergency response system…</p></main>
  }

  if (!user) {
    return (
      <main className="auth-shell">
        <section className="panel auth-panel">
          <p className="eyebrow">Smart Campus Safety</p>
          <h1>{setupRequired ? 'Set up the administrator' : 'Emergency response sign in'}</h1>
          <p className="auth-description">
            {setupRequired
              ? 'Create the first administrator account. The setup page is disabled after this account is created.'
              : authMode === 'register'
                ? 'Create a student or faculty account. Security and guard accounts are managed by an administrator.'
                : 'Sign in with your account role. Verified incidents and instructions are shown for that role.'}
          </p>
          <form className="report-form" onSubmit={handleAuthSubmit}>
            {(setupRequired || authMode === 'register') && (
              <label>
                Name
                <input required maxLength="100" value={authForm.name}
                  onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} />
              </label>
            )}
            <label>
              Email
              <input required type="email" autoComplete="username" value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} />
            </label>
            <label>
              Password
              <input required type="password" minLength="8" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} />
            </label>
            {(!setupRequired && authMode === 'login') && (
              <label>
                Sign in as
                <select value={authForm.role}
                  onChange={(event) => setAuthForm({ ...authForm, role: event.target.value })}>
                  {roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                </select>
              </label>
            )}
            {!setupRequired && authMode === 'login' && ['SECURITY', 'ADMIN'].includes(authForm.role) && (
              <p className="map-instruction">
              Use the {authForm.role === 'SECURITY' ? 'security' : 'administrator'} account created by your administrator.
              Administrators can create security accounts from the dashboard.
              </p>
            )}
            {authMode === 'register' && !setupRequired && (
              <label>
                Account type
                <select value={authForm.role}
                  onChange={(event) => setAuthForm({ ...authForm, role: event.target.value })}>
                  <option value="STUDENT">Student</option>
                  <option value="FACULTY">Faculty / staff</option>
                </select>
              </label>
            )}
            <button type="submit" className="primary-button">
              {setupRequired ? 'Create administrator' : authMode === 'register' ? 'Create account' : 'Sign in'}
            </button>
          </form>
          {!setupRequired && (
            <button type="button" className="link-button"
              onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthMessage('') }}>
              {authMode === 'login' ? 'Create a student/faculty account' : 'Back to sign in'}
            </button>
          )}
          {authMessage && <p className="form-message" role="alert">{authMessage}</p>}
        </section>
      </main>
    )
  }

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => setSelectedSection('overview')} aria-label="Campus Care home">
          <span className="brand-mark" aria-hidden="true">+</span>
          <span>Campus<span className="brand-accent">Care</span><small>SAFETY CENTER</small></span>
        </button>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          <button type="button" className={`nav-link${selectedSection === 'overview' ? ' active' : ''}`}
            onClick={() => setSelectedSection('overview')} aria-current={selectedSection === 'overview' ? 'page' : undefined}>
            <span aria-hidden="true">⌂</span>Overview</button>
          <button type="button" className={`nav-link${selectedSection === 'alerts' ? ' active' : ''}`}
            onClick={() => setSelectedSection('alerts')} aria-current={selectedSection === 'alerts' ? 'page' : undefined}>
            <span aria-hidden="true">◉</span>Alerts
            {activeIncidents.length > 0 && <b>{activeIncidents.length}</b>}
          </button>
          <button type="button" className={`nav-link${selectedSection === 'mapReport' ? ' active' : ''}`}
            onClick={() => setSelectedSection('mapReport')} aria-current={selectedSection === 'mapReport' ? 'page' : undefined}>
            <span aria-hidden="true">⌖</span>Map &amp; report</button>
          <button type="button" className={`nav-link${selectedSection === 'analytics' ? ' active' : ''}`}
            onClick={() => setSelectedSection('analytics')} aria-current={selectedSection === 'analytics' ? 'page' : undefined}>
            <span aria-hidden="true">⌁</span>Crowd estimate</button>
          {(user.role === 'SECURITY' || user.role === 'ADMIN') && (
            <button type="button" className={`nav-link${selectedSection === 'review' ? ' active' : ''}`}
              onClick={() => setSelectedSection('review')} aria-current={selectedSection === 'review' ? 'page' : undefined}>
              <span aria-hidden="true">▤</span>Review queue
              {pendingIncidents.length > 0 && <b>{pendingIncidents.length}</b>}
            </button>
          )}
          {user.role === 'ADMIN' && (
            <button type="button" className={`nav-link${selectedSection === 'accounts' ? ' active' : ''}`}
              onClick={() => setSelectedSection('accounts')} aria-current={selectedSection === 'accounts' ? 'page' : undefined}>
              <span aria-hidden="true">⚙</span>Manage accounts</button>
          )}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-secure"><span className="secure-dot" />System connected</div>
          <div className="sidebar-user">
            <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
            <span className="sidebar-user-copy"><strong>{user.name}</strong><small>{user.role}</small></span>
            <button type="button" className="signout-icon" aria-label="Sign out" title="Sign out" onClick={handleLogout}>↗</button>
          </div>
        </div>
      </aside>

      <div className="dashboard-main">
        <div className="app-shell">
          <header className="topbar">
            <div>
              <p className="eyebrow">CAMPUS SAFETY CENTER</p>
              <h1>{activeSectionTitle}</h1>
              <p className="signed-in">Welcome back, {user.name.split(' ')[0]} · {status}</p>
            </div>
            <div className="topbar-actions">
              <span className="live-status"><i /> Live system</span>
              <button type="button" className="secondary-button topbar-signout" onClick={handleLogout}>Sign out</button>
            </div>
          </header>

      {selectedSection === 'overview' && <section className="stats-grid" aria-label="Campus safety summary">
        <div className="stat-card critical" id="alerts">
          <span className="stat-icon red" aria-hidden="true">!</span>
          <span>Active alerts</span>
          <strong>{activeIncidents.length}</strong>
          <small>{activeIncidents.length ? 'Requires attention' : 'Campus is all clear'}</small>
        </div>
        {(user.role === 'SECURITY' || user.role === 'ADMIN') && (
          <div className="stat-card">
            <span className="stat-icon blue" aria-hidden="true">⌕</span>
            <span>Reports awaiting verification</span>
            <strong>{pendingIncidents.length}</strong>
            <small>Pending review</small>
          </div>
        )}
        {(user.role === 'SECURITY' || user.role === 'ADMIN') && (
          <div className="stat-card">
            <span className="stat-icon amber" aria-hidden="true">↻</span>
            <span>Resolution requests</span>
            <strong>{pendingResolutions.length}</strong>
            <small>Awaiting decision</small>
          </div>
        )}
        <div className="stat-card">
          <span className="stat-icon green" aria-hidden="true">✓</span>
          <span>Dashboard updates</span>
          <strong className="stat-updated">{status}</strong>
          <small>Refreshes automatically</small>
        </div>
      </section>
      }

      {selectedSection === 'analytics' && <section className="panel crowd-panel" id="analytics">
        <div className="panel-header">
          <div>
            <h2>Crowd-risk estimate</h2>
            <p className="map-instruction">Enter a headcount to run the separate AI-service prototype.</p>
          </div>
        </div>
        <form className="crowd-form" onSubmit={handleCrowdPrediction}>
          <label>Building<input required maxLength="100" value={crowdForm.building}
            onChange={(event) => setCrowdForm({ ...crowdForm, building: event.target.value })} /></label>
          <label>Hour (0–23)<input required type="number" min="0" max="23" value={crowdForm.hour}
            onChange={(event) => setCrowdForm({ ...crowdForm, hour: event.target.value })} /></label>
          <label>People reported<input required type="number" min="0" max="5000" value={crowdForm.students}
            onChange={(event) => setCrowdForm({ ...crowdForm, students: event.target.value })} /></label>
          <label>Emergency type<select value={crowdForm.emergency_type}
            onChange={(event) => setCrowdForm({ ...crowdForm, emergency_type: event.target.value })}>
            {['FIRE', 'MEDICAL', 'SECURITY', 'EARTHQUAKE', 'GAS_LEAK', 'FLOOD', 'OTHER']
              .map((type) => <option key={type}>{type}</option>)}
          </select></label>
          <button type="submit" className="secondary-button" disabled={crowdLoading}>
            {crowdLoading ? 'Estimating…' : 'Estimate crowd risk'}
          </button>
        </form>
        {crowdPrediction && (
          <div className={`crowd-result risk-${crowdPrediction.risk.toLowerCase()}`} role="status">
            <strong>{crowdPrediction.risk} risk · {crowdPrediction.predicted_crowd} people</strong>
            <span>{crowdPrediction.risk_basis}</span>
            <small>{crowdPrediction.warning}</small>
          </div>
        )}
        {crowdError && <p className="form-message error-message" role="alert">{crowdError}</p>}
      </section>
      }

      {selectedSection === 'overview' && activeIncidents.length > 0 && (
        <section className="panel alert-banner" aria-live="polite">
          <span className="alert-symbol" aria-hidden="true">!</span>
          <div>
            <h2>{activeIncidents.length} verified campus alert{activeIncidents.length === 1 ? '' : 's'}</h2>
            <p>Follow the instructions for your role below. This dashboard refreshes automatically.</p>
          </div>
        </section>
      )}

      {selectedSection === 'mapReport' && <main className="content-grid map-report-grid">
        <section className="panel map-panel" id="map">
          <div className="panel-header">
            <div>
              <h2>School Floor Plan</h2>
              <p className="map-instruction">Choose a floor, then select a room to mark the emergency location. Follow responders and approved emergency procedures.</p>
            </div>
            <span className="badge">{selectedRoom || selectedFloorMap?.value || 'Choose a floor'}</span>
          </div>
          <label className="floor-selector">Floor
            <select aria-label="Select campus floor" value={selectedFloor}
              onChange={(event) => {
                setSelectedFloor(event.target.value)
                setMapZoom(1)
                setSelectedRoom('')
                setGuidance(null)
                setGuidanceMessage('')
                setFormMessage('')
              }}>
              <option value="">Choose floor</option>
              {floorMaps.map((floor) => (
                <option key={floor.value} value={floor.value}>{floor.value}</option>
              ))}
            </select>
          </label>
          {selectedFloorMap ? (
            <>
              <div className="map-zoom-controls" role="group" aria-label="Map zoom controls">
                <button type="button" aria-label="Zoom out" title="Zoom out"
                  disabled={mapZoom <= MAP_ZOOM_MIN}
                  onClick={() => setMapZoom((zoom) => Math.max(MAP_ZOOM_MIN, zoom - MAP_ZOOM_STEP))}>
                  −
                </button>
                <output aria-live="polite">{Math.round(mapZoom * 100)}%</output>
                <button type="button" aria-label="Zoom in" title="Zoom in"
                  disabled={mapZoom >= MAP_ZOOM_MAX}
                  onClick={() => setMapZoom((zoom) => Math.min(MAP_ZOOM_MAX, zoom + MAP_ZOOM_STEP))}>
                  +
                </button>
                <span>Scroll to pan · Ctrl/⌘ + scroll to zoom</span>
              </div>
              <div className="campus-map"
                style={{ aspectRatio: `${selectedFloorMap.imageWidth} / ${selectedFloorMap.imageHeight}` }}
                tabIndex={0}
                aria-label={`${selectedFloorMap.value} map. Scroll to pan; use the zoom controls or Control plus scroll to zoom.`}
                onWheel={(event) => {
                  if (!event.ctrlKey && !event.metaKey) return
                  event.preventDefault()
                  setMapZoom((zoom) => Math.min(MAP_ZOOM_MAX, Math.max(
                    MAP_ZOOM_MIN,
                    zoom + (event.deltaY < 0 ? MAP_ZOOM_STEP : -MAP_ZOOM_STEP),
                  )))
                }}>
                <div className="campus-map-canvas"
                  style={{
                    width: `${mapZoom * 100}%`,
                    aspectRatio: `${selectedFloorMap.imageWidth} / ${selectedFloorMap.imageHeight}`,
                  }}>
                    <img className="campus-map-image" src={selectedFloorMap.image}
                      alt={`${selectedFloorMap.value} campus floor plan`} />
                    {selectedFloorMap.rooms.map((room) => {
                      const roomIncidents = incidents.filter((item) => item.floor === selectedFloorMap.value
                        && item.room === room.name
                        && !['RESOLVED', 'FALSE_ALARM'].includes(item.status))
                      return (
                        <button type="button" key={room.name}
                          className={`map-room${selectedRoom === room.name ? ' selected' : ''}`}
                          style={{ left: `${room.x}%`, top: `${room.y}%`, width: `${room.width}%`, height: `${room.height}%` }}
                          aria-label={`${room.name}${roomIncidents.length ? `, ${roomIncidents.length} incident(s)` : ''}`}
                          aria-pressed={selectedRoom === room.name}
                          title={`Select ${room.name}`}
                          onClick={() => {
                            setSelectedRoom(room.name)
                            setGuidance(null)
                            setGuidanceMessage('')
                            setFormMessage('')
                          }}>
                          <span className="map-room-tooltip">{room.name}</span>
                          {roomIncidents.map((incident, index) => (
                            <span key={incident.id}
                              className={`map-alert-marker ${isOpenAlert(incident) ? 'verified' : 'pending'} type-${incident.type.toLowerCase().replaceAll('_', '-')} severity-${incident.severity.toLowerCase()}`}
                              style={{ top: `${3 + index * 29}px` }}
                              title={`${incident.type.replaceAll('_', ' ')} · ${incident.severity} · ${incident.status.replaceAll('_', ' ')}`}
                              aria-hidden="true">
                              {incidentSymbols[incident.type] || incidentSymbols.OTHER}
                            </span>
                          ))}
                        </button>
                      )
                    })}
                </div>
              </div>
            </>
          ) : (
            <div className="campus-map-placeholder" role="status">
              Select a floor to display its map and choose an emergency location.
            </div>
          )}
          {selectedFloorMap && (
            <div className="map-legend">
              {Object.entries(incidentSymbols).map(([type, symbol]) => (
                <span key={type}><i className={`legend-symbol type-${type.toLowerCase().replaceAll('_', '-')}`}>{symbol}</i>{type.replaceAll('_', ' ')}</span>
              ))}
            </div>
          )}
          <p className="selected-location" aria-live="polite">
            {selectedRoom
              ? `Selected location: School → ${selectedFloor} → ${selectedRoom}`
              : selectedFloorMap ? 'Click a room to select a location.' : 'Select a floor to begin.'}
          </p>
        </section>

        <section className="panel report-panel" id="report">
          <div className="panel-header"><h2>Report an emergency</h2></div>
          <form onSubmit={handleReport} className="report-form">
            <label>Emergency type
              <select value={formData.type} onChange={(event) => setFormData({ ...formData, type: event.target.value })}>
                {['FIRE', 'MEDICAL', 'SECURITY', 'EARTHQUAKE', 'GAS_LEAK', 'FLOOD', 'OTHER']
                  .map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label>Severity
              <select value={formData.severity} onChange={(event) => setFormData({ ...formData, severity: event.target.value })}>
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((severity) => <option key={severity}>{severity}</option>)}
              </select>
            </label>
            <label>Description
              <textarea required maxLength="1000" value={formData.description}
                placeholder="Describe what you observed."
                onChange={(event) => setFormData({ ...formData, description: event.target.value })} rows="4" />
            </label>
            <p className="location-note">{selectedRoom
              ? `Location: School → ${selectedFloor} → ${selectedRoom}`
              : 'Select a floor and a room on the map.'}</p>
            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting ? 'Sending report…' : 'Send to security for verification'}
            </button>
            <button type="button" className="secondary-button" onClick={handleGuidance}>
              Preview guidance (not an alert)
            </button>
            {formMessage && <p className="form-message" role="status">{formMessage}</p>}
            {guidanceMessage && <p className="form-message" role="alert">{guidanceMessage}</p>}
          </form>
          {myPendingIncidents.length > 0 && (
            <div className="my-pending-reports">
              <h3>My reports awaiting verification</h3>
              {myPendingIncidents.map((incident) => (
                <IncidentCard key={incident.id} incident={incident} user={user}
                  note={resolutionNotes[incident.id] || ''}
                  setNote={(value) => setResolutionNotes({ ...resolutionNotes, [incident.id]: value })}
                  busy={Boolean(working[incident.id])} runAction={runAction} compact />
              ))}
            </div>
          )}
        </section>
      </main>}

      {selectedSection === 'mapReport' && guidance && (
        <section className="panel guidance-panel">
          <div className="preview-label">PREVIEW ONLY <span>Not sent as an alert</span></div>
          <h2>Guidance preview</h2>
          <p>{guidance.emergencyType} · {guidance.severity} · {guidance.audience} · {guidance.priority}</p>
          <InstructionList guidance={guidance} />
        </section>
      )}

      {selectedSection === 'review' && (user.role === 'SECURITY' || user.role === 'ADMIN') && (
        <section className="panel workflow-panel">
          <div className="panel-header">
            <div>
              <h2>Review queue</h2>
              <p className="map-instruction">Verify reports and review active alerts or resolution requests.</p>
            </div>
          </div>
          {adminError && <p className="form-message error-message" role="alert">{adminError}</p>}
          {pendingIncidents.length + activeReviewIncidents.length + pendingResolutions.length === 0
            ? <p className="empty-state">Nothing needs review.</p>
            : <div className="review-groups">
              {[
                {
                  title: 'Reports to verify',
                  note: 'Not visible as campus alerts until verified.',
                  incidents: pendingIncidents,
                },
                {
                  title: 'Resolution requests',
                  note: 'Approve to clear the alert, or reject to keep it active.',
                  incidents: pendingResolutions,
                },
                {
                  title: 'Verified alerts',
                  note: 'Live alerts currently visible to campus users.',
                  incidents: activeReviewIncidents,
                },
              ].filter((group) => group.incidents.length > 0).map((group) => (
                <section className="review-group" key={group.title}>
                  <header className="review-group-header">
                    <h3>{group.title}<span>{group.incidents.length}</span></h3>
                    <p>{group.note}</p>
                  </header>
                  <div className="incident-list">
                    {group.incidents.map((incident) => (
                      <IncidentCard key={incident.id} incident={incident} user={user}
                        note={resolutionNotes[incident.id] || ''}
                        setNote={(value) => setResolutionNotes({ ...resolutionNotes, [incident.id]: value })}
                        busy={Boolean(working[incident.id])}
                        runAction={runAction} reviewMode />
                    ))}
                  </div>
                </section>
              ))}
            </div>}
        </section>
      )}

      {selectedSection === 'alerts' && user.role === 'GUARD' && (
        <section className="panel workflow-panel">
          <div className="panel-header">
            <div>
              <h2>Response assignments</h2>
              <p className="map-instruction">Use the verified, role-specific response instructions. Submit a resolution request only after the situation is handled.</p>
            </div>
          </div>
          {adminError && <p className="form-message error-message" role="alert">{adminError}</p>}
          {activeIncidents.length === 0
            ? <p className="empty-state">No verified active incidents.</p>
            : activeIncidents.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} user={user}
                note={resolutionNotes[incident.id] || ''}
                setNote={(value) => setResolutionNotes({ ...resolutionNotes, [incident.id]: value })}
                busy={Boolean(working[incident.id])}
                runAction={runAction} />
            ))}
        </section>
      )}

      {selectedSection === 'alerts' && user.role !== 'GUARD' && (
      <section className="panel incidents-panel" id="incidents">
        <div className="panel-header">
          <div><h2>{user.role === 'STUDENT' || user.role === 'FACULTY' ? 'Campus alerts and my reports' : 'Incident history'}</h2>
            <p className="map-instruction">{status}</p>
          </div>
        </div>
        {activeIncidents.length === 0
          ? <p className="empty-state">No verified active alerts.</p>
          : <div className="incident-list">
            {activeIncidents.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} user={user}
                note={resolutionNotes[incident.id] || ''}
                setNote={(value) => setResolutionNotes({ ...resolutionNotes, [incident.id]: value })}
                busy={Boolean(working[incident.id])}
                runAction={runAction} compact />
            ))}
          </div>}
      </section>
      )}

      {selectedSection === 'review' && (user.role === 'SECURITY' || user.role === 'ADMIN') && (
      <section className="panel incidents-panel" id="incidents">
        <div className="panel-header">
          <div><h2>Incident history</h2><p className="map-instruction">{status}</p></div>
        </div>
        {incidents.length === 0
          ? <p className="empty-state">No incidents are visible to your account.</p>
          : <div className="incident-list">
            {incidents.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} user={user}
                note={resolutionNotes[incident.id] || ''}
                setNote={(value) => setResolutionNotes({ ...resolutionNotes, [incident.id]: value })}
                busy={Boolean(working[incident.id])} runAction={runAction} compact hideInstructions />
            ))}
          </div>}
      </section>
      )}

      {selectedSection === 'accounts' && user.role === 'ADMIN' && (
        <section className="panel admin-panel" id="accounts">
          <h2>Manage accounts</h2>
          <form className="admin-create-form" onSubmit={handleCreateUser}>
            <label>Name<input required maxLength="100" value={adminForm.name}
              onChange={(event) => setAdminForm({ ...adminForm, name: event.target.value })} /></label>
            <label>Email<input required type="email" value={adminForm.email}
              onChange={(event) => setAdminForm({ ...adminForm, email: event.target.value })} /></label>
            <label>Temporary password<input required type="password" minLength="8" value={adminForm.password}
              onChange={(event) => setAdminForm({ ...adminForm, password: event.target.value })} /></label>
            <label>Role<select value={adminForm.role}
              onChange={(event) => setAdminForm({ ...adminForm, role: event.target.value })}>
              {roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select></label>
            <button className="primary-button" type="submit">Create account</button>
          </form>
          {adminMessage && <p className="form-message" role="status">{adminMessage}</p>}
          {adminError && <p className="form-message error-message" role="alert">{adminError}</p>}
          <ul className="user-list">{users.map((account) => (
            <li key={account.id}><span>{account.name} <small>{account.email}</small></span><strong>{account.role}</strong></li>
          ))}</ul>
        </section>
      )}
        </div>
      </div>
    </div>
  )
}

function IncidentCard({
  incident,
  user,
  note,
  setNote,
  busy,
  runAction,
  compact = false,
  reviewMode = false,
  hideInstructions = false,
}) {
  const canVerify = user.role === 'SECURITY' || user.role === 'ADMIN'
  const canRequestResolution = user.role === 'GUARD' || user.role === 'ADMIN'
  const active = isOpenAlert(incident)
  const showActions = !compact && (
    (canVerify && incident.status === 'REPORTED')
    || (canVerify && incident.status === 'ACTIVE')
    || (canVerify && incident.status === 'RESOLUTION_REQUESTED')
    || (canRequestResolution && incident.status === 'ACTIVE')
  )
  const isReporter = incident.reportedBy === user.id
  const instructionAudience = user.role === 'SECURITY' || user.role === 'ADMIN'
    ? 'security / guard'
    : user.role.toLowerCase()

  return (
    <article className={`incident-card ${active ? 'incident-active' : ''}`}>
      <div className="incident-main">
        <div className="incident-summary">
          <span className="incident-type">{incident.type} · {incident.severity}</span>
          <h3>{incident.description}</h3>
          <p className="incident-location">
            {incident.building || 'School'} → {incident.floor ? `${incident.floor} → ` : ''}{incident.room} · {formatDate(incident.createdAt)}
          </p>
          <div className={`status-pill status-${incident.status.toLowerCase().replaceAll('_', '-')}`}>{incident.status.replaceAll('_', ' ')}</div>
          {isReporter && incident.status === 'REPORTED' && <p className="map-instruction">Your report is waiting for security verification.</p>}
          {!isReporter && incident.status === 'REPORTED' && <p className="map-instruction">Reported and awaiting security verification. This is not yet a campus-wide alert.</p>}
          {incident.status === 'RESOLUTION_REQUESTED' && (
            <p className="resolution-note"><strong>Guard’s resolution request:</strong> {incident.resolutionNote}</p>
          )}
        </div>
        {active && !hideInstructions && (reviewMode
          ? <details className="role-instructions review-instructions">
            <summary>Live alert instructions · {instructionAudience}</summary>
            <InstructionList guidance={incident.guidance} />
          </details>
          : <div className="role-instructions">
            <h4>Live alert instructions · {instructionAudience}</h4>
            <InstructionList guidance={incident.guidance} />
          </div>)}
        {showActions && (
          <div className="workflow-actions">
            {incident.status === 'REPORTED' && canVerify && (
              <button type="button" className="primary-button" disabled={busy}
                onClick={() => runAction(incident.id, () => verifyEmergency(incident.id))}>
                Verify and alert campus
              </button>
            )}
            {canVerify && ['REPORTED', 'ACTIVE', 'RESOLUTION_REQUESTED'].includes(incident.status) && (
              <button type="button" className="danger-button" disabled={busy}
                onClick={() => runAction(incident.id, () => markFalseAlarm(incident.id))}>
                {incident.status === 'REPORTED' ? 'Mark false alarm' : 'Withdraw alert as false alarm'}
              </button>
            )}
            {incident.status === 'ACTIVE' && canVerify && <>
              <label>Resolution details
                <textarea required maxLength="1000" value={note} onChange={(event) => setNote(event.target.value)}
                  placeholder="Explain why the incident is resolved and the area is safe." rows="2" />
              </label>
              <button type="button" className="primary-button" disabled={busy || !note.trim()}
                onClick={() => runAction(incident.id, () => closeEmergency(incident.id, note))}>
                Close as resolved and clear alert
              </button>
            </>}
            {incident.status === 'ACTIVE' && canRequestResolution && <>
              <label>Resolution details
                <textarea required maxLength="1000" value={note} onChange={(event) => setNote(event.target.value)}
                  placeholder="Describe the response and why the incident is resolved." rows="2" />
              </label>
              <button type="button" className="secondary-button" disabled={busy || !note.trim()}
                onClick={() => runAction(incident.id, () => requestResolution(incident.id, note))}>
                Submit resolution for security verification
              </button>
            </>}
            {incident.status === 'RESOLUTION_REQUESTED' && canVerify && <>
              <button type="button" className="primary-button" disabled={busy}
                onClick={() => runAction(incident.id, () => resolveEmergency(incident.id))}>
                Verify resolution and clear alert
              </button>
              <label>Reason if keeping the alert active
                <textarea value={note} maxLength="1000" onChange={(event) => setNote(event.target.value)}
                  placeholder="Explain what remains unresolved." rows="2" />
              </label>
              <button type="button" className="danger-button" disabled={busy || !note.trim()}
                onClick={() => runAction(incident.id, () => rejectResolution(incident.id, note))}>
                Reject request; keep alert active
              </button>
            </>}
          </div>
        )}
      </div>
      {!compact && incident.history?.length > 0 && (
        <details className="incident-history">
          <summary>Response history ({incident.history.length} updates)</summary>
          <ol>{incident.history.map((item, index) => (
            <li key={`${item.createdAt}-${index}`}>
              <strong>{item.status.replaceAll('_', ' ')} · {item.actorRole}</strong>
              <span>{item.message}</span>
              <time>{formatDate(item.createdAt)}</time>
            </li>
          ))}</ol>
        </details>
      )}
    </article>
  )
}

function InstructionList({ guidance }) {
  if (!guidance) return null
  return (
    <>
      <p className="guidance-message">{guidance.message}</p>
      <ol className="guidance-instructions">
        {guidance.instructions.map((instruction, index) => <li key={`${index}-${instruction}`}>{instruction}</li>)}
      </ol>
      {guidance.evacuationRoute && (
        <div className="route-card">
          <strong>Modeled route to {guidance.evacuationRoute.exit}</strong>
          <span>{guidance.evacuationRoute.distanceMeters} m estimated · {guidance.evacuationRoute.steps.join(' → ')}</span>
        </div>
      )}
      <p className="route-unavailable">{guidance.pickupGuidance}</p>
    </>
  )
}

export default App
