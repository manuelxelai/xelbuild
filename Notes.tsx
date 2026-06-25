import { useState } from 'react';
import { useAppStore, NOTE_COLORS } from '../store/appStore';
import { cn } from '../utils/cn';
import { Plus, X, Pin, Trash2 } from 'lucide-react';

export default function Notes() {
  const { darkMode, notes, projects, addNote, updateNote, deleteNote } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState(NOTE_COLORS[0]);
  const [projectId, setProjectId] = useState('');

  const resetForm = () => {
    setTitle(''); setContent(''); setColor(NOTE_COLORS[0]); setProjectId('');
    setShowForm(false); setEditId(null);
  };

  const handleSubmit = () => {
    if (!title.trim()) return;
    if (editId) {
      updateNote(editId, { title, content, color, projectId: projectId || undefined });
    } else {
      addNote({ title, content, color, projectId: projectId || undefined, pinned: false });
    }
    resetForm();
  };

  const startEdit = (n: typeof notes[0]) => {
    setEditId(n.id); setTitle(n.title); setContent(n.content);
    setColor(n.color); setProjectId(n.projectId || '');
    setShowForm(true);
  };

  const sortedNotes = [...notes].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Notizen</h1>
          <p className="text-dark-400 text-sm mt-1">{notes.length} Notizen</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-xl text-sm font-medium hover:shadow-lg transition-all">
          <Plus size={16} /> Neue Notiz
        </button>
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedNotes.map(note => {
          const project = note.projectId ? projects.find(p => p.id === note.projectId) : null;
          return (
            <div
              key={note.id}
              onClick={() => startEdit(note)}
              className={cn(
                'rounded-2xl p-5 relative group transition-all hover:shadow-lg cursor-pointer',
                darkMode && 'bg-dark-800'
              )}
              style={darkMode ? { borderLeft: `4px solid ${note.color}` } : { backgroundColor: note.color }}
            >
              {/* Pin & Actions */}
              <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); updateNote(note.id, { pinned: !note.pinned }); }}
                  className={cn('p-1.5 rounded-lg transition-colors',
                    note.pinned ? 'text-xel-500' : 'text-dark-400 hover:text-dark-600',
                    darkMode ? 'hover:bg-dark-700' : 'hover:bg-white/50')}>
                  <Pin size={14} />
                </button>
                <button onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}
                  className={cn('p-1.5 rounded-lg text-dark-400 hover:text-red-500 transition-colors',
                    darkMode ? 'hover:bg-dark-700' : 'hover:bg-white/50')}>
                  <Trash2 size={14} />
                </button>
              </div>

              {note.pinned && (
                <Pin size={12} className="text-xel-500 absolute top-3 left-3" />
              )}

              <h3 className={cn('font-semibold text-sm mb-2 pr-16', darkMode ? 'text-white' : 'text-dark-900')}>
                {note.title}
              </h3>
              <p className={cn('text-xs leading-relaxed line-clamp-6 whitespace-pre-wrap',
                darkMode ? 'text-dark-300' : 'text-dark-600')}>
                {note.content}
              </p>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-dashed"
                style={{ borderColor: darkMode ? '#334155' : 'rgba(0,0,0,0.1)' }}>
                {project ? (
                  <span className="text-[10px] text-dark-400">{project.icon} {project.name}</span>
                ) : (
                  <span className="text-[10px] text-dark-400">Allgemein</span>
                )}
                <span className="text-[10px] text-dark-400">
                  {new Date(note.updatedAt).toLocaleDateString('de')}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in" onClick={resetForm}>
          <div className={cn('w-full max-w-lg rounded-2xl p-6 shadow-2xl',
            darkMode ? 'bg-dark-800' : 'bg-white')} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className={cn('text-lg font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                {editId ? 'Notiz bearbeiten' : 'Neue Notiz'}
              </h2>
              <button onClick={resetForm} className="text-dark-400 hover:text-dark-600"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-dark-400 uppercase">Farbe</label>
                <div className="flex gap-2 mt-2">
                  {NOTE_COLORS.map(c => (
                    <button key={c} onClick={() => setColor(c)}
                      className={cn('w-8 h-8 rounded-full transition-all border-2',
                        color === c ? 'ring-2 ring-offset-2 ring-xel-500 scale-110' : 'border-transparent',
                        darkMode && 'ring-offset-dark-800')}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titel..."
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Inhalt..." rows={6}
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none resize-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white' : 'bg-dark-50 border-dark-200')}>
                <option value="">Kein Projekt</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.icon} {p.name}</option>)}
              </select>
              <div className="flex gap-3 pt-2">
                <button onClick={resetForm} className={cn('flex-1 py-2.5 rounded-xl text-sm font-medium',
                  darkMode ? 'bg-dark-700 text-dark-300' : 'bg-dark-100 text-dark-600')}>Abbrechen</button>
                <button onClick={handleSubmit} className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-xel-500 to-xel-700 text-white">
                  {editId ? 'Speichern' : 'Erstellen'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
