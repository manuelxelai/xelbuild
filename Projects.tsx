import { useState } from 'react';
import { useAppStore, PROJECT_COLORS } from '../store/appStore';
import { cn } from '../utils/cn';
import { Plus, MoreVertical, Archive, Trash2, Edit2, X, CheckSquare } from 'lucide-react';

export default function Projects() {
  const { darkMode, projects, tasks, addProject, updateProject, deleteProject, selectProject, setView } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('📁');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const icons = ['📁', '🌐', '📱', '🤖', '📊', '🔧', '🎮', '🎯', '💡', '🏗️', '🔬', '📦'];

  const resetForm = () => {
    setName(''); setDescription(''); setIcon('📁'); setColor(PROJECT_COLORS[0]);
    setShowForm(false); setEditId(null);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    if (editId) {
      updateProject(editId, { name, description, icon, color });
    } else {
      addProject({ name, description, icon, color });
    }
    resetForm();
  };

  const startEdit = (p: typeof projects[0]) => {
    setEditId(p.id); setName(p.name); setDescription(p.description);
    setIcon(p.icon); setColor(p.color); setShowForm(true); setMenuOpen(null);
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Projekte</h1>
          <p className="text-dark-400 text-sm mt-1">{projects.filter(p => !p.archived).length} aktive Projekte</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-xl text-sm font-medium hover:shadow-lg hover:shadow-xel-500/20 transition-all"
        >
          <Plus size={16} /> Neues Projekt
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in" onClick={() => resetForm()}>
          <div className={cn(
            'w-full max-w-lg rounded-2xl p-6 shadow-2xl',
            darkMode ? 'bg-dark-800' : 'bg-white'
          )} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className={cn('text-lg font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                {editId ? 'Projekt bearbeiten' : 'Neues Projekt'}
              </h2>
              <button onClick={resetForm} className="text-dark-400 hover:text-dark-600"><X size={18} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-dark-400 uppercase tracking-wider">Icon</label>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {icons.map(i => (
                    <button key={i} onClick={() => setIcon(i)} className={cn(
                      'w-10 h-10 rounded-xl text-lg flex items-center justify-center transition-all',
                      icon === i
                        ? 'bg-xel-100 ring-2 ring-xel-500 scale-110'
                        : darkMode ? 'bg-dark-700 hover:bg-dark-600' : 'bg-dark-50 hover:bg-dark-100'
                    )}>{i}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-dark-400 uppercase tracking-wider">Farbe</label>
                <div className="flex gap-2 mt-2">
                  {PROJECT_COLORS.map(c => (
                    <button key={c} onClick={() => setColor(c)} className={cn(
                      'w-8 h-8 rounded-full transition-all',
                      color === c && 'ring-2 ring-offset-2 scale-110',
                      darkMode && 'ring-offset-dark-800'
                    )} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-dark-400 uppercase tracking-wider">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Projektname..."
                  className={cn('w-full mt-1.5 px-3 py-2.5 rounded-xl text-sm outline-none border transition-colors',
                    darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 text-dark-800 focus:border-xel-500'
                  )} />
              </div>
              <div>
                <label className="text-xs font-medium text-dark-400 uppercase tracking-wider">Beschreibung</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Beschreibung..."
                  rows={3}
                  className={cn('w-full mt-1.5 px-3 py-2.5 rounded-xl text-sm outline-none border transition-colors resize-none',
                    darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 text-dark-800 focus:border-xel-500'
                  )} />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={resetForm} className={cn(
                  'flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-600 hover:bg-dark-200'
                )}>Abbrechen</button>
                <button onClick={handleSubmit} className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-xel-500 to-xel-700 text-white hover:shadow-lg transition-all">
                  {editId ? 'Speichern' : 'Erstellen'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Project Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.filter(p => !p.archived).map(project => {
          const projectTasks = tasks.filter(t => t.projectId === project.id);
          const doneTasks = projectTasks.filter(t => t.status === 'done').length;
          const progress = projectTasks.length > 0 ? Math.round((doneTasks / projectTasks.length) * 100) : 0;

          return (
            <div key={project.id} className={cn(
              'relative rounded-2xl p-5 transition-all duration-200 hover:shadow-lg cursor-pointer group',
              darkMode ? 'bg-dark-800 hover:bg-dark-750' : 'bg-white border border-dark-100 hover:shadow-xl'
            )} onClick={() => { selectProject(project.id); setView('tasks'); }}>
              <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{ backgroundColor: project.color }} />

              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{project.icon}</span>
                  <div>
                    <h3 className={cn('font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>{project.name}</h3>
                    <p className="text-xs text-dark-400 mt-0.5 line-clamp-1">{project.description}</p>
                  </div>
                </div>
                <div className="relative">
                  <button
                    onClick={(e) => { e.stopPropagation(); setMenuOpen(menuOpen === project.id ? null : project.id); }}
                    className="p-1.5 rounded-lg text-dark-400 hover:text-dark-600 hover:bg-dark-100 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <MoreVertical size={16} />
                  </button>
                  {menuOpen === project.id && (
                    <div className={cn(
                      'absolute right-0 top-8 w-40 rounded-xl border shadow-xl z-10 py-1 animate-fade-in',
                      darkMode ? 'bg-dark-700 border-dark-600' : 'bg-white border-dark-200'
                    )}>
                      <button onClick={(e) => { e.stopPropagation(); startEdit(project); }}
                        className={cn('flex items-center gap-2 w-full px-3 py-2 text-sm', darkMode ? 'text-dark-200 hover:bg-dark-600' : 'text-dark-700 hover:bg-dark-50')}>
                        <Edit2 size={14} /> Bearbeiten
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); updateProject(project.id, { archived: true }); setMenuOpen(null); }}
                        className={cn('flex items-center gap-2 w-full px-3 py-2 text-sm', darkMode ? 'text-dark-200 hover:bg-dark-600' : 'text-dark-700 hover:bg-dark-50')}>
                        <Archive size={14} /> Archivieren
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); deleteProject(project.id); setMenuOpen(null); }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-500 hover:bg-red-50">
                        <Trash2 size={14} /> Löschen
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 mt-4">
                <div className="flex items-center gap-1.5 text-xs text-dark-400">
                  <CheckSquare size={12} />
                  {doneTasks}/{projectTasks.length} Tasks
                </div>
                <div className="flex-1">
                  <div className="h-1.5 rounded-full bg-dark-100 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: project.color }} />
                  </div>
                </div>
                <span className="text-xs font-semibold" style={{ color: project.color }}>{progress}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
