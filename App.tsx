import { useAppStore } from './store/appStore';
import { cn } from './utils/cn';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Projects from './components/Projects';
import Tasks from './components/Tasks';
import Agents from './components/Agents';
import Chat from './components/Chat';
import CalendarView from './components/CalendarView';
import Notes from './components/Notes';
import Analytics from './components/Analytics';
import Deploy from './components/Deploy';
import Settings from './components/Settings';

function MainContent() {
  const { currentView } = useAppStore();

  switch (currentView) {
    case 'dashboard': return <Dashboard />;
    case 'projects': return <Projects />;
    case 'tasks': return <Tasks />;
    case 'agents': return <Agents />;
    case 'chat': return <Chat />;
    case 'deploy': return <Deploy />;
    case 'calendar': return <CalendarView />;
    case 'notes': return <Notes />;
    case 'analytics': return <Analytics />;
    case 'settings': return <Settings />;
    default: return <Dashboard />;
  }
}

export default function App() {
  const { darkMode } = useAppStore();

  return (
    <div className={cn(
      'flex h-screen overflow-hidden font-sans',
      darkMode ? 'bg-dark-950 text-dark-100' : 'bg-dark-50 text-dark-800'
    )}>
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Header />
        <main className={cn(
          'flex-1 overflow-y-auto',
          darkMode ? 'bg-dark-950' : 'bg-dark-50'
        )}>
          <MainContent />
        </main>
      </div>
    </div>
  );
}
