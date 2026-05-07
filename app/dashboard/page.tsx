'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import {
  Plus, LogOut, Trash2, Pencil, Check, X,
  Calendar, Flag, ChevronDown, Circle, CheckCircle2,
  Loader2, ClipboardList
} from 'lucide-react';

type Priority = 'LOW' | 'MEDIUM' | 'HIGH';

interface Todo {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  dueDate?: string;
  createdAt: string;
}

interface TodoFormData {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
}

const PRIORITY_CONFIG = {
  LOW:    { label: 'Low',    color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  MEDIUM: { label: 'Medium', color: '#facc15', bg: 'rgba(250,204,21,0.12)' },
  HIGH:   { label: 'High',   color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
};

const EMPTY_FORM: TodoFormData = { title: '', description: '', priority: 'MEDIUM', dueDate: '' };

export default function DashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [todos, setTodos]           = useState<Todo[]>([]);
  const [loadingTodos, setLoading]  = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [editTodo, setEditTodo]     = useState<Todo | null>(null);
  const [form, setForm]             = useState<TodoFormData>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filter, setFilter]         = useState<'ALL' | 'ACTIVE' | 'DONE'>('ALL');

  /* ── redirect if not logged in ── */
  useEffect(() => {
  if (authLoading) return; // wait for firebase
  if (!user) router.push('/login');
  }, [user, authLoading, router]);

  /* ── helpers ── */
  const getToken = useCallback(async () => {
    if (!user) throw new Error('Not authenticated');
    return user.getIdToken();
  }, [user]);

  const authHeader = useCallback(async () => {
    const token = await getToken();
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  }, [getToken]);

  /* ── fetch todos ── */
  const fetchTodos = useCallback(async () => {
    try {
      const headers = await authHeader();
      const res = await fetch('/api/todos', { headers });
      if (!res.ok) throw new Error('Failed to fetch todos');
      setTodos(await res.json());
    } catch {
      toast.error('Could not load your todos');
    } finally {
      setLoading(false);
    }
  }, [authHeader]);

  useEffect(() => { if (user) fetchTodos(); }, [user, fetchTodos]);

  /* ── open modal ── */
  const openAdd  = () => { setEditTodo(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (todo: Todo) => {
    setEditTodo(todo);
    setForm({
      title: todo.title,
      description: todo.description ?? '',
      priority: todo.priority,
      dueDate: todo.dueDate ? todo.dueDate.slice(0, 10) : '',
    });
    setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditTodo(null); setForm(EMPTY_FORM); };

  /* ── submit (add / edit) ── */
  const handleSubmit = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setSubmitting(true);
    try {
      const headers = await authHeader();
      const body = JSON.stringify({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        priority: form.priority,
        dueDate: form.dueDate || undefined,
      });

      const res = editTodo
        ? await fetch(`/api/todos/${editTodo.id}`, { method: 'PATCH', headers, body })
        : await fetch('/api/todos',                 { method: 'POST',  headers, body });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? 'Something went wrong');
      }

      toast.success(editTodo ? 'Todo updated!' : 'Todo added!');
      closeModal();
      fetchTodos();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  /* ── toggle complete ── */
  const toggleTodo = async (todo: Todo) => {
    try {
      const headers = await authHeader();
      const res = await fetch(`/api/todos/${todo.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ completed: !todo.completed }),
      });
      if (!res.ok) throw new Error();
      setTodos(prev => prev.map(t => t.id === todo.id ? { ...t, completed: !t.completed } : t));
    } catch {
      toast.error('Failed to update todo');
    }
  };

  /* ── delete ── */
  const deleteTodo = async (id: string) => {
    setDeletingId(id);
    try {
      const headers = await authHeader();
      const res = await fetch(`/api/todos/${id}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error();
      toast.success('Todo deleted');
      setTodos(prev => prev.filter(t => t.id !== id));
    } catch {
      toast.error('Failed to delete todo');
    } finally {
      setDeletingId(null);
    }
  };

  /* ── logout ── */
  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  /* ── filtered todos ── */
  const filtered = todos.filter(t =>
    filter === 'ALL'    ? true :
    filter === 'ACTIVE' ? !t.completed :
    t.completed
  );

  const stats = {
    total:  todos.length,
    done:   todos.filter(t => t.completed).length,
    active: todos.filter(t => !t.completed).length,
  };

  if (authLoading) return (
    <div style={styles.center}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: '#a78bfa' }} />
    </div>
  );

  return (
    <>
      <style>{css}</style>
      <Toaster position="top-right" toastOptions={{ style: { background: '#1e1b2e', color: '#e2e8f0', border: '1px solid #2d2a4a' } }} />

      <div style={styles.page}>
        {/* ── Header ── */}
        <header style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.logo}>✦ Taskflow</div>
            <span style={styles.greeting}>
              Hey, {user?.displayName?.split(' ')[0] ?? user?.email?.split('@')[0]} 👋
            </span>
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn} className="icon-btn">
            <LogOut size={16} /> Logout
          </button>
        </header>

        <main style={styles.main}>
          {/* ── Stats ── */}
          <div style={styles.statsRow}>
            {[
              { label: 'Total',     value: stats.total,  color: '#a78bfa' },
              { label: 'Active',    value: stats.active, color: '#60a5fa' },
              { label: 'Completed', value: stats.done,   color: '#4ade80' },
            ].map(s => (
              <div key={s.label} style={styles.statCard} className="stat-card">
                <span style={{ ...styles.statNum, color: s.color }}>{s.value}</span>
                <span style={styles.statLabel}>{s.label}</span>
              </div>
            ))}
          </div>

          {/* ── Toolbar ── */}
          <div style={styles.toolbar}>
            <div style={styles.filterGroup}>
              {(['ALL', 'ACTIVE', 'DONE'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{ ...styles.filterBtn, ...(filter === f ? styles.filterActive : {}) }}
                >
                  {f}
                </button>
              ))}
            </div>
            <button onClick={openAdd} style={styles.addBtn} className="add-btn">
              <Plus size={18} /> New Todo
            </button>
          </div>

          {/* ── Todo List ── */}
          {loadingTodos ? (
            <div style={styles.center}>
              <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: '#a78bfa' }} />
            </div>
          ) : filtered.length === 0 ? (
            <div style={styles.empty}>
              <ClipboardList size={48} style={{ color: '#4a4570', marginBottom: 12 }} />
              <p style={{ color: '#6b6894', fontSize: 15 }}>
                {filter === 'ALL' ? 'No todos yet — add one!' :
                 filter === 'ACTIVE' ? 'No active todos' : 'Nothing completed yet'}
              </p>
            </div>
          ) : (
            <ul style={styles.list}>
              {filtered.map((todo, i) => (
                <li
                  key={todo.id}
                  style={{ ...styles.todoCard, animationDelay: `${i * 40}ms` }}
                  className="todo-card"
                >
                  {/* Complete toggle */}
                  <button onClick={() => toggleTodo(todo)} style={styles.checkBtn} className="icon-btn">
                    {todo.completed
                      ? <CheckCircle2 size={22} style={{ color: '#4ade80' }} />
                      : <Circle      size={22} style={{ color: '#4a4570' }} />}
                  </button>

                  {/* Content */}
                  <div style={styles.todoContent}>
                    <span style={{ ...styles.todoTitle, ...(todo.completed ? styles.strikethrough : {}) }}>
                      {todo.title}
                    </span>
                    {todo.description && (
                      <span style={styles.todoDesc}>{todo.description}</span>
                    )}
                    <div style={styles.todeMeta}>
                      <span style={{ ...styles.priorityBadge, color: PRIORITY_CONFIG[todo.priority].color, background: PRIORITY_CONFIG[todo.priority].bg }}>
                        <Flag size={10} /> {PRIORITY_CONFIG[todo.priority].label}
                      </span>
                      {todo.dueDate && (
                        <span style={styles.dueBadge}>
                          <Calendar size={10} /> {new Date(todo.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={styles.actions}>
                    <button onClick={() => openEdit(todo)} style={styles.editBtn} className="icon-btn">
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => deleteTodo(todo.id)}
                      style={styles.deleteBtn}
                      className="icon-btn"
                      disabled={deletingId === todo.id}
                    >
                      {deletingId === todo.id
                        ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                        : <Trash2 size={15} />}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>

      {/* ── Modal ── */}
      {showModal && (
        <div style={styles.overlay} onClick={e => e.target === e.currentTarget && closeModal()}>
          <div style={styles.modal} className="modal-enter">
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>{editTodo ? 'Edit Todo' : 'New Todo'}</h2>
              <button onClick={closeModal} style={styles.closeBtn} className="icon-btn">
                <X size={18} />
              </button>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Title *</label>
              <input
                style={styles.input}
                className="form-input"
                placeholder="What needs to be done?"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                autoFocus
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Description</label>
              <textarea
                style={{ ...styles.input, ...styles.textarea }}
                className="form-input"
                placeholder="Add some details... (optional)"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3}
              />
            </div>

            <div style={styles.row2}>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Priority</label>
                <div style={styles.selectWrap}>
                  <select
                    style={styles.select}
                    className="form-input"
                    value={form.priority}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                  <ChevronDown size={14} style={styles.chevron} />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Due Date</label>
                <input
                  type="date"
                  style={styles.input}
                  className="form-input"
                  value={form.dueDate}
                  onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                />
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button onClick={closeModal} style={styles.cancelBtn} className="icon-btn">
                Cancel
              </button>
              <button onClick={handleSubmit} style={styles.submitBtn} className="submit-btn" disabled={submitting}>
                {submitting
                  ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  : <><Check size={16} /> {editTodo ? 'Save Changes' : 'Add Todo'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ─────────────────────────────────────────
   Styles
───────────────────────────────────────── */
const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#0f0d1a',
    fontFamily: "'DM Sans', sans-serif",
    color: '#e2e8f0',
  },
  center: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    minHeight: '60vh',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '18px 32px',
    borderBottom: '1px solid #1e1b2e',
    background: 'rgba(15,13,26,0.95)',
    backdropFilter: 'blur(12px)',
    position: 'sticky', top: 0, zIndex: 10,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 20 },
  logo: { fontSize: 20, fontWeight: 700, color: '#a78bfa', letterSpacing: '-0.5px' },
  greeting: { fontSize: 14, color: '#6b6894' },
  logoutBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 8,
    background: 'transparent', border: '1px solid #2d2a4a',
    color: '#9ca3af', fontSize: 13, cursor: 'pointer',
  },
  main: { maxWidth: 720, margin: '0 auto', padding: '32px 20px' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 28 },
  statCard: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    padding: '20px 12px', borderRadius: 12,
    background: '#13111f', border: '1px solid #1e1b2e',
  },
  statNum:   { fontSize: 32, fontWeight: 700, lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#6b6894', marginTop: 6, textTransform: 'uppercase', letterSpacing: '0.08em' },
  toolbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  filterGroup: { display: 'flex', gap: 4, background: '#13111f', padding: 4, borderRadius: 10, border: '1px solid #1e1b2e' },
  filterBtn: {
    padding: '6px 14px', borderRadius: 7, border: 'none',
    background: 'transparent', color: '#6b6894', fontSize: 12,
    fontWeight: 600, cursor: 'pointer', letterSpacing: '0.05em',
  },
  filterActive: { background: '#1e1b2e', color: '#a78bfa' },
  addBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '9px 18px', borderRadius: 10, border: 'none',
    background: '#7c3aed', color: '#fff',
    fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
  list: { listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 },
  todoCard: {
    display: 'flex', alignItems: 'flex-start', gap: 14,
    padding: '16px 18px', borderRadius: 12,
    background: '#13111f', border: '1px solid #1e1b2e',
    animation: 'fadeUp 0.3s ease both',
  },
  checkBtn: { background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginTop: 1, flexShrink: 0 },
  todoContent: { flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 },
  todoTitle: { fontSize: 15, fontWeight: 500, color: '#e2e8f0', wordBreak: 'break-word' },
  strikethrough: { textDecoration: 'line-through', color: '#4a4570' },
  todoDesc: { fontSize: 13, color: '#6b6894', wordBreak: 'break-word' },
  todeMeta: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  priorityBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    fontSize: 11, fontWeight: 600, padding: '3px 8px',
    borderRadius: 20, letterSpacing: '0.04em',
  },
  dueBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    fontSize: 11, color: '#6b6894', padding: '3px 8px',
    borderRadius: 20, background: 'rgba(107,104,148,0.12)',
  },
  actions: { display: 'flex', gap: 4, flexShrink: 0 },
  editBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#6b6894', padding: 6, borderRadius: 7,
  },
  deleteBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#6b6894', padding: 6, borderRadius: 7,
  },
  empty: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', padding: '80px 20px',
  },
  // Modal
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(4px)', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    zIndex: 100, padding: 20,
  },
  modal: {
    background: '#13111f', border: '1px solid #2d2a4a',
    borderRadius: 16, padding: 28, width: '100%', maxWidth: 480,
    display: 'flex', flexDirection: 'column', gap: 18,
  },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 18, fontWeight: 700, color: '#e2e8f0', margin: 0 },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#6b6894', padding: 4 },
  fieldGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: '#6b6894', textTransform: 'uppercase', letterSpacing: '0.07em' },
  input: {
    background: '#0f0d1a', border: '1px solid #2d2a4a',
    borderRadius: 8, padding: '10px 12px',
    color: '#e2e8f0', fontSize: 14, outline: 'none',
    fontFamily: "'DM Sans', sans-serif", width: '100%', boxSizing: 'border-box' as const,
  },
  textarea: { resize: 'vertical' as const, minHeight: 80 },
  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  selectWrap: { position: 'relative' },
  select: {
    background: '#0f0d1a', border: '1px solid #2d2a4a',
    borderRadius: 8, padding: '10px 32px 10px 12px',
    color: '#e2e8f0', fontSize: 14, outline: 'none',
    appearance: 'none' as const, width: '100%', cursor: 'pointer',
    fontFamily: "'DM Sans', sans-serif",
  },
  chevron: { position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#6b6894', pointerEvents: 'none' as const },
  modalFooter: { display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 },
  cancelBtn: {
    padding: '9px 18px', borderRadius: 9, border: '1px solid #2d2a4a',
    background: 'transparent', color: '#9ca3af', fontSize: 14, cursor: 'pointer',
  },
  submitBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '9px 20px', borderRadius: 9, border: 'none',
    background: '#7c3aed', color: '#fff', fontSize: 14,
    fontWeight: 600, cursor: 'pointer',
  },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  * { box-sizing: border-box; }

  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes fadeUp  { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes modalIn { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }

  .modal-enter { animation: modalIn 0.2s ease both; }

  .icon-btn:hover   { opacity: 0.75; }
  .add-btn:hover    { background: #6d28d9 !important; transform: translateY(-1px); }
  .submit-btn:hover { background: #6d28d9 !important; }
  .todo-card:hover  { border-color: #2d2a4a !important; }
  .stat-card:hover  { border-color: #2d2a4a !important; }

  .form-input:focus { border-color: #7c3aed !important; }

  @media (max-width: 520px) {
    .row2 { grid-template-columns: 1fr !important; }
  }
`;
