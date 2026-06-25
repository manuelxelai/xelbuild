import { useAppStore } from '../store/appStore';
import { cn } from '../utils/cn';
import {
  CheckSquare, Bot, FolderKanban, TrendingUp, Clock,
  ArrowUpRight, Activity, Rocket
} from 'lucide-react';

export default function Dashboard() {
  const { darkMode, tasks, projects, agents, calendarEvents, setView, deployProjects } = useAppStore();

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const criticalTasks = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
  const workingAgents = agents.filter(a => a.status === 'working').length;
  const avgEfficiency = agents.length > 0 ? Math.round(agents.reduce((acc, a) => acc + a.efficiency, 0) / agents.length) : 0;
  const totalCompleted = agents.reduce((acc, a) => acc + a.tasksCompleted, 0);

  const stats = [
    { label: 'Aktive Projekte', value: projects.filter(p => !p.archived).length, icon: <FolderKanban size={20} />, color: 'from-xel-500 to-xel-700', onClick: () => setView('projects') },
    { label: 'Offene Tasks', value: totalTasks - doneTasks, icon: <CheckSquare size={20} />, color: 'from-accent-500 to-accent-600', onClick: () => setView('tasks') },
    { label: 'Aktive Agenten', value: `${workingAgents}/${agents.length}`, icon: <Bot size={20} />, color: 'from-purple-500 to-purple-700', onClick: () => setView('agents') },
    { label: 'Avg. Effizienz', value: `${avgEfficiency}%`, icon: <TrendingUp size={20} />, color: 'from-amber-500 to-orange-600', onClick: () => setView('analytics') },
  ];

  const statusColumns: { key: string; label: string; count: number; color: string }[] = [
    { key: 'backlog', label: 'Backlog', count: tasks.filter(t => t.status === 'backlog').length, color: 'bg-dark-400' },
    { key: 'todo', label: 'To Do', count: tasks.filter(t => t.status === 'todo').length, color: 'bg-blue-500' },
    { key: 'in_progress', label: 'In Arbeit', count: inProgressTasks, color: 'bg-amber-500' },
    { key: 'review', label: 'Review', count: tasks.filter(t => t.status === 'review').length, color: 'bg-purple-500' },
    { key: 'done', label: 'Erledigt', count: doneTasks, color: 'bg-green-500' },
  ];

  const recentTasks = [...tasks].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5);
  const upcomingEvents = [...calendarEvents].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);

  const priorityColors: Record<string, string> = {
    low: 'text-dark-400 bg-dark-100',
    medium: 'text-blue-600 bg-blue-50',
    high: 'text-amber-600 bg-amber-50',
    critical: 'text-red-600 bg-red-50',
  };
  const priorityColorsDark: Record<string, string> = {
    low: 'text-dark-400 bg-dark-700',
    medium: 'text-blue-400 bg-blue-500/10',
    high: 'text-amber-400 bg-amber-500/10',
    critical: 'text-red-400 bg-red-500/10',
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>
            Willkommen bei XelProd 👋
          </h1>
          <p className="text-dark-400 text-sm mt-1">
            Hier ist dein Überblick für heute. {criticalTasks > 0 && (
              <span className="text-red-500 font-medium">
                ⚠️ {criticalTasks} kritische Tasks offen
              </span>
            )}
          </p>
        </div>
        <div className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium',
          darkMode ? 'bg-accent-500/10 text-accent-400' : 'bg-accent-500/10 text-accent-600'
        )}>
          <Activity size={14} />
          {totalCompleted} Tasks abgeschlossen
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={stat.onClick}
            className={cn(
              'relative overflow-hidden rounded-2xl p-5 text-left transition-all duration-200 hover:scale-[1.02] hover:shadow-lg group',
              darkMode ? 'bg-dark-800 hover:bg-dark-750' : 'bg-white hover:shadow-xl border border-dark-100'
            )}
          >
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center text-white bg-gradient-to-br mb-3',
              stat.color
            )}>
              {stat.icon}
            </div>
            <p className="text-dark-400 text-xs font-medium uppercase tracking-wider">{stat.label}</p>
            <p className={cn('text-2xl font-bold mt-0.5', darkMode ? 'text-white' : 'text-dark-900')}>
              {stat.value}
            </p>
            <ArrowUpRight size={16} className="absolute top-4 right-4 text-dark-300 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>

      {/* Task Distribution Bar */}
      <div className={cn(
        'rounded-2xl p-5',
        darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
      )}>
        <div className="flex items-center justify-between mb-4">
          <h2 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
            Task-Verteilung
          </h2>
          <span className="text-xs text-dark-400">{totalTasks} gesamt</span>
        </div>
        <div className="flex gap-1 h-3 rounded-full overflow-hidden bg-dark-100">
          {statusColumns.map(col => (
            col.count > 0 && (
              <div
                key={col.key}
                className={cn('h-full rounded-full transition-all', col.color)}
                style={{ width: `${(col.count / totalTasks) * 100}%` }}
                title={`${col.label}: ${col.count}`}
              />
            )
          ))}
        </div>
        <div className="flex gap-4 mt-3">
          {statusColumns.map(col => (
            <div key={col.key} className="flex items-center gap-1.5 text-xs text-dark-400">
              <span className={cn('w-2 h-2 rounded-full', col.color)} />
              {col.label} ({col.count})
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tasks */}
        <div className={cn(
          'lg:col-span-2 rounded-2xl p-5',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
        )}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
              Aktuelle Tasks
            </h2>
            <button
              onClick={() => setView('tasks')}
              className="text-xs text-xel-500 hover:text-xel-600 font-medium"
            >
              Alle anzeigen →
            </button>
          </div>
          <div className="space-y-2">
            {recentTasks.map(task => {
              const project = projects.find(p => p.id === task.projectId);
              const agent = task.assignedAgentId ? agents.find(a => a.id === task.assignedAgentId) : null;
              return (
                <div
                  key={task.id}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-xl transition-colors',
                    darkMode ? 'hover:bg-dark-700' : 'hover:bg-dark-50'
                  )}
                >
                  <div className={cn(
                    'w-2 h-2 rounded-full shrink-0',
                    task.status === 'done' ? 'bg-green-500' :
                    task.status === 'in_progress' ? 'bg-amber-500' :
                    task.status === 'review' ? 'bg-purple-500' : 'bg-dark-300'
                  )} />
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      'text-sm font-medium truncate',
                      darkMode ? 'text-dark-100' : 'text-dark-800',
                      task.status === 'done' && 'line-through text-dark-400'
                    )}>
                      {task.title}
                    </p>
                    <p className="text-xs text-dark-400 mt-0.5">
                      {project?.icon} {project?.name}
                      {agent && <span> · {agent.avatar} {agent.name}</span>}
                    </p>
                  </div>
                  <span className={cn(
                    'text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase',
                    darkMode ? priorityColorsDark[task.priority] : priorityColors[task.priority]
                  )}>
                    {task.priority}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Active Agents */}
          <div className={cn(
            'rounded-2xl p-5',
            darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
          )}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                Agenten-Status
              </h2>
              <button
                onClick={() => setView('agents')}
                className="text-xs text-xel-500 hover:text-xel-600 font-medium"
              >
                Details →
              </button>
            </div>
            <div className="space-y-2">
              {agents.map(agent => (
                <div key={agent.id} className="flex items-center gap-3 py-1.5">
                  <span className="text-lg">{agent.avatar}</span>
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                      {agent.name}
                    </p>
                    <p className="text-xs text-dark-400">{agent.role}</p>
                  </div>
                  <span className={cn(
                    'w-2 h-2 rounded-full',
                    agent.status === 'working' ? 'bg-green-500 animate-pulse' :
                    agent.status === 'paused' ? 'bg-amber-500' :
                    agent.status === 'error' ? 'bg-red-500' : 'bg-dark-300'
                  )} />
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Events */}
          <div className={cn(
            'rounded-2xl p-5',
            darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
          )}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                Kommende Events
              </h2>
              <button
                onClick={() => setView('calendar')}
                className="text-xs text-xel-500 hover:text-xel-600 font-medium"
              >
                Kalender →
              </button>
            </div>
            <div className="space-y-2.5">
              {upcomingEvents.map(event => (
                <div key={event.id} className="flex items-start gap-3">
                  <div className="w-1 h-full min-h-[36px] rounded-full" style={{ backgroundColor: event.color }} />
                  <div>
                    <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                      {event.title}
                    </p>
                    <p className="text-xs text-dark-400 flex items-center gap-1 mt-0.5">
                      <Clock size={10} />
                      {event.date} {event.time && `· ${event.time}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Deploy Quick Access */}
      <div className={cn(
        'rounded-2xl p-5 relative overflow-hidden',
        darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
      )}>
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-gradient-to-br from-xel-500/10 to-accent-500/10 -translate-y-8 translate-x-8" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-xel-500 to-accent-500 flex items-center justify-center shadow-lg shadow-xel-500/20">
              <Rocket size={22} className="text-white" />
            </div>
            <div>
              <h2 className={cn('text-sm font-bold', darkMode ? 'text-white' : 'text-dark-900')}>
                Deploy Center
              </h2>
              <p className="text-xs text-dark-400 mt-0.5">
                {deployProjects.length > 0
                  ? `${deployProjects.length} Projekte · ${deployProjects.filter(p => p.status === 'deployed').length} live`
                  : 'Lade ein Projekt hoch, analysiere & deploye es mit KI'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setView('deploy')}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-xl text-xs font-medium hover:shadow-lg hover:shadow-xel-500/20 transition-all"
          >
            <Rocket size={14} /> Deploy öffnen
          </button>
        </div>
      </div>
    </div>
  );
}
