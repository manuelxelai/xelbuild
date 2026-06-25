import { useAppStore } from '../store/appStore';
import { Search, Bell, Moon, Sun, X } from 'lucide-react';
import { cn } from '../utils/cn';
import { useState, useRef, useEffect } from 'react';

export default function Header() {
  const { darkMode, toggleDarkMode, notifications, markNotificationRead, clearNotifications, searchQuery, setSearchQuery } = useAppStore();
  const [showNotifs, setShowNotifs] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const typeColors: Record<string, string> = {
    success: 'bg-green-500',
    info: 'bg-blue-500',
    warning: 'bg-amber-500',
    error: 'bg-red-500',
  };

  return (
    <header className={cn(
      'h-16 border-b flex items-center justify-between px-6 shrink-0',
      darkMode ? 'bg-dark-900 border-dark-700' : 'bg-white border-dark-200'
    )}>
      {/* Search */}
      <div className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-xl w-80 transition-colors',
        darkMode ? 'bg-dark-800 text-dark-400' : 'bg-dark-50 text-dark-400'
      )}>
        <Search size={16} />
        <input
          type="text"
          placeholder="Suchen... (Projekte, Tasks, Agenten)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={cn(
            'bg-transparent text-sm w-full outline-none placeholder:text-dark-400',
            darkMode ? 'text-dark-100' : 'text-dark-800'
          )}
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="hover:text-dark-600">
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Dark mode toggle */}
        <button
          onClick={toggleDarkMode}
          className={cn(
            'p-2.5 rounded-xl transition-colors',
            darkMode
              ? 'text-dark-400 hover:text-amber-400 hover:bg-dark-800'
              : 'text-dark-400 hover:text-dark-700 hover:bg-dark-50'
          )}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className={cn(
              'p-2.5 rounded-xl transition-colors relative',
              darkMode
                ? 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
                : 'text-dark-400 hover:text-dark-700 hover:bg-dark-50'
            )}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 text-[10px] font-bold bg-red-500 text-white rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className={cn(
              'absolute right-0 top-12 w-80 rounded-2xl border shadow-2xl z-50 animate-fade-in overflow-hidden',
              darkMode ? 'bg-dark-800 border-dark-700' : 'bg-white border-dark-200'
            )}>
              <div className={cn(
                'flex items-center justify-between px-4 py-3 border-b',
                darkMode ? 'border-dark-700' : 'border-dark-100'
              )}>
                <h3 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>
                  Benachrichtigungen
                </h3>
                <button
                  onClick={clearNotifications}
                  className="text-xs text-dark-400 hover:text-dark-600"
                >
                  Alle löschen
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-center text-dark-400 text-sm py-8">Keine Benachrichtigungen</p>
                ) : (
                  notifications.map(n => (
                    <button
                      key={n.id}
                      onClick={() => markNotificationRead(n.id)}
                      className={cn(
                        'w-full text-left px-4 py-3 flex items-start gap-3 transition-colors border-b last:border-0',
                        darkMode ? 'border-dark-700 hover:bg-dark-700' : 'border-dark-50 hover:bg-dark-50',
                        !n.read && (darkMode ? 'bg-dark-750' : 'bg-xel-50/50')
                      )}
                    >
                      <span className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', typeColors[n.type])} />
                      <div className="min-w-0">
                        <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                          {n.title}
                        </p>
                        <p className="text-xs text-dark-400 mt-0.5 line-clamp-2">{n.message}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        <div className={cn(
          'w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ml-1',
          'bg-gradient-to-br from-xel-500 to-accent-500 text-white'
        )}>
          XP
        </div>
      </div>
    </header>
  );
}
