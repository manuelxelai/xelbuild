import { useAppStore } from '../store/appStore';
import { cn } from '../utils/cn';
import { CheckCircle2, Zap, BarChart3, Users } from 'lucide-react';

export default function Analytics() {
  const { darkMode, tasks, agents, projects } = useAppStore();

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const byStatus = {
    backlog: tasks.filter(t => t.status === 'backlog').length,
    todo: tasks.filter(t => t.status === 'todo').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    review: tasks.filter(t => t.status === 'review').length,
    done: doneTasks,
  };

  const byPriority = {
    low: tasks.filter(t => t.priority === 'low').length,
    medium: tasks.filter(t => t.priority === 'medium').length,
    high: tasks.filter(t => t.priority === 'high').length,
    critical: tasks.filter(t => t.priority === 'critical').length,
  };

  const totalAgentTasks = agents.reduce((acc, a) => acc + a.tasksCompleted, 0);
  const avgEfficiency = agents.length > 0 ? Math.round(agents.reduce((acc, a) => acc + a.efficiency, 0) / agents.length) : 0;

  const maxStatusCount = Math.max(...Object.values(byStatus), 1);
  const maxPriorityCount = Math.max(...Object.values(byPriority), 1);

  const projectStats = projects.filter(p => !p.archived).map(p => {
    const pTasks = tasks.filter(t => t.projectId === p.id);
    const pDone = pTasks.filter(t => t.status === 'done').length;
    return { ...p, totalTasks: pTasks.length, doneTasks: pDone, progress: pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0 };
  });

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Analytik</h1>
        <p className="text-dark-400 text-sm mt-1">Leistungsübersicht und Statistiken</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Abschlussrate', value: `${completionRate}%`, icon: <CheckCircle2 size={20} />, color: 'from-green-500 to-green-700', sub: `${doneTasks}/${totalTasks} Tasks` },
          { label: 'Agent-Effizienz', value: `${avgEfficiency}%`, icon: <Zap size={20} />, color: 'from-xel-500 to-xel-700', sub: 'Durchschnitt' },
          { label: 'Tasks erledigt', value: totalAgentTasks.toString(), icon: <BarChart3 size={20} />, color: 'from-purple-500 to-purple-700', sub: 'Alle Agenten' },
          { label: 'Aktive Agenten', value: agents.filter(a => a.status === 'working').length.toString(), icon: <Users size={20} />, color: 'from-accent-500 to-accent-600', sub: `von ${agents.length}` },
        ].map(kpi => (
          <div key={kpi.label} className={cn('rounded-2xl p-5',
            darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center text-white bg-gradient-to-br mb-3', kpi.color)}>
              {kpi.icon}
            </div>
            <p className="text-xs text-dark-400 font-medium uppercase tracking-wider">{kpi.label}</p>
            <p className={cn('text-2xl font-bold mt-0.5', darkMode ? 'text-white' : 'text-dark-900')}>{kpi.value}</p>
            <p className="text-xs text-dark-400 mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className={cn('rounded-2xl p-5',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
          <h2 className={cn('text-sm font-semibold mb-5', darkMode ? 'text-white' : 'text-dark-900')}>
            Verteilung nach Status
          </h2>
          <div className="space-y-3">
            {[
              { key: 'backlog', label: 'Backlog', color: 'bg-dark-400', value: byStatus.backlog },
              { key: 'todo', label: 'To Do', color: 'bg-blue-500', value: byStatus.todo },
              { key: 'in_progress', label: 'In Arbeit', color: 'bg-amber-500', value: byStatus.in_progress },
              { key: 'review', label: 'Review', color: 'bg-purple-500', value: byStatus.review },
              { key: 'done', label: 'Erledigt', color: 'bg-green-500', value: byStatus.done },
            ].map(item => (
              <div key={item.key} className="flex items-center gap-3">
                <span className={cn('text-xs font-medium w-20', darkMode ? 'text-dark-300' : 'text-dark-600')}>{item.label}</span>
                <div className="flex-1 h-7 rounded-lg overflow-hidden bg-dark-100 relative">
                  <div className={cn('h-full rounded-lg transition-all duration-700', item.color)}
                    style={{ width: `${(item.value / maxStatusCount) * 100}%` }} />
                  <span className={cn('absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold',
                    darkMode ? 'text-dark-200' : 'text-dark-600')}>
                    {item.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className={cn('rounded-2xl p-5',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
          <h2 className={cn('text-sm font-semibold mb-5', darkMode ? 'text-white' : 'text-dark-900')}>
            Verteilung nach Priorität
          </h2>
          <div className="space-y-3">
            {[
              { key: 'critical', label: 'Kritisch', color: 'bg-red-500', value: byPriority.critical },
              { key: 'high', label: 'Hoch', color: 'bg-amber-500', value: byPriority.high },
              { key: 'medium', label: 'Mittel', color: 'bg-blue-500', value: byPriority.medium },
              { key: 'low', label: 'Niedrig', color: 'bg-dark-400', value: byPriority.low },
            ].map(item => (
              <div key={item.key} className="flex items-center gap-3">
                <span className={cn('text-xs font-medium w-20', darkMode ? 'text-dark-300' : 'text-dark-600')}>{item.label}</span>
                <div className="flex-1 h-7 rounded-lg overflow-hidden bg-dark-100 relative">
                  <div className={cn('h-full rounded-lg transition-all duration-700', item.color)}
                    style={{ width: `${(item.value / maxPriorityCount) * 100}%` }} />
                  <span className={cn('absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold',
                    darkMode ? 'text-dark-200' : 'text-dark-600')}>
                    {item.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Agent Performance */}
      <div className={cn('rounded-2xl p-5',
        darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
        <h2 className={cn('text-sm font-semibold mb-5', darkMode ? 'text-white' : 'text-dark-900')}>
          Agenten-Performance
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map(agent => (
            <div key={agent.id} className={cn('rounded-xl p-4 flex items-center gap-4',
              darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
              <span className="text-3xl">{agent.avatar}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={cn('text-sm font-semibold', darkMode ? 'text-dark-100' : 'text-dark-800')}>{agent.name}</p>
                  <span className={cn('text-lg font-bold',
                    agent.efficiency >= 95 ? 'text-green-500' :
                    agent.efficiency >= 90 ? 'text-xel-500' :
                    'text-amber-500')}>
                    {agent.efficiency}%
                  </span>
                </div>
                <p className="text-xs text-dark-400 mb-2">{agent.role}</p>
                <div className="h-1.5 rounded-full bg-dark-200 overflow-hidden">
                  <div className={cn('h-full rounded-full transition-all duration-700',
                    agent.efficiency >= 95 ? 'bg-green-500' :
                    agent.efficiency >= 90 ? 'bg-xel-500' :
                    'bg-amber-500')}
                    style={{ width: `${agent.efficiency}%` }} />
                </div>
                <p className="text-[10px] text-dark-400 mt-1.5">{agent.tasksCompleted} Tasks erledigt</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Project Progress */}
      <div className={cn('rounded-2xl p-5',
        darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
        <h2 className={cn('text-sm font-semibold mb-5', darkMode ? 'text-white' : 'text-dark-900')}>
          Projektfortschritt
        </h2>
        <div className="space-y-4">
          {projectStats.map(project => (
            <div key={project.id} className="flex items-center gap-4">
              <span className="text-xl shrink-0">{project.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>{project.name}</p>
                  <span className="text-xs font-bold" style={{ color: project.color }}>{project.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-dark-100 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${project.progress}%`, backgroundColor: project.color }} />
                </div>
                <p className="text-[10px] text-dark-400 mt-1">{project.doneTasks}/{project.totalTasks} Tasks abgeschlossen</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
