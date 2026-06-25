import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

// ========== TYPES ==========

export type ViewType = 'dashboard' | 'projects' | 'tasks' | 'agents' | 'chat' | 'calendar' | 'notes' | 'analytics' | 'deploy' | 'settings';

export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';
export type AgentStatus = 'idle' | 'working' | 'paused' | 'error';

export type DeployStatus = 'idle' | 'uploading' | 'analyzing' | 'building' | 'fixing' | 'deploying' | 'deployed' | 'failed';

export interface DeployFile {
  path: string;
  name: string;
  content: string;
  size: number;
  type: string;
  hasError: boolean;
  errors: DeployError[];
  fixed: boolean;
}

export interface DeployError {
  id: string;
  file: string;
  line: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
  rule?: string;
  fixable: boolean;
  fixSuggestion?: string;
  fixed: boolean;
}

export interface DeployProject {
  id: string;
  name: string;
  status: DeployStatus;
  files: DeployFile[];
  errors: DeployError[];
  logs: DeployLog[];
  url?: string;
  createdAt: string;
  framework?: string;
  buildOutput?: string;
  totalSize: number;
  fixedCount: number;
  deployedAt?: string;
}

export interface DeployLog {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'ai';
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  projectId: string;
  assignedAgentId?: string;
  tags: string[];
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  subtasks: { id: string; title: string; done: boolean }[];
  comments: { id: string; author: string; text: string; timestamp: string }[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  createdAt: string;
  archived: boolean;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  avatar: string;
  status: AgentStatus;
  capabilities: string[];
  tasksCompleted: number;
  efficiency: number;
  description: string;
  logs: { id: string; message: string; timestamp: string; type: 'info' | 'success' | 'warning' | 'error' }[];
}

export interface ChatMessage {
  id: string;
  agentId: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  projectId?: string;
  color: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  duration?: number;
  color: string;
  projectId?: string;
  description?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  timestamp: string;
}

// ========== STORE ==========

interface AppState {
  // Navigation
  currentView: ViewType;
  sidebarCollapsed: boolean;
  setView: (view: ViewType) => void;
  toggleSidebar: () => void;

  // Theme
  darkMode: boolean;
  toggleDarkMode: () => void;

  // Projects
  projects: Project[];
  selectedProjectId: string | null;
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'archived'>) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  selectProject: (id: string | null) => void;

  // Tasks
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'subtasks' | 'comments'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addComment: (taskId: string, author: string, text: string) => void;

  // Agents
  agents: Agent[];
  selectedAgentId: string | null;
  selectAgent: (id: string | null) => void;
  updateAgent: (id: string, updates: Partial<Agent>) => void;
  addAgentLog: (agentId: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
  runAgent: (agentId: string, taskId?: string) => void;
  stopAgent: (agentId: string) => void;

  // Chat
  chatMessages: ChatMessage[];
  activeChatAgentId: string | null;
  setActiveChatAgent: (id: string) => void;
  sendMessage: (content: string) => void;

  // Notes
  notes: Note[];
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  // Calendar
  calendarEvents: CalendarEvent[];
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;

  // Notifications
  notifications: Notification[];
  addNotification: (notif: Omit<Notification, 'id' | 'read' | 'timestamp'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // Search
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Modal
  modalOpen: string | null;
  setModalOpen: (modal: string | null) => void;

  // Deploy
  deployProjects: DeployProject[];
  activeDeployId: string | null;
  setActiveDeployId: (id: string | null) => void;
  createDeployProject: (name: string) => string;
  updateDeployProject: (id: string, updates: Partial<DeployProject>) => void;
  addDeployLog: (projectId: string, message: string, type: DeployLog['type']) => void;
  addDeployFiles: (projectId: string, files: DeployFile[]) => void;
  setDeployErrors: (projectId: string, errors: DeployError[]) => void;
  fixDeployError: (projectId: string, errorId: string) => void;
  fixAllDeployErrors: (projectId: string) => void;
  deleteDeployProject: (id: string) => void;
}

export const PROJECT_COLORS = ['#4c6ef5', '#20c997', '#ff6b6b', '#ffd43b', '#845ef7', '#ff922b', '#339af0', '#51cf66'];
export const NOTE_COLORS = ['#fff3bf', '#d3f9d8', '#d0ebff', '#ffe3e3', '#e5dbff', '#fff4e6'];

// Seed data - Leere Arrays für sauberen Start
const seedProjects: Project[] = [];

const seedTasks: Task[] = [];

const seedAgents: Agent[] = [
  { id: 'a1', name: 'Nova', role: 'Frontend Engineer', avatar: '🎨', status: 'working', capabilities: ['React', 'TypeScript', 'CSS', 'UI/UX Design', 'Accessibility'], tasksCompleted: 47, efficiency: 94, description: 'Spezialisiert auf moderne Frontend-Architektur und Design-Systeme. Erstellt pixel-perfekte UIs mit optimaler Performance.', logs: [{ id: 'l1', message: 'Landing Page Wireframes generiert', timestamp: '2025-12-24T09:00:00Z', type: 'success' }, { id: 'l2', message: 'Arbeite an Hero-Section Mockup', timestamp: '2025-12-24T10:30:00Z', type: 'info' }] },
  { id: 'a2', name: 'Cipher', role: 'Security Specialist', avatar: '🔐', status: 'idle', capabilities: ['OAuth2', 'JWT', 'Encryption', 'Penetration Testing', 'Security Audits'], tasksCompleted: 31, efficiency: 97, description: 'Experte für Cybersecurity und sichere Authentifizierungssysteme. Führt automatisierte Sicherheitsaudits durch.', logs: [{ id: 'l3', message: 'JWT Implementation abgeschlossen', timestamp: '2025-12-23T16:00:00Z', type: 'success' }, { id: 'l4', message: 'Security Audit gestartet', timestamp: '2025-12-24T08:00:00Z', type: 'info' }] },
  { id: 'a3', name: 'Synapse', role: 'AI/ML Engineer', avatar: '🧠', status: 'working', capabilities: ['PyTorch', 'TensorFlow', 'NLP', 'Computer Vision', 'Prompt Engineering'], tasksCompleted: 28, efficiency: 91, description: 'KI-Spezialist für Machine Learning und Natural Language Processing. Optimiert Modelle und Prompts für maximale Genauigkeit.', logs: [{ id: 'l5', message: 'GPT-4 API erfolgreich verbunden', timestamp: '2025-12-24T07:00:00Z', type: 'success' }, { id: 'l6', message: 'Prompt-Templates werden optimiert', timestamp: '2025-12-24T11:00:00Z', type: 'info' }] },
  { id: 'a4', name: 'Forge', role: 'Backend Architect', avatar: '⚙️', status: 'idle', capabilities: ['Node.js', 'Python', 'PostgreSQL', 'Redis', 'Microservices'], tasksCompleted: 52, efficiency: 96, description: 'Backend-Architekt für skalierbare Systeme. Entwirft robuste APIs und Datenbankschemas.', logs: [{ id: 'l7', message: 'DB-Schema Migration erfolgreich', timestamp: '2025-12-20T14:00:00Z', type: 'success' }] },
  { id: 'a5', name: 'Flux', role: 'DevOps Engineer', avatar: '🚀', status: 'working', capabilities: ['Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'Monitoring'], tasksCompleted: 39, efficiency: 93, description: 'DevOps-Experte für Cloud-Infrastruktur und automatisierte Deployments. Sorgt für reibungslose CI/CD Pipelines.', logs: [{ id: 'l8', message: 'Kafka Cluster wird konfiguriert', timestamp: '2025-12-24T06:00:00Z', type: 'info' }, { id: 'l9', message: 'Docker Images gebaut', timestamp: '2025-12-24T08:30:00Z', type: 'success' }] },
  { id: 'a6', name: 'Echo', role: 'QA & Testing', avatar: '🔍', status: 'paused', capabilities: ['Selenium', 'Jest', 'Cypress', 'Load Testing', 'Bug Tracking'], tasksCompleted: 63, efficiency: 98, description: 'Qualitätssicherung und automatisierte Tests. Findet Bugs bevor sie in Produktion gehen.', logs: [{ id: 'l10', message: 'Testlauf pausiert – warte auf Build', timestamp: '2025-12-24T10:00:00Z', type: 'warning' }] },
];

const seedNotes: Note[] = [];

const seedEvents: CalendarEvent[] = [];

const seedNotifications: Notification[] = [];

const seedChat: ChatMessage[] = [];

export const useAppStore = create<AppState>((set, get) => ({
  // Navigation
  currentView: 'dashboard',
  sidebarCollapsed: false,
  setView: (view) => set({ currentView: view }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  // Theme
  darkMode: false,
  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),

  // Projects
  projects: seedProjects,
  selectedProjectId: null,
  addProject: (project) => set((s) => ({
    projects: [...s.projects, { ...project, id: uuidv4(), createdAt: new Date().toISOString(), archived: false }]
  })),
  updateProject: (id, updates) => set((s) => ({
    projects: s.projects.map((p) => p.id === id ? { ...p, ...updates } : p)
  })),
  deleteProject: (id) => set((s) => ({
    projects: s.projects.filter((p) => p.id !== id),
    tasks: s.tasks.filter((t) => t.projectId !== id)
  })),
  selectProject: (id) => set({ selectedProjectId: id }),

  // Tasks
  tasks: seedTasks,
  addTask: (task) => set((s) => ({
    tasks: [...s.tasks, { ...task, id: uuidv4(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), subtasks: [], comments: [] }]
  })),
  updateTask: (id, updates) => set((s) => ({
    tasks: s.tasks.map((t) => t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t)
  })),
  deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
  addSubtask: (taskId, title) => set((s) => ({
    tasks: s.tasks.map((t) => t.id === taskId ? { ...t, subtasks: [...t.subtasks, { id: uuidv4(), title, done: false }] } : t)
  })),
  toggleSubtask: (taskId, subtaskId) => set((s) => ({
    tasks: s.tasks.map((t) => t.id === taskId ? { ...t, subtasks: t.subtasks.map((st) => st.id === subtaskId ? { ...st, done: !st.done } : st) } : t)
  })),
  addComment: (taskId, author, text) => set((s) => ({
    tasks: s.tasks.map((t) => t.id === taskId ? { ...t, comments: [...t.comments, { id: uuidv4(), author, text, timestamp: new Date().toISOString() }] } : t)
  })),

  // Agents
  agents: seedAgents,
  selectedAgentId: null,
  selectAgent: (id) => set({ selectedAgentId: id }),
  updateAgent: (id, updates) => set((s) => ({
    agents: s.agents.map((a) => a.id === id ? { ...a, ...updates } : a)
  })),
  addAgentLog: (agentId, message, type) => set((s) => ({
    agents: s.agents.map((a) => a.id === agentId ? { ...a, logs: [...a.logs, { id: uuidv4(), message, timestamp: new Date().toISOString(), type }] } : a)
  })),
  runAgent: (agentId, taskId) => {
    set((s) => ({
      agents: s.agents.map((a) => a.id === agentId ? { ...a, status: 'working' as AgentStatus } : a)
    }));
    get().addAgentLog(agentId, taskId ? `Gestartet für Task: ${taskId}` : 'Agent gestartet', 'info');
    get().addNotification({ title: 'Agent gestartet', message: `${get().agents.find(a => a.id === agentId)?.name} arbeitet jetzt.`, type: 'info' });
  },
  stopAgent: (agentId) => {
    set((s) => ({
      agents: s.agents.map((a) => a.id === agentId ? { ...a, status: 'idle' as AgentStatus } : a)
    }));
    get().addAgentLog(agentId, 'Agent gestoppt', 'warning');
  },

  // Chat
  chatMessages: seedChat,
  activeChatAgentId: 'a1',
  setActiveChatAgent: (id) => set({ activeChatAgentId: id }),
  sendMessage: (content) => {
    const agentId = get().activeChatAgentId;
    if (!agentId) return;
    const agent = get().agents.find((a) => a.id === agentId);
    if (!agent) return;

    const userMsg: ChatMessage = { id: uuidv4(), agentId, role: 'user', content, timestamp: new Date().toISOString() };
    set((s) => ({ chatMessages: [...s.chatMessages, userMsg] }));

    setTimeout(() => {
      const responses = [
        `Verstanden! Ich analysiere das und gebe dir gleich eine detaillierte Antwort. 📋`,
        `Gute Frage! Basierend auf meiner Analyse würde ich folgenden Ansatz empfehlen: Wir sollten das iterativ angehen und zuerst einen Prototyp erstellen. 🔧`,
        `Ich habe das überprüft. Alles sieht gut aus! Ich kümmere mich darum und halte dich auf dem Laufenden. ✅`,
        `Das ist ein interessanter Punkt. Lass mich die Optionen evaluieren und die beste Lösung finden. Ich schätze, das dauert etwa 2-3 Stunden. ⏱️`,
        `Perfekt, ich starte sofort damit! Die technische Umsetzung ist machbar und ich werde die Best Practices berücksichtigen. 🚀`,
      ];
      const agentMsg: ChatMessage = {
        id: uuidv4(),
        agentId,
        role: 'agent',
        content: responses[Math.floor(Math.random() * responses.length)],
        timestamp: new Date().toISOString()
      };
      set((s) => ({ chatMessages: [...s.chatMessages, agentMsg] }));
    }, 1200);
  },

  // Notes
  notes: seedNotes,
  addNote: (note) => set((s) => ({
    notes: [...s.notes, { ...note, id: uuidv4(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]
  })),
  updateNote: (id, updates) => set((s) => ({
    notes: s.notes.map((n) => n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n)
  })),
  deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

  // Calendar
  calendarEvents: seedEvents,
  addEvent: (event) => set((s) => ({
    calendarEvents: [...s.calendarEvents, { ...event, id: uuidv4() }]
  })),
  updateEvent: (id, updates) => set((s) => ({
    calendarEvents: s.calendarEvents.map((e) => e.id === id ? { ...e, ...updates } : e)
  })),
  deleteEvent: (id) => set((s) => ({ calendarEvents: s.calendarEvents.filter((e) => e.id !== id) })),

  // Notifications
  notifications: seedNotifications,
  addNotification: (notif) => set((s) => ({
    notifications: [{ ...notif, id: uuidv4(), read: false, timestamp: new Date().toISOString() }, ...s.notifications]
  })),
  markNotificationRead: (id) => set((s) => ({
    notifications: s.notifications.map((n) => n.id === id ? { ...n, read: true } : n)
  })),
  clearNotifications: () => set({ notifications: [] }),

  // Search
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),

  // Modal
  modalOpen: null,
  setModalOpen: (modal) => set({ modalOpen: modal }),

  // Deploy
  deployProjects: [],
  activeDeployId: null,
  setActiveDeployId: (id) => set({ activeDeployId: id }),
  createDeployProject: (name) => {
    const id = uuidv4();
    set((s) => ({
      deployProjects: [...s.deployProjects, {
        id, name, status: 'idle', files: [], errors: [], logs: [],
        createdAt: new Date().toISOString(), totalSize: 0, fixedCount: 0,
      }],
      activeDeployId: id,
    }));
    return id;
  },
  updateDeployProject: (id, updates) => set((s) => ({
    deployProjects: s.deployProjects.map(p => p.id === id ? { ...p, ...updates } : p)
  })),
  addDeployLog: (projectId, message, type) => set((s) => ({
    deployProjects: s.deployProjects.map(p => p.id === projectId ? {
      ...p, logs: [...p.logs, { id: uuidv4(), message, timestamp: new Date().toISOString(), type }]
    } : p)
  })),
  addDeployFiles: (projectId, files) => set((s) => ({
    deployProjects: s.deployProjects.map(p => p.id === projectId ? {
      ...p, files: [...p.files, ...files], totalSize: p.totalSize + files.reduce((a, f) => a + f.size, 0)
    } : p)
  })),
  setDeployErrors: (projectId, errors) => set((s) => ({
    deployProjects: s.deployProjects.map(p => p.id === projectId ? {
      ...p,
      errors,
      files: p.files.map(f => ({
        ...f,
        hasError: errors.some(e => e.file === f.path),
        errors: errors.filter(e => e.file === f.path),
      }))
    } : p)
  })),
  fixDeployError: (projectId, errorId) => set((s) => ({
    deployProjects: s.deployProjects.map(p => {
      if (p.id !== projectId) return p;
      const updatedErrors = p.errors.map(e => e.id === errorId ? { ...e, fixed: true } : e);
      return {
        ...p,
        errors: updatedErrors,
        fixedCount: updatedErrors.filter(e => e.fixed).length,
        files: p.files.map(f => ({
          ...f,
          errors: f.errors.map(e => e.id === errorId ? { ...e, fixed: true } : e),
          hasError: f.errors.some(e => e.id !== errorId && !e.fixed),
          fixed: f.errors.every(e => e.id === errorId || e.fixed),
        })),
      };
    })
  })),
  fixAllDeployErrors: (projectId) => set((s) => ({
    deployProjects: s.deployProjects.map(p => {
      if (p.id !== projectId) return p;
      const updatedErrors = p.errors.map(e => e.fixable ? { ...e, fixed: true } : e);
      return {
        ...p,
        errors: updatedErrors,
        fixedCount: updatedErrors.filter(e => e.fixed).length,
        files: p.files.map(f => ({
          ...f,
          errors: f.errors.map(e => e.fixable ? { ...e, fixed: true } : e),
          hasError: f.errors.some(e => !e.fixable && !e.fixed),
          fixed: f.errors.every(e => e.fixable || e.fixed),
        })),
      };
    })
  })),
  deleteDeployProject: (id) => set((s) => ({
    deployProjects: s.deployProjects.filter(p => p.id !== id),
    activeDeployId: s.activeDeployId === id ? null : s.activeDeployId,
  })),
}));
