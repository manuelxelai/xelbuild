import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { cn } from '../utils/cn';
import { Zap, Shield, Bell, Globe, Palette } from 'lucide-react';

function ToggleSwitch({ defaultOn = false }: { defaultOn?: boolean }) {
  const { darkMode } = useAppStore();
  const [on, setOn] = useState(defaultOn);

  return (
    <button onClick={() => setOn(!on)}
      className={cn('relative w-12 h-6 rounded-full transition-colors',
        on ? 'bg-xel-500' : darkMode ? 'bg-dark-600' : 'bg-dark-300')}>
      <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
        on ? 'translate-x-6' : 'translate-x-0.5')} />
    </button>
  );
}

export default function Settings() {
  const { darkMode, toggleDarkMode } = useAppStore();

  const sections = [
    {
      title: 'Erscheinungsbild',
      icon: <Palette size={18} />,
      items: [
        {
          label: 'Dark Mode',
          description: 'Dunkles Farbschema für weniger Augenbelastung',
          action: (
            <button onClick={toggleDarkMode}
              className={cn('relative w-12 h-6 rounded-full transition-colors',
                darkMode ? 'bg-xel-500' : 'bg-dark-300')}>
              <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
                darkMode ? 'translate-x-6' : 'translate-x-0.5')} />
            </button>
          )
        },
      ]
    },
    {
      title: 'Benachrichtigungen',
      icon: <Bell size={18} />,
      items: [
        { label: 'Push-Benachrichtigungen', description: 'Desktop-Benachrichtigungen für wichtige Events', action: <ToggleSwitch defaultOn /> },
        { label: 'E-Mail-Benachrichtigungen', description: 'Tägliche Zusammenfassung per E-Mail', action: <ToggleSwitch /> },
        { label: 'Agent-Updates', description: 'Benachrichtigungen wenn Agenten Tasks abschließen', action: <ToggleSwitch defaultOn /> },
      ]
    },
    {
      title: 'KI & Agenten',
      icon: <Zap size={18} />,
      items: [
        { label: 'Auto-Assign', description: 'Agenten automatisch zu neuen Tasks zuweisen', action: <ToggleSwitch defaultOn /> },
        { label: 'Parallel-Ausführung', description: 'Mehrere Agenten gleichzeitig arbeiten lassen', action: <ToggleSwitch defaultOn /> },
        { label: 'Lern-Modus', description: 'Agenten lernen aus abgeschlossenen Tasks', action: <ToggleSwitch /> },
      ]
    },
    {
      title: 'Sicherheit',
      icon: <Shield size={18} />,
      items: [
        { label: 'Zwei-Faktor-Authentifizierung', description: '2FA für zusätzliche Kontosicherheit', action: <ToggleSwitch /> },
        { label: 'Sitzungs-Timeout', description: 'Automatischer Logout nach Inaktivität', action: <ToggleSwitch defaultOn /> },
      ]
    },
    {
      title: 'Sprache & Region',
      icon: <Globe size={18} />,
      items: [
        { label: 'Sprache', description: 'Anzeigesprache der Anwendung', action: <span className="text-sm text-dark-400">Deutsch 🇩🇪</span> },
        { label: 'Zeitzone', description: 'Lokale Zeitzone für Kalender und Deadlines', action: <span className="text-sm text-dark-400">CET (UTC+1)</span> },
      ]
    },
  ];

  return (
    <div className="p-6 space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Einstellungen</h1>
        <p className="text-dark-400 text-sm mt-1">Passe XelProd an deine Bedürfnisse an</p>
      </div>

      {sections.map(section => (
        <div key={section.title} className={cn('rounded-2xl overflow-hidden',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
          <div className={cn('flex items-center gap-2 px-5 py-3 border-b',
            darkMode ? 'border-dark-700 bg-dark-800' : 'border-dark-100 bg-dark-50')}>
            <span className="text-xel-500">{section.icon}</span>
            <h2 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>{section.title}</h2>
          </div>
          <div>
            {section.items.map((item, idx) => (
              <div key={item.label} className={cn(
                'flex items-center justify-between px-5 py-4',
                idx < section.items.length - 1 && (darkMode ? 'border-b border-dark-700' : 'border-b border-dark-50')
              )}>
                <div>
                  <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>{item.label}</p>
                  <p className="text-xs text-dark-400 mt-0.5">{item.description}</p>
                </div>
                {item.action}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* About */}
      <div className={cn('rounded-2xl p-5 text-center',
        darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-xel-500 to-xel-700 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-xel-500/20">
          <Zap size={24} className="text-white" />
        </div>
        <h3 className={cn('font-bold text-lg', darkMode ? 'text-white' : 'text-dark-900')}>XelProd</h3>
        <p className="text-xs text-dark-400 mt-1">Version 2.0.0 · Intelligente Produktivitätsplattform</p>
        <p className="text-xs text-dark-400 mt-3">
          © 2026 XelProd. Alle Rechte vorbehalten.
        </p>
      </div>
    </div>
  );
}
