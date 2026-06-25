import { useState } from 'react';
import { useAppStore, type TaskStatus, type Priority } from '../store/appStore';
import { cn } from '../utils/cn';
import { Plus, X, MessageSquare, CheckCircle2, Circle } from 'lucide-react';

const statusConfig: Record<TaskStatus, { label: string; color: string; bgColor: string }> = {
  backlog: { label: 'Backlog', color: 'text-dark-400', bgColor: 'bg-dark-200' },
  todo: { label: 'To Do', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  in_progress: { label: 'In Arbeit', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  review: { label: 'Review', color: 'text-purple-600', bgColor: 'bg-purple-100' },
  done: { label: 'Erledigt', color: 'text-green-600', bgColor: 'bg-green-100' },
};

const priorityConfig: Record<Priority, { label: string; color: string }> = {
  low: { label: 'Niedrig', color: 'text-dark-400' },
  medium: { label: 'Mittel', color: 'text-blue-500' },
  high: { label: 'Hoch', color: 'text-amber-500' },
  critical: { label: 'Kritisch', color: 'text-red-500' },
};

export default function Tasks() {
  const { darkMode, tasks, projects, agents, addTask, updateTask, deleteTask, addSubtask, toggleSubtask, addComment, selectedProjectId, selectProject } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all');
  const [filterPriority, setFilterPriority] = useState<Priority | 'all'>('all');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [projectId, setProjectId] = useState(selectedProjectId || projects[0]?.id || '');
  const [tags, setTags] = useState('');

  const filteredTasks = tasks.filter(t => {
    if (selectedProjectId && t.projectId !== selectedProjectId) return false;
    if (filterStatus !== 'all' && t.status !== filterStatus) return false;
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
    return true;
  });

  const selectedTask = selectedTaskId ? tasks.find(t => t.id === selectedTaskId) : null;

  const handleSubmit = () => {
    if (!title.trim()) return;
    addTask({ title, description, priority, status, projectId, tags: tags.split(',').map(t => t.trim()).filter(Boolean) });
    setTitle(''); setDescription(''); setPriority('medium'); setStatus('todo'); setTags('');
    setShowForm(false);
  };

  const columns: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'review', 'done'];

  return (
    <div className="p-6 h-full flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-4">
          <div>
            <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Aufgaben</h1>
            <p className="text-dark-400 text-sm mt-0.5">{filteredTasks.length} Tasks</p>
          </div>
          {selectedProjectId && (
            <button onClick={() => selectProject(null)}
              className="flex items-center gap-1 text-xs text-xel-500 hover:text-xel-600 bg-xel-50 px-2.5 py-1 rounded-full">
              <X size={12} /> Filter aufheben
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Filters */}
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as TaskStatus | 'all')}
            className={cn('text-xs px-3 py-2 rounded-xl border outline-none',
              darkMode ? 'bg-dark-800 border-dark-600 text-dark-200' : 'bg-white border-dark-200 text-dark-700')}>
            <option value="all">Alle Status</option>
            {columns.map(s => <option key={s} value={s}>{statusConfig[s].label}</option>)}
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value as Priority | 'all')}
            className={cn('text-xs px-3 py-2 rounded-xl border outline-none',
              darkMode ? 'bg-dark-800 border-dark-600 text-dark-200' : 'bg-white border-dark-200 text-dark-700')}>
            <option value="all">Alle Prioritäten</option>
            {(['low', 'medium', 'high', 'critical'] as Priority[]).map(p => <option key={p} value={p}>{priorityConfig[p].label}</option>)}
          </select>
          <div className={cn('flex rounded-xl border overflow-hidden', darkMode ? 'border-dark-600' : 'border-dark-200')}>
            <button onClick={() => setViewMode('board')} className={cn('px-3 py-2 text-xs font-medium',
              viewMode === 'board' ? 'bg-xel-500 text-white' : darkMode ? 'text-dark-300 bg-dark-800' : 'text-dark-500 bg-white')}>Board</button>
            <button onClick={() => setViewMode('list')} className={cn('px-3 py-2 text-xs font-medium',
              viewMode === 'list' ? 'bg-xel-500 text-white' : darkMode ? 'text-dark-300 bg-dark-800' : 'text-dark-500 bg-white')}>Liste</button>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-xl text-sm font-medium hover:shadow-lg transition-all">
            <Plus size={16} /> Task
          </button>
        </div>
      </div>

      {/* Board View */}
      {viewMode === 'board' ? (
        <div className="flex gap-4 flex-1 overflow-x-auto pb-2">
          {columns.map(colStatus => {
            const colTasks = filteredTasks.filter(t => t.status === colStatus);
            return (
              <div key={colStatus} className="min-w-[260px] flex-1">
                <div className="flex items-center gap-2 mb-3 px-1">
                  <span className={cn('w-2.5 h-2.5 rounded-full',
                    colStatus === 'done' ? 'bg-green-500' : colStatus === 'in_progress' ? 'bg-amber-500' :
                    colStatus === 'review' ? 'bg-purple-500' : colStatus === 'todo' ? 'bg-blue-500' : 'bg-dark-300')} />
                  <span className={cn('text-sm font-semibold', darkMode ? 'text-dark-200' : 'text-dark-700')}>
                    {statusConfig[colStatus].label}
                  </span>
                  <span className={cn('text-xs px-1.5 py-0.5 rounded-full ml-auto',
                    darkMode ? 'bg-dark-700 text-dark-400' : 'bg-dark-100 text-dark-500')}>
                    {colTasks.length}
                  </span>
                </div>
                <div className={cn('space-y-2 rounded-xl p-2 min-h-[200px]',
                  darkMode ? 'bg-dark-800/50' : 'bg-dark-50/80')}>
                  {colTasks.map(task => {
                    const project = projects.find(p => p.id === task.projectId);
                    const agent = task.assignedAgentId ? agents.find(a => a.id === task.assignedAgentId) : null;
                    return (
                      <div key={task.id} onClick={() => setSelectedTaskId(task.id)}
                        className={cn('rounded-xl p-3 cursor-pointer transition-all hover:shadow-md',
                          darkMode ? 'bg-dark-800 hover:bg-dark-750' : 'bg-white hover:shadow-lg border border-dark-100')}>
                        <div className="flex items-start justify-between mb-1">
                          <p className={cn('text-sm font-medium leading-snug', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                            {task.title}
                          </p>
                          <span className={cn('text-[10px] font-bold uppercase ml-2 shrink-0', priorityConfig[task.priority].color)}>
                            {task.priority === 'critical' && '🔴'}
                            {task.priority === 'high' && '🟠'}
                          </span>
                        </div>
                        {task.tags.length > 0 && (
                          <div className="flex gap-1 flex-wrap mt-2">
                            {task.tags.slice(0, 3).map(tag => (
                              <span key={tag} className={cn('text-[10px] px-1.5 py-0.5 rounded-full',
                                darkMode ? 'bg-dark-700 text-dark-400' : 'bg-dark-100 text-dark-500')}>
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between mt-2.5">
                          <span className="text-xs text-dark-400">{project?.icon} {project?.name}</span>
                          <div className="flex items-center gap-2">
                            {task.subtasks.length > 0 && (
                              <span className="text-xs text-dark-400">
                                ✓ {task.subtasks.filter(s => s.done).length}/{task.subtasks.length}
                              </span>
                            )}
                            {agent && <span className="text-sm" title={agent.name}>{agent.avatar}</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className={cn('rounded-2xl overflow-hidden flex-1',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
          <table className="w-full">
            <thead>
              <tr className={cn('text-xs uppercase tracking-wider border-b',
                darkMode ? 'text-dark-400 border-dark-700' : 'text-dark-400 border-dark-100')}>
                <th className="text-left px-4 py-3 font-medium">Task</th>
                <th className="text-left px-4 py-3 font-medium">Projekt</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Priorität</th>
                <th className="text-left px-4 py-3 font-medium">Agent</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(task => {
                const project = projects.find(p => p.id === task.projectId);
                const agent = task.assignedAgentId ? agents.find(a => a.id === task.assignedAgentId) : null;
                return (
                  <tr key={task.id} onClick={() => setSelectedTaskId(task.id)}
                    className={cn('border-b cursor-pointer transition-colors',
                      darkMode ? 'border-dark-700 hover:bg-dark-750' : 'border-dark-50 hover:bg-dark-50')}>
                    <td className={cn('px-4 py-3 text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                      {task.title}
                    </td>
                    <td className="px-4 py-3 text-sm text-dark-400">{project?.icon} {project?.name}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', statusConfig[task.status].bgColor, statusConfig[task.status].color)}>
                        {statusConfig[task.status].label}
                      </span>
                    </td>
                    <td className={cn('px-4 py-3 text-sm font-medium', priorityConfig[task.priority].color)}>
                      {priorityConfig[task.priority].label}
                    </td>
                    <td className="px-4 py-3 text-sm text-dark-400">
                      {agent ? `${agent.avatar} ${agent.name}` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Task Detail Panel */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/40 flex justify-end z-50 animate-fade-in" onClick={() => setSelectedTaskId(null)}>
          <div className={cn('w-full max-w-lg h-full overflow-y-auto animate-slide-in-right',
            darkMode ? 'bg-dark-900' : 'bg-white'
          )} onClick={(e) => e.stopPropagation()}>
            <div className={cn('sticky top-0 px-6 py-4 border-b flex items-center justify-between z-10',
              darkMode ? 'bg-dark-900 border-dark-700' : 'bg-white border-dark-100')}>
              <h2 className={cn('text-lg font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Task Details</h2>
              <button onClick={() => setSelectedTaskId(null)} className="text-dark-400 hover:text-dark-600"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className={cn('text-xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>{selectedTask.title}</h3>
                <p className="text-dark-400 text-sm mt-1">{selectedTask.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-dark-400 uppercase">Status</label>
                  <select value={selectedTask.status}
                    onChange={(e) => updateTask(selectedTask.id, { status: e.target.value as TaskStatus })}
                    className={cn('w-full mt-1 px-3 py-2 rounded-xl text-sm border outline-none',
                      darkMode ? 'bg-dark-800 border-dark-600 text-dark-100' : 'bg-dark-50 border-dark-200')}>
                    {columns.map(s => <option key={s} value={s}>{statusConfig[s].label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-dark-400 uppercase">Priorität</label>
                  <select value={selectedTask.priority}
                    onChange={(e) => updateTask(selectedTask.id, { priority: e.target.value as Priority })}
                    className={cn('w-full mt-1 px-3 py-2 rounded-xl text-sm border outline-none',
                      darkMode ? 'bg-dark-800 border-dark-600 text-dark-100' : 'bg-dark-50 border-dark-200')}>
                    {(['low', 'medium', 'high', 'critical'] as Priority[]).map(p => <option key={p} value={p}>{priorityConfig[p].label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-dark-400 uppercase">Agent zuweisen</label>
                <select value={selectedTask.assignedAgentId || ''}
                  onChange={(e) => updateTask(selectedTask.id, { assignedAgentId: e.target.value || undefined })}
                  className={cn('w-full mt-1 px-3 py-2 rounded-xl text-sm border outline-none',
                    darkMode ? 'bg-dark-800 border-dark-600 text-dark-100' : 'bg-dark-50 border-dark-200')}>
                  <option value="">Kein Agent</option>
                  {agents.map(a => <option key={a.id} value={a.id}>{a.avatar} {a.name} – {a.role}</option>)}
                </select>
              </div>

              {/* Subtasks */}
              <div>
                <h4 className={cn('text-sm font-semibold mb-2', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                  Subtasks ({selectedTask.subtasks.filter(s => s.done).length}/{selectedTask.subtasks.length})
                </h4>
                <div className="space-y-1">
                  {selectedTask.subtasks.map(st => (
                    <button key={st.id} onClick={() => toggleSubtask(selectedTask.id, st.id)}
                      className={cn('flex items-center gap-2 w-full text-left p-2 rounded-lg text-sm transition-colors',
                        darkMode ? 'hover:bg-dark-800' : 'hover:bg-dark-50')}>
                      {st.done ? <CheckCircle2 size={16} className="text-green-500 shrink-0" /> : <Circle size={16} className="text-dark-300 shrink-0" />}
                      <span className={cn(st.done && 'line-through text-dark-400', darkMode ? 'text-dark-200' : 'text-dark-700')}>{st.title}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 mt-2">
                  <input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && newSubtask.trim()) { addSubtask(selectedTask.id, newSubtask); setNewSubtask(''); } }}
                    placeholder="Neuer Subtask..."
                    className={cn('flex-1 px-3 py-2 rounded-xl text-sm border outline-none',
                      darkMode ? 'bg-dark-800 border-dark-600 text-dark-100' : 'bg-dark-50 border-dark-200')} />
                  <button onClick={() => { if (newSubtask.trim()) { addSubtask(selectedTask.id, newSubtask); setNewSubtask(''); } }}
                    className="px-3 py-2 bg-xel-500 text-white rounded-xl text-sm"><Plus size={16} /></button>
                </div>
              </div>

              {/* Comments */}
              <div>
                <h4 className={cn('text-sm font-semibold mb-2', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                  Kommentare ({selectedTask.comments.length})
                </h4>
                <div className="space-y-2 mb-2">
                  {selectedTask.comments.map(c => (
                    <div key={c.id} className={cn('p-3 rounded-xl text-sm',
                      darkMode ? 'bg-dark-800' : 'bg-dark-50')}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={cn('font-medium', darkMode ? 'text-dark-200' : 'text-dark-700')}>{c.author}</span>
                        <span className="text-xs text-dark-400">{new Date(c.timestamp).toLocaleDateString('de')}</span>
                      </div>
                      <p className="text-dark-400">{c.text}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={newComment} onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && newComment.trim()) { addComment(selectedTask.id, 'Du', newComment); setNewComment(''); } }}
                    placeholder="Kommentar..."
                    className={cn('flex-1 px-3 py-2 rounded-xl text-sm border outline-none',
                      darkMode ? 'bg-dark-800 border-dark-600 text-dark-100' : 'bg-dark-50 border-dark-200')} />
                  <button onClick={() => { if (newComment.trim()) { addComment(selectedTask.id, 'Du', newComment); setNewComment(''); } }}
                    className="px-3 py-2 bg-xel-500 text-white rounded-xl text-sm"><MessageSquare size={16} /></button>
                </div>
              </div>

              <button onClick={() => { deleteTask(selectedTask.id); setSelectedTaskId(null); }}
                className="text-sm text-red-500 hover:text-red-600 font-medium">
                Task löschen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Task Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in" onClick={() => setShowForm(false)}>
          <div className={cn('w-full max-w-lg rounded-2xl p-6 shadow-2xl',
            darkMode ? 'bg-dark-800' : 'bg-white')} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className={cn('text-lg font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>Neuer Task</h2>
              <button onClick={() => setShowForm(false)} className="text-dark-400 hover:text-dark-600"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titel..."
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Beschreibung..." rows={3}
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none resize-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <div className="grid grid-cols-2 gap-4">
                <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
                  className={cn('px-3 py-2.5 rounded-xl text-sm border outline-none',
                    darkMode ? 'bg-dark-700 border-dark-600 text-white' : 'bg-dark-50 border-dark-200')}>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.icon} {p.name}</option>)}
                </select>
                <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}
                  className={cn('px-3 py-2.5 rounded-xl text-sm border outline-none',
                    darkMode ? 'bg-dark-700 border-dark-600 text-white' : 'bg-dark-50 border-dark-200')}>
                  {(['low', 'medium', 'high', 'critical'] as Priority[]).map(p => <option key={p} value={p}>{priorityConfig[p].label}</option>)}
                </select>
              </div>
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (kommagetrennt)..."
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowForm(false)} className={cn('flex-1 py-2.5 rounded-xl text-sm font-medium',
                  darkMode ? 'bg-dark-700 text-dark-300' : 'bg-dark-100 text-dark-600')}>Abbrechen</button>
                <button onClick={handleSubmit} className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-xel-500 to-xel-700 text-white">Erstellen</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
