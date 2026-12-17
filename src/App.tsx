import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  LogOut,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { createClient } from '@supabase/supabase-js'
import './App.css'

type Role = 'manager' | 'employee'

type Employee = {
  id: string
  name: string
  role: string
  email: string
  initials: string
  color: string
}

type Review = {
  id: string
  employee_id: string
  output_quality: number
  attendance: number
  teamwork: number
  comment: string
  created_at: string
}

type DemoUser = {
  email: string
  password: string
  role: Role
  employeeId?: string
}

const employeeColors = ['#dbeafe', '#ede9fe', '#dcfce7', '#fee2e2', '#fef3c7', '#cffafe', '#e0e7ff', '#fce7f3']

const defaultEmployees: Employee[] = [
  { id: 'emp-001', name: 'Aarav Mehta', role: 'Operations Analyst', email: 'aarav.mehta@crystalgroup.com', initials: 'AM', color: employeeColors[0] },
  { id: 'emp-002', name: 'Priya Sharma', role: 'Product Designer', email: 'priya.sharma@crystalgroup.com', initials: 'PS', color: employeeColors[1] },
  { id: 'emp-003', name: 'Rohan Kapoor', role: 'Frontend Engineer', email: 'rohan.kapoor@crystalgroup.com', initials: 'RK', color: employeeColors[2] },
  { id: 'emp-004', name: 'Sneha Nair', role: 'People Operations', email: 'sneha.nair@crystalgroup.com', initials: 'SN', color: employeeColors[3] },
  { id: 'emp-005', name: 'Kabir Singh', role: 'Sales Executive', email: 'kabir.singh@crystalgroup.com', initials: 'KS', color: employeeColors[4] },
  { id: 'emp-006', name: 'Diya Patel', role: 'Finance Associate', email: 'diya.patel@crystalgroup.com', initials: 'DP', color: employeeColors[5] },
  { id: 'emp-007', name: 'Arjun Rao', role: 'Software Engineer', email: 'arjun.rao@crystalgroup.com', initials: 'AR', color: employeeColors[6] },
  { id: 'emp-008', name: 'Maya Iyer', role: 'Marketing Lead', email: 'maya.iyer@crystalgroup.com', initials: 'MI', color: employeeColors[7] },
]

const demoReviews: Review[] = [
  { id: '1', employee_id: 'emp-002', output_quality: 4, attendance: 5, teamwork: 5, comment: 'Priya consistently delivered strong designs and made thoughtful improvements after feedback. Her collaboration with engineering has been excellent.', created_at: '2026-12-12T10:00:00Z' },
  { id: '2', employee_id: 'emp-002', output_quality: 5, attendance: 4, teamwork: 5, comment: 'A strong month overall. The launch experience was polished, and Priya proactively supported teammates throughout delivery.', created_at: '2026-11-10T10:00:00Z' },
  { id: '3', employee_id: 'emp-002', output_quality: 4, attendance: 4, teamwork: 4, comment: 'Good progress on project ownership and clear communication. A continued focus on documentation would add more impact.', created_at: '2026-10-08T10:00:00Z' },
  { id: '4', employee_id: 'emp-003', output_quality: 4, attendance: 5, teamwork: 4, comment: 'Reliable delivery and strong technical judgment.', created_at: '2026-12-11T10:00:00Z' },
  { id: '5', employee_id: 'emp-001', output_quality: 5, attendance: 4, teamwork: 4, comment: 'Excellent reporting quality this month.', created_at: '2026-12-10T10:00:00Z' },
]

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
) as string | undefined
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const scoreLabels = [
  { key: 'output_quality' as const, title: 'Output Quality', hint: 'Quality and accuracy of work' },
  { key: 'attendance' as const, title: 'Attendance', hint: 'Reliability and availability' },
  { key: 'teamwork' as const, title: 'Teamwork', hint: 'Collaboration and support' },
]

function monthName(date: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date))
}

function average(review: Review) {
  return ((review.output_quality + review.attendance + review.teamwork) / 3).toFixed(1)
}

function employeeDemoUsers(employees: Employee[]): DemoUser[] {
  return [
    { email: 'manager@crystalgroup.com', password: 'manager123', role: 'manager' },
    ...employees.map((employee) => ({
      email: employee.email,
      password: 'employee123',
      role: 'employee' as const,
      employeeId: employee.id,
    })),
  ]
}

function presentEmployee(record: Omit<Employee, 'initials' | 'color'>, index: number): Employee {
  const initials = record.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return { ...record, initials, color: employeeColors[index % employeeColors.length] }
}

async function readEmployees(): Promise<Employee[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('employees')
      .select('id, name, role, email')
      .order('name', { ascending: true })
    if (error) throw error
    return (data ?? []).map((record, index) => presentEmployee(record, index))
  }
  const stored = localStorage.getItem('crystal_employees')
  return stored ? JSON.parse(stored) as Employee[] : defaultEmployees
}

async function saveEmployee(employee: Employee): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('employees').insert({
      id: employee.id,
      name: employee.name,
      role: employee.role,
      email: employee.email,
    })
    if (error) throw error
    return
  }
  const stored = localStorage.getItem('crystal_employees')
  const storedEmployees: Employee[] = stored ? JSON.parse(stored) : defaultEmployees
  localStorage.setItem('crystal_employees', JSON.stringify([...storedEmployees, employee]))
}

async function readReviews(): Promise<Review[]> {
  if (supabase) {
    const { data, error } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as Review[]
  }
  const stored = localStorage.getItem('crystal_reviews')
  return stored ? JSON.parse(stored) : demoReviews
}

async function saveReview(review: Review): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('reviews').insert(review)
    if (error) throw error
    return
  }
  const stored = localStorage.getItem('crystal_reviews')
  const reviews: Review[] = stored ? JSON.parse(stored) : demoReviews
  localStorage.setItem('crystal_reviews', JSON.stringify([review, ...reviews]))
}

function App() {
  const [role, setRole] = useState<Role | null>(null)
  const [employees, setEmployees] = useState<Employee[]>(defaultEmployees)
  const [selectedEmployee, setSelectedEmployee] = useState<Employee>(defaultEmployees[1])
  const [employeeProfile, setEmployeeProfile] = useState<Employee>(defaultEmployees[1])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [employeesLoading, setEmployeesLoading] = useState(Boolean(supabase))
  const [employeeLoadError, setEmployeeLoadError] = useState('')
  const [reviews, setReviews] = useState<Review[]>([])
  const [scores, setScores] = useState({ output_quality: 4, attendance: 4, teamwork: 4 })
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [toast, setToast] = useState('')
  const [loadError, setLoadError] = useState('')
  const [showAddEmployee, setShowAddEmployee] = useState(false)
  const [newEmployeeName, setNewEmployeeName] = useState('')
  const [newEmployeeRole, setNewEmployeeRole] = useState('')
  const [newEmployeeEmail, setNewEmployeeEmail] = useState('')
  const [addEmployeeError, setAddEmployeeError] = useState('')
  const [addingEmployee, setAddingEmployee] = useState(false)

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (employeesLoading || employeeLoadError) {
      setLoginError(employeeLoadError || 'Employee accounts are still loading. Please wait.')
      return
    }
    const user = employeeDemoUsers(employees).find((candidate) =>
      candidate.email === email.trim().toLowerCase() && candidate.password === password,
    )
    if (!user) {
      setLoginError('Email or password is incorrect.')
      return
    }

    setLoginError('')
    setRole(user.role)
    if (user.employeeId) {
      const employee = employees.find((candidate) => candidate.id === user.employeeId)
      if (employee) setEmployeeProfile(employee)
    }
  }

  function logout() {
    setRole(null)
    setEmail('')
    setPassword('')
    setLoginError('')
  }

  useEffect(() => {
    let active = true
    readEmployees()
      .then((items) => {
        if (active) {
          if (items.length === 0) throw new Error('No employees are configured')
          setEmployees(items)
          setSelectedEmployee((current) => items.find((item) => item.id === current.id) ?? items[0])
          setEmployeeProfile((current) => items.find((item) => item.id === current.id) ?? items[0])
        }
      })
      .catch((error: unknown) => {
        console.error('Failed to load employees', error)
        if (active) setEmployeeLoadError('Could not load employee accounts. Run the Supabase schema setup and check permissions.')
      })
      .finally(() => {
        if (active) setEmployeesLoading(false)
      })
    readReviews()
      .then((items) => {
        if (active) setReviews(items)
      })
      .catch((error: unknown) => {
        console.error('Failed to load reviews', error)
        if (active) setLoadError('Could not load reviews. Check the Supabase table and connection.')
      })
    return () => { active = false }
  }, [])

  async function addEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = newEmployeeName.trim()
    const title = newEmployeeRole.trim()
    const employeeEmail = newEmployeeEmail.trim().toLowerCase()
    if (!name || !title || !employeeEmail) {
      setAddEmployeeError('Enter the employee name, job title, and email.')
      return
    }
    if (employees.some((employee) => employee.email.toLowerCase() === employeeEmail)) {
      setAddEmployeeError('An employee with this email already exists.')
      return
    }

    const employee = presentEmployee({
      id: crypto.randomUUID(),
      name,
      role: title,
      email: employeeEmail,
    }, employees.length)
    setAddingEmployee(true)
    setAddEmployeeError('')
    try {
      await saveEmployee(employee)
      setEmployees((current) => [...current, employee])
      setSelectedEmployee(employee)
      setShowAddEmployee(false)
      setNewEmployeeName('')
      setNewEmployeeRole('')
      setNewEmployeeEmail('')
      setToast(`Added ${employee.name}. Employee login: ${employee.email} / employee123`)
      window.setTimeout(() => setToast(''), 5000)
    } catch (error) {
      console.error('Failed to add employee', error)
      setAddEmployeeError('Could not add employee. Check the Supabase employees table and permissions.')
    } finally {
      setAddingEmployee(false)
    }
  }

  async function generateComment() {
    setGenerating(true)
    const weakest = scoreLabels.reduce((weakestLabel, item) =>
      scores[item.key] < scores[weakestLabel.key] ? item : weakestLabel,
    )
    const strongest = scoreLabels.reduce((strongestLabel, item) =>
      scores[item.key] > scores[strongestLabel.key] ? item : strongestLabel,
    )

    const employeeName = selectedEmployee.name.trim()
    const fallback = `${employeeName} showed ${scores.output_quality >= 4 ? 'consistent' : 'developing'} output quality this month. ${employeeName}'s ${scores.attendance >= 4 ? 'availability and reliability were strong' : 'attendance and availability could improve'}. ${employeeName} ${scores.teamwork >= 4 ? 'collaborated effectively with the team' : 'could look for more opportunities to support teammates'}. A focused priority for next month is ${weakest.title.toLowerCase()}, while ${strongest.title.toLowerCase()} remains an area of strength.`

    try {
      if (!supabase) {
        setComment(fallback)
        return
      }
      const { data, error } = await supabase.functions.invoke('draft-feedback', { body: { scores } })
      if (error) throw error
      if (typeof data?.draft !== 'string' || !data.draft.trim()) {
        throw new Error('AI function returned an empty draft')
      }
      const aiDraft = data.draft.trim()
      const hasNamePlaceholder = aiDraft.includes('{{EMPLOYEE_NAME}}')
      const usesSecondPerson = /\b(?:you|your|yours|yourself|yourselves|you're|you've|you'll|you'd)\b/i.test(aiDraft)
      if (!hasNamePlaceholder || usesSecondPerson) {
        setComment(fallback)
        setToast('AI wording was outdated, so a name-based fallback was used. Redeploy the draft-feedback function to update AI drafts.')
        window.setTimeout(() => setToast(''), 5000)
        return
      }
      setComment(aiDraft.replaceAll('{{EMPLOYEE_NAME}}', employeeName))
    } catch (error) {
      console.error('Failed to generate AI feedback', error)
      setToast('AI drafting is unavailable. Check the deployed Supabase function.')
      window.setTimeout(() => setToast(''), 3500)
    } finally {
      setGenerating(false)
    }
  }

  async function submitReview() {
    if (!comment.trim()) return
    setSaving(true)
    const review: Review = {
      id: crypto.randomUUID(),
      employee_id: selectedEmployee.id,
      ...scores,
      comment: comment.trim(),
      created_at: new Date().toISOString(),
    }
    try {
      await saveReview(review)
      setReviews((items) => [review, ...items])
      setComment('')
      setToast(`Review submitted for ${selectedEmployee.name}`)
      window.setTimeout(() => setToast(''), 2800)
    } catch (error) {
      console.error('Failed to save review', error)
      setToast('Review was not saved. Check the Supabase table and permissions.')
      window.setTimeout(() => setToast(''), 3500)
    } finally {
      setSaving(false)
    }
  }

  if (!role) {
    return (
      <main className="login-page">
        <section className="login-brand">
          <div className="brand-mark" aria-label="Crystal Group">C</div>
          <span>Crystal Group</span>
        </section>
        <section className="login-card">
          <div>
            <p className="eyebrow">Crystal People</p>
            <h1>Welcome back</h1>
            <p className="login-copy">Sign in with your demo account</p>
          </div>
          <form className="login-form" onSubmit={login}>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => { setEmail(event.target.value); setLoginError('') }}
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => { setPassword(event.target.value); setLoginError('') }}
                autoComplete="current-password"
                required
              />
            </label>
            {loginError && <p className="login-error" role="alert">{loginError}</p>}
            {employeeLoadError && <p className="login-error" role="alert">{employeeLoadError}</p>}
            <button className="login-submit" type="submit" disabled={employeesLoading || Boolean(employeeLoadError)}>
              {employeesLoading ? 'Loading accounts...' : 'Sign in'}
            </button>
          </form>
          <div className="demo-credentials">
            <p><strong>Manager:</strong> manager@crystalgroup.com / manager123</p>
            <p><strong>Employee:</strong> firstname.lastname@crystalgroup.com / employee123</p>
            <p>New employee accounts use the email added by the manager.</p>
          </div>
          <p className="demo-warning">Demo credentials only; this is not production authentication.</p>
        </section>
      </main>
    )
  }

  if (role === 'employee') {
    const employee = employeeProfile
    const ownReviews = reviews.filter((review) => review.employee_id === employee.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
    const latest = ownReviews[0]

    return (
      <main className="app-shell employee-shell">
        <aside className="sidebar">
          <div className="brand-row">
            <div className="brand-mark small">C</div>
            <strong>Crystal People</strong>
          </div>
          <nav>
            <button className="nav-item active"><span className="nav-dot" /> My performance</button>
          </nav>
          <button className="profile-row" onClick={logout}>
            <span className="avatar" style={{ background: employee.color }}>{employee.initials}</span>
            <span><strong>{employee.name}</strong><small>Employee</small></span>
            <LogOut size={17} />
          </button>
        </aside>
        <section className="main-content employee-content">
          <header className="content-header">
            <button className="back-button" onClick={logout}><ArrowLeft size={18} /> Sign out</button>
            <p className="header-date">December 2026</p>
          </header>
          <div className="employee-heading">
            <div>
              <p className="eyebrow">My performance</p>
              <h1>Good afternoon, {employee.name.split(' ')[0]}</h1>
            </div>
            {latest && (
              <div className="latest-score">
                <span>Latest overall score</span>
                <strong>{average(latest)} <small>/ 5</small></strong>
              </div>
            )}
          </div>
          {loadError && <p className="error-banner" role="alert">{loadError}</p>}

          {latest && (
            <section className="latest-card">
              <div className="latest-card-top">
                <div>
                  <span className="status-pill"><span /> Latest review</span>
                  <h2>{monthName(latest.created_at)}</h2>
                </div>
                <div className="overall-ring" style={{ '--score': `${Number(average(latest)) * 20}%` } as CSSProperties}>
                  <strong>{average(latest)}</strong>
                  <span>Overall</span>
                </div>
              </div>
              <div className="score-grid employee-score-grid">
                {scoreLabels.map((item) => (
                  <div className="employee-score" key={item.key}>
                    <span>{item.title}</span>
                    <strong>{latest[item.key]}<small>/5</small></strong>
                  </div>
                ))}
              </div>
              <blockquote>{latest.comment}</blockquote>
              <p className="manager-signoff">— Rajiv Khanna, Engineering Manager</p>
            </section>
          )}

          <section className="timeline-section">
            <div className="section-heading">
              <h2>Review history</h2>
              <span>{ownReviews.length} reviews</span>
            </div>
            <div className="timeline">
              {ownReviews.map((review) => (
                <article className="timeline-item" key={review.id}>
                  <div className="timeline-marker"><Check size={14} /></div>
                  <div className="timeline-card">
                    <div className="timeline-card-head">
                      <div>
                        <h3>{monthName(review.created_at)}</h3>
                        <p>Monthly performance review</p>
                      </div>
                      <div className="timeline-average">{average(review)} <small>/5</small></div>
                    </div>
                    <div className="timeline-scores">
                      {scoreLabels.map((item) => (
                        <span key={item.key}>{item.title}<strong>{review[item.key]}</strong></span>
                      ))}
                    </div>
                    <p className="timeline-comment">{review.comment}</p>
                  </div>
                </article>
              ))}
              {ownReviews.length === 0 && (
                <p className="empty-history">No reviews have been submitted for {employee.name} yet.</p>
              )}
            </div>
          </section>
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark small">C</div>
          <strong>Crystal People</strong>
        </div>
        <nav>
          <button className="nav-item active"><span className="nav-dot" /> Score reviews</button>
        </nav>
        <button className="profile-row" onClick={logout}>
          <span className="avatar manager-avatar">RK</span>
          <span><strong>Rajiv Khanna</strong><small>Manager</small></span>
          <LogOut size={17} />
        </button>
      </aside>

      <section className="main-content">
        <header className="content-header">
          <div className="breadcrumb"><span>People</span><b>/</b><strong>Monthly review</strong></div>
          <button className="back-button" onClick={logout}><ArrowLeft size={18} /> Sign out</button>
        </header>
        <div className="manager-heading">
          <div>
            <p className="eyebrow">December 2026</p>
            <h1>Monthly performance review</h1>
          </div>
          <div className="manager-heading-actions">
            <div className="employee-count"><strong>{employees.length}</strong><span>Employees</span></div>
            <button
              className="add-employee-trigger"
              onClick={() => { setShowAddEmployee((visible) => !visible); setAddEmployeeError('') }}
            >
              <UserPlus size={16} /> Add employee
            </button>
          </div>
        </div>
        {employeeLoadError && <p className="error-banner manager-error" role="alert">{employeeLoadError}</p>}
        {loadError && <p className="error-banner manager-error" role="alert">{loadError}</p>}

        {showAddEmployee && (
          <form className="add-employee-form" onSubmit={addEmployee}>
            <label>
              Full name
              <input value={newEmployeeName} onChange={(event) => setNewEmployeeName(event.target.value)} required />
            </label>
            <label>
              Job title
              <input value={newEmployeeRole} onChange={(event) => setNewEmployeeRole(event.target.value)} required />
            </label>
            <label>
              Employee email
              <input
                type="email"
                value={newEmployeeEmail}
                onChange={(event) => setNewEmployeeEmail(event.target.value)}
                required
              />
            </label>
            {addEmployeeError && <p className="add-employee-error" role="alert">{addEmployeeError}</p>}
            <div className="add-employee-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => { setShowAddEmployee(false); setAddEmployeeError('') }}
              >
                Cancel
              </button>
              <button className="submit-button" type="submit" disabled={addingEmployee}>
                {addingEmployee ? 'Adding...' : 'Add employee'}
              </button>
            </div>
          </form>
        )}

        <section className="review-layout">
          <div className="employee-panel">
            <div className="panel-heading">
              <h2>Team members</h2>
              <ChevronDown size={18} />
            </div>
            <div className="employee-list">
              {employees.map((employee) => (
                <button
                  className={`employee-row ${selectedEmployee.id === employee.id ? 'selected' : ''}`}
                  key={employee.id}
                  onClick={() => setSelectedEmployee(employee)}
                >
                  <span className="employee-avatar" style={{ background: employee.color }}>{employee.initials}</span>
                  <span className="employee-info"><strong>{employee.name}</strong><small>{employee.role}</small></span>
                  {selectedEmployee.id === employee.id && <span className="selected-check"><Check size={13} /></span>}
                </button>
              ))}
            </div>
          </div>

          <div className="score-panel">
            <div className="score-panel-head">
              <div className="selected-person">
                <span className="employee-avatar large" style={{ background: selectedEmployee.color }}>{selectedEmployee.initials}</span>
                <div><h2>{selectedEmployee.name}</h2><p>{selectedEmployee.role}</p></div>
              </div>
              <span className="month-badge">December 2026</span>
            </div>

            <div className="dimensions">
              {scoreLabels.map((item) => (
                <div className="dimension" key={item.key}>
                  <div className="dimension-label">
                    <strong>{item.title}</strong>
                    <span>{item.hint}</span>
                  </div>
                  <div className="score-buttons" role="radiogroup" aria-label={item.title}>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        className={scores[item.key] === score ? 'active' : ''}
                        onClick={() => setScores((current) => ({ ...current, [item.key]: score }))}
                        role="radio"
                        aria-checked={scores[item.key] === score}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="comment-section">
              <div className="comment-label">
                <label htmlFor="comment">Manager feedback</label>
                <button onClick={generateComment} disabled={generating}>
                  <Sparkles size={15} />
                  {generating ? 'Drafting...' : 'Draft with AI'}
                </button>
              </div>
              <textarea
                id="comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Write specific, constructive feedback..."
                maxLength={600}
              />
              <div className="comment-footer">
                <span>{comment.length}/600 characters</span>
              </div>
            </div>
            <div className="form-actions">
              <button className="secondary-button" onClick={() => { setScores({ output_quality: 4, attendance: 4, teamwork: 4 }); setComment('') }}>Clear</button>
              <button className="submit-button" onClick={submitReview} disabled={!comment.trim() || saving}>
                {saving ? 'Submitting...' : 'Submit review'}
              </button>
            </div>
          </div>
        </section>
      </section>
      {toast && <div className="toast"><Check size={16} /> {toast}</div>}
    </main>
  )
}

export default App
