import { useAppStore, type ViewType } from '../store/appStore';
import {
  LayoutDashboard, FolderKanban, CheckSquare, Bot, MessageSquare,
  Calendar, StickyNote, BarChart3, Settings, ChevronLeft, ChevronRight, Zap,
  Rocket
} from 'lucide-react';
import { cn } from '../utils/cn';

const navItems: { id: ViewType; label: string; icon: React.ReactNode; badge?: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { id: 'projects', label: 'Projekte', icon: <FolderKanban size={20} /> },
  { id: 'tasks', label: 'Aufgaben', icon: <CheckSquare size={20} /> },
  { id: 'agents', label: 'Agenten', icon: <Bot size={20} /> },
  { id: 'chat', label: 'Chat', icon: <MessageSquare size={20} /> },
  { id: 'deploy', label: 'Deploy', icon: <Rocket size={20} />, badge: 'NEU' },
  { id: 'calendar', label: 'Kalender', icon: <Calendar size={20} /> },
  { id: 'notes', label: 'Notizen', icon: <StickyNote size={20} /> },
  { id: 'analytics', label: 'Analytik', icon: <BarChart3 size={20} /> },
  { id: 'settings', label: 'Einstellungen', icon: <Settings size={20} /> },
];

export default function Sidebar() {
  const { currentView, setView, sidebarCollapsed, toggleSidebar, darkMode, agents } = useAppStore();
  const workingAgents = agents.filter(a => a.status === 'working').length;

  return (
    <aside className={cn(
      'flex flex-col h-screen border-r transition-all duration-300 ease-in-out relative z-20',
      sidebarCollapsed ? 'w-[68px]' : 'w-[240px]',
      darkMode
        ? 'bg-dark-900 border-dark-700'
        : 'bg-white border-dark-200'
    )}>
      {/* Logo */}
      <div className={cn(
        'flex items-center gap-3 px-4 h-16 border-b shrink-0',
        darkMode ? 'border-dark-700' : 'border-dark-200'
      )}>
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-xel-500 to-xel-700 shadow-lg shadow-xel-500/20">
          <Zap size={18} className="text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="animate-fade-in">
            <h1 className={cn('text-lg font-bold tracking-tight', darkMode ? 'text-white' : 'text-dark-900')}>
              XelProd
            </h1>
            <p className="text-[10px] text-dark-400 font-medium -mt-0.5">Produktivitätsplattform</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={cn(
              'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
              sidebarCollapsed && 'justify-center px-0',
              currentView === item.id
                ? darkMode
                  ? 'bg-xel-600/20 text-xel-400'
                  : 'bg-xel-50 text-xel-700'
                : darkMode
                  ? 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
                  : 'text-dark-500 hover:text-dark-800 hover:bg-dark-50'
            )}
            title={sidebarCollapsed ? item.label : undefined}
          >
            <span className={cn(
              'shrink-0',
              currentView === item.id && (darkMode ? 'text-xel-400' : 'text-xel-600')
            )}>
              {item.icon}
            </span>
            {!sidebarCollapsed && <span>{item.label}</span>}
            {!sidebarCollapsed && item.id === 'agents' && workingAgents > 0 && (
              <span className="ml-auto flex items-center gap-1 text-xs bg-accent-500/20 text-accent-600 px-1.5 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-500 animate-pulse" />
                {workingAgents}
              </span>
            )}
            {!sidebarCollapsed && item.badge && (
              <span className="ml-auto text-[9px] font-bold bg-gradient-to-r from-xel-500 to-accent-500 text-white px-1.5 py-0.5 rounded-full">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Collapse button */}
      <div className={cn('px-2 py-3 border-t shrink-0', darkMode ? 'border-dark-700' : 'border-dark-200')}>
        <button
          onClick={toggleSidebar}
          className={cn(
            'flex items-center justify-center w-full py-2 rounded-xl text-sm transition-colors',
            darkMode
              ? 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
              : 'text-dark-400 hover:text-dark-700 hover:bg-dark-50'
          )}
        >
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  );
}
