import { useState } from 'react';
import { useAppStore, type AgentStatus } from '../store/appStore';
import { cn } from '../utils/cn';
import { 
  Play, Pause, MessageSquare, Activity, Cpu, Zap, 
  Settings, RefreshCw, CheckCircle2, AlertTriangle, X,
  ChevronRight, Target, Clock, TrendingUp
} from 'lucide-react';

const statusLabels: Record<AgentStatus, { label: string; color: string; bg: string; darkBg: string }> = {
  idle: { label: 'Bereit', color: 'text-dark-400', bg: 'bg-dark-200', darkBg: 'bg-dark-600' },
  working: { label: 'Aktiv', color: 'text-green-600', bg: 'bg-green-100', darkBg: 'bg-green-500/20' },
  paused: { label: 'Pausiert', color: 'text-amber-600', bg: 'bg-amber-100', darkBg: 'bg-amber-500/20' },
  error: { label: 'Fehler', color: 'text-red-600', bg: 'bg-red-100', darkBg: 'bg-red-500/20' },
};

export default function Agents() {
  const { 
    darkMode, agents, selectedAgentId, selectAgent, runAgent, stopAgent, 
    setView, setActiveChatAgent, tasks, updateAgent, addAgentLog, addNotification 
  } = useAppStore();

  const [showConfig, setShowConfig] = useState<string | null>(null);
  const [assignTaskModal, setAssignTaskModal] = useState<string | null>(null);

  const selected = selectedAgentId ? agents.find(a => a.id === selectedAgentId) : null;

  const handleAssignTask = (agentId: string, taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // Update task with agent
    // This would normally update the task, but for demo we'll just log it
    addAgentLog(agentId, `Neue Aufgabe zugewiesen: "${task.title}"`, 'info');
    addNotification({
      title: 'Task zugewiesen',
      message: `"${task.title}" wurde einem Agenten zugewiesen.`,
      type: 'info'
    });
    runAgent(agentId, taskId);
    setAssignTaskModal(null);
  };

  const handleSetError = (agentId: string) => {
    updateAgent(agentId, { status: 'error' });
    addAgentLog(agentId, 'Fehler beim Ausführen der Aufgabe aufgetreten', 'error');
    addNotification({
      title: 'Agent-Fehler',
      message: `Ein Agent hat einen Fehler gemeldet.`,
      type: 'error'
    });
  };

  const handleRestart = (agentId: string) => {
    updateAgent(agentId, { status: 'idle' });
    addAgentLog(agentId, 'Agent wurde neu gestartet', 'info');
    setTimeout(() => {
      runAgent(agentId);
    }, 500);
  };

  const unassignedTasks = tasks.filter(t => !t.assignedAgentId && t.status !== 'done');

  return (
    <div className="p-6 flex gap-6 h-full animate-fade-in">
      {/* Agent Grid */}
      <div className={cn('flex-1 space-y-4', selected && 'max-w-2xl')}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>KI-Agenten</h1>
            <p className="text-dark-400 text-sm mt-1">
              {agents.filter(a => a.status === 'working').length} aktiv · {agents.filter(a => a.status === 'error').length > 0 && (
                <span className="text-red-500">{agents.filter(a => a.status === 'error').length} Fehler · </span>
              )}{agents.length} gesamt
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unassignedTasks.length > 0 && (
              <div className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium',
                darkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600')}>
                <Target size={12} />
                {unassignedTasks.length} unzugewiesene Tasks
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Gesamt', value: agents.reduce((a, b) => a + b.tasksCompleted, 0), icon: <CheckCircle2 size={14} />, color: 'text-green-500' },
            { label: 'Effizienz', value: `${agents.length > 0 ? Math.round(agents.reduce((a, b) => a + b.efficiency, 0) / agents.length) : 0}%`, icon: <TrendingUp size={14} />, color: 'text-xel-500' },
            { label: 'Aktiv', value: agents.filter(a => a.status === 'working').length, icon: <Activity size={14} />, color: 'text-accent-500' },
            { label: 'Logs', value: agents.reduce((a, b) => a + b.logs.length, 0), icon: <Clock size={14} />, color: 'text-purple-500' },
          ].map(stat => (
            <div key={stat.label} className={cn('rounded-xl p-3 text-center',
              darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
              <div className={cn('flex items-center justify-center gap-1 mb-1', stat.color)}>
                {stat.icon}
                <span className="text-lg font-bold">{stat.value}</span>
              </div>
              <p className="text-[10px] text-dark-400 uppercase font-medium">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agents.map(agent => {
            const assignedTasks = tasks.filter(t => t.assignedAgentId === agent.id && t.status !== 'done');
            
            
            return (
              <div
                key={agent.id}
                onClick={() => selectAgent(agent.id)}
                className={cn(
                  'rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:shadow-lg group relative overflow-hidden',
                  darkMode ? 'bg-dark-800 hover:bg-dark-750' : 'bg-white border border-dark-100 hover:shadow-xl',
                  selectedAgentId === agent.id && 'ring-2 ring-xel-500',
                  agent.status === 'error' && 'ring-2 ring-red-500/50'
                )}
              >
                {/* Status Bar */}
                {agent.status === 'working' && (
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-xel-500 via-accent-500 to-xel-500 animate-pulse" />
                )}
                {agent.status === 'error' && (
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-500" />
                )}

                <div className="flex items-start gap-4">
                  <div className={cn(
                    'w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0 relative',
                    darkMode ? 'bg-dark-700' : 'bg-dark-50',
                    agent.status === 'working' && 'animate-pulse-glow'
                  )}>
                    {agent.avatar}
                    {agent.status === 'working' && (
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-dark-800 flex items-center justify-center">
                        <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      </span>
                    )}
                    {agent.status === 'error' && (
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white dark:border-dark-800 flex items-center justify-center">
                        <AlertTriangle size={10} className="text-white" />
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className={cn('font-bold text-lg', darkMode ? 'text-white' : 'text-dark-900')}>{agent.name}</h3>
                      <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase',
                        darkMode ? statusLabels[agent.status].darkBg : statusLabels[agent.status].bg, 
                        statusLabels[agent.status].color)}>
                        {statusLabels[agent.status].label}
                      </span>
                    </div>
                    <p className="text-sm text-dark-400">{agent.role}</p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {agent.capabilities.slice(0, 4).map(cap => (
                        <span key={cap} className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium',
                          darkMode ? 'bg-dark-700 text-dark-300' : 'bg-dark-100 text-dark-500')}>
                          {cap}
                        </span>
                      ))}
                      {agent.capabilities.length > 4 && (
                        <span className="text-[10px] text-dark-400">+{agent.capabilities.length - 4}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex items-center gap-1.5 text-xs text-dark-400">
                        <Cpu size={12} />
                        {agent.tasksCompleted} erledigt
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-dark-400">
                        <Activity size={12} />
                        {agent.efficiency}%
                      </div>
                      {assignedTasks.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-xel-500 font-medium">
                          <Zap size={12} />
                          {assignedTasks.length} aktiv
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-dashed" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>
                  {agent.status === 'error' ? (
                    <button onClick={(e) => { e.stopPropagation(); handleRestart(agent.id); }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-lg transition-all">
                      <RefreshCw size={14} /> Neustart
                    </button>
                  ) : agent.status === 'working' ? (
                    <button onClick={(e) => { e.stopPropagation(); stopAgent(agent.id); }}
                      className={cn('flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-colors',
                        darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-600 hover:bg-dark-200')}>
                      <Pause size={14} /> Pausieren
                    </button>
                  ) : (
                    <button onClick={(e) => { e.stopPropagation(); runAgent(agent.id); }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium bg-gradient-to-r from-xel-500 to-xel-700 text-white hover:shadow-lg transition-all">
                      <Play size={14} /> Starten
                    </button>
                  )}
                  
                  <button onClick={(e) => { e.stopPropagation(); setAssignTaskModal(agent.id); }}
                    className={cn('flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-colors',
                      darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-600 hover:bg-dark-200')}>
                    <Target size={14} />
                  </button>
                  
                  <button onClick={(e) => { e.stopPropagation(); setActiveChatAgent(agent.id); setView('chat'); }}
                    className={cn('flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-colors',
                      darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-600 hover:bg-dark-200')}>
                    <MessageSquare size={14} />
                  </button>
                  
                  <button onClick={(e) => { e.stopPropagation(); setShowConfig(agent.id); }}
                    className={cn('flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-colors',
                      darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-600 hover:bg-dark-200')}>
                    <Settings size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail Panel */}
      {selected && (
        <div className={cn(
          'w-80 rounded-2xl p-5 shrink-0 animate-slide-in-right overflow-y-auto',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
        )}>
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => selectAgent(null)} className="text-dark-400 hover:text-dark-600">
              <X size={18} />
            </button>
          </div>
          
          <div className="text-center mb-6">
            <div className={cn('w-20 h-20 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-3',
              darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
              {selected.avatar}
            </div>
            <h2 className={cn('text-xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>{selected.name}</h2>
            <p className="text-sm text-dark-400">{selected.role}</p>
            <span className={cn('inline-flex items-center gap-1 mt-2 text-xs font-semibold px-3 py-1 rounded-full',
              darkMode ? statusLabels[selected.status].darkBg : statusLabels[selected.status].bg,
              statusLabels[selected.status].color)}>
              {selected.status === 'working' && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
              {statusLabels[selected.status].label}
            </span>
          </div>

          <div className={cn('rounded-xl p-4 mb-4', darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
            <p className="text-sm text-dark-400 leading-relaxed">{selected.description}</p>
          </div>

          {/* Capabilities */}
          <h3 className={cn('text-xs font-semibold uppercase tracking-wider mb-2', darkMode ? 'text-dark-400' : 'text-dark-500')}>
            Fähigkeiten
          </h3>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {selected.capabilities.map(cap => (
              <span key={cap} className={cn('text-[10px] px-2 py-1 rounded-full font-medium',
                darkMode ? 'bg-xel-500/10 text-xel-400' : 'bg-xel-50 text-xel-600')}>
                {cap}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className={cn('rounded-xl p-3 text-center', darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
              <p className={cn('text-xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>{selected.tasksCompleted}</p>
              <p className="text-[10px] text-dark-400 uppercase font-medium">Abgeschlossen</p>
            </div>
            <div className={cn('rounded-xl p-3 text-center', darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
              <p className={cn('text-xl font-bold', 
                selected.efficiency >= 95 ? 'text-green-500' : 
                selected.efficiency >= 90 ? 'text-xel-500' : 'text-amber-500'
              )}>{selected.efficiency}%</p>
              <p className="text-[10px] text-dark-400 uppercase font-medium">Effizienz</p>
            </div>
          </div>

          {/* Assigned Tasks */}
          <h3 className={cn('text-xs font-semibold uppercase tracking-wider mb-2', darkMode ? 'text-dark-400' : 'text-dark-500')}>
            Zugewiesene Tasks
          </h3>
          <div className="space-y-1.5 mb-4">
            {tasks.filter(t => t.assignedAgentId === selected.id && t.status !== 'done').length === 0 ? (
              <p className="text-xs text-dark-400 text-center py-3">Keine aktiven Tasks</p>
            ) : (
              tasks.filter(t => t.assignedAgentId === selected.id && t.status !== 'done').slice(0, 3).map(task => (
                <div key={task.id} className={cn('flex items-center gap-2 p-2 rounded-lg text-xs',
                  darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
                  <span className={cn('w-1.5 h-1.5 rounded-full shrink-0',
                    task.status === 'in_progress' ? 'bg-amber-500' :
                    task.status === 'review' ? 'bg-purple-500' : 'bg-dark-300'
                  )} />
                  <span className={cn('truncate', darkMode ? 'text-dark-200' : 'text-dark-600')}>{task.title}</span>
                </div>
              ))
            )}
          </div>

          {/* Activity Log */}
          <h3 className={cn('text-xs font-semibold uppercase tracking-wider mb-2', darkMode ? 'text-dark-400' : 'text-dark-500')}>
            Aktivitäts-Log
          </h3>
          <div className="space-y-2">
            {selected.logs.slice(-8).reverse().map(log => (
              <div key={log.id} className={cn('flex items-start gap-2 p-2 rounded-lg text-xs',
                darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
                <span className={cn('w-1.5 h-1.5 rounded-full mt-1 shrink-0',
                  log.type === 'success' ? 'bg-green-500' :
                  log.type === 'warning' ? 'bg-amber-500' :
                  log.type === 'error' ? 'bg-red-500' : 'bg-blue-500')} />
                <div className="min-w-0">
                  <p className={cn('leading-snug', darkMode ? 'text-dark-200' : 'text-dark-600')}>{log.message}</p>
                  <p className="text-dark-400 mt-0.5">{new Date(log.timestamp).toLocaleString('de')}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="mt-4 pt-4 border-t space-y-2" style={{ borderColor: darkMode ? '#334155' : '#e2e8f0' }}>
            {selected.status === 'working' && (
              <button onClick={() => handleSetError(selected.id)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-red-500 hover:bg-red-50 transition-colors">
                <AlertTriangle size={14} /> Fehler simulieren
              </button>
            )}
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {assignTaskModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in" 
          onClick={() => setAssignTaskModal(null)}>
          <div className={cn('w-full max-w-md rounded-2xl p-6 shadow-2xl',
            darkMode ? 'bg-dark-800' : 'bg-white')} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={cn('text-lg font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                Task zuweisen
              </h2>
              <button onClick={() => setAssignTaskModal(null)} className="text-dark-400 hover:text-dark-600">
                <X size={18} />
              </button>
            </div>
            
            {unassignedTasks.length === 0 ? (
              <p className="text-sm text-dark-400 text-center py-8">Alle Tasks sind bereits zugewiesen.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {unassignedTasks.map(task => (
                  <button key={task.id}
                    onClick={() => handleAssignTask(assignTaskModal, task.id)}
                    className={cn('w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors',
                      darkMode ? 'hover:bg-dark-700' : 'hover:bg-dark-50')}>
                    <span className={cn('w-2 h-2 rounded-full shrink-0',
                      task.priority === 'critical' ? 'bg-red-500' :
                      task.priority === 'high' ? 'bg-amber-500' :
                      task.priority === 'medium' ? 'bg-blue-500' : 'bg-dark-300'
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                        {task.title}
                      </p>
                      <p className="text-xs text-dark-400">{task.tags.slice(0, 2).join(', ')}</p>
                    </div>
                    <ChevronRight size={14} className="text-dark-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Config Modal */}
      {showConfig && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in"
          onClick={() => setShowConfig(null)}>
          <div className={cn('w-full max-w-md rounded-2xl p-6 shadow-2xl',
            darkMode ? 'bg-dark-800' : 'bg-white')} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={cn('text-lg font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                Agent-Konfiguration
              </h2>
              <button onClick={() => setShowConfig(null)} className="text-dark-400 hover:text-dark-600">
                <X size={18} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className={cn('p-4 rounded-xl', darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
                <p className="text-xs text-dark-400 uppercase font-medium mb-2">Priorität</p>
                <div className="flex gap-2">
                  {['Normal', 'Hoch', 'Kritisch'].map(p => (
                    <button key={p} className={cn('flex-1 py-2 rounded-lg text-xs font-medium transition-colors',
                      p === 'Normal' 
                        ? 'bg-xel-500 text-white' 
                        : darkMode ? 'bg-dark-600 text-dark-300 hover:bg-dark-500' : 'bg-dark-100 text-dark-600 hover:bg-dark-200'
                    )}>{p}</button>
                  ))}
                </div>
              </div>
              
              <div className={cn('p-4 rounded-xl', darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
                <p className="text-xs text-dark-400 uppercase font-medium mb-2">Auto-Neustart bei Fehler</p>
                <div className="flex items-center justify-between">
                  <span className={cn('text-sm', darkMode ? 'text-dark-200' : 'text-dark-700')}>Aktiviert</span>
                  <div className="w-12 h-6 bg-xel-500 rounded-full relative cursor-pointer">
                    <span className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full shadow" />
                  </div>
                </div>
              </div>

              <div className={cn('p-4 rounded-xl', darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
                <p className="text-xs text-dark-400 uppercase font-medium mb-2">Max. parallele Tasks</p>
                <input type="number" defaultValue={3} min={1} max={10}
                  className={cn('w-full px-3 py-2 rounded-lg text-sm border outline-none',
                    darkMode ? 'bg-dark-600 border-dark-500 text-white' : 'bg-white border-dark-200')} />
              </div>
              
              <button onClick={() => setShowConfig(null)}
                className="w-full py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-xel-500 to-xel-700 text-white hover:shadow-lg transition-all">
                Speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
