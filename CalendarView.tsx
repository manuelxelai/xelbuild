import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { cn } from '../utils/cn';
import { ChevronLeft, ChevronRight, Plus, X, Clock } from 'lucide-react';

export default function CalendarView() {
  const { darkMode, calendarEvents, addEvent, deleteEvent } = useAppStore();
  const [currentDate, setCurrentDate] = useState(new Date(2026, 0, 1)); // January 2026
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Form
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [eventColor, setEventColor] = useState('#4c6ef5');
  const [description, setDescription] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const adjustedFirstDay = firstDay === 0 ? 6 : firstDay - 1; // Monday start

  const monthNames = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const dayNames = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const colors = ['#4c6ef5', '#20c997', '#ff6b6b', '#ffd43b', '#845ef7', '#ff922b'];

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const formatDate = (day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const handleAddEvent = () => {
    if (!title.trim() || !selectedDate) return;
    addEvent({ title, date: selectedDate, time, color: eventColor, description });
    setTitle(''); setDescription(''); setTime('09:00');
    setShowForm(false);
  };

  const dayEvents = selectedDate ? calendarEvents.filter(e => e.date === selectedDate) : [];

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={cn('text-2xl font-bold', darkMode ? 'text-white' : 'text-dark-900')}>Kalender</h1>
          <p className="text-dark-400 text-sm mt-1">{calendarEvents.length} Events geplant</p>
        </div>
        <button onClick={() => { setSelectedDate(formatDate(1)); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-xl text-sm font-medium hover:shadow-lg transition-all">
          <Plus size={16} /> Neues Event
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar Grid */}
        <div className={cn('lg:col-span-3 rounded-2xl p-5',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-6">
            <button onClick={prevMonth} className={cn('p-2 rounded-xl transition-colors',
              darkMode ? 'hover:bg-dark-700 text-dark-300' : 'hover:bg-dark-50 text-dark-500')}>
              <ChevronLeft size={20} />
            </button>
            <h2 className={cn('text-lg font-bold', darkMode ? 'text-white' : 'text-dark-900')}>
              {monthNames[month]} {year}
            </h2>
            <button onClick={nextMonth} className={cn('p-2 rounded-xl transition-colors',
              darkMode ? 'hover:bg-dark-700 text-dark-300' : 'hover:bg-dark-50 text-dark-500')}>
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 mb-2">
            {dayNames.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-dark-400 uppercase py-2">{d}</div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: adjustedFirstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = formatDate(day);
              const events = calendarEvents.filter(e => e.date === dateStr);
              const isSelected = selectedDate === dateStr;
              const isToday = dateStr === '2026-01-01'; // simulated

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  className={cn(
                    'aspect-square rounded-xl p-1 flex flex-col items-center justify-start transition-all text-sm relative',
                    isSelected
                      ? 'bg-xel-500 text-white shadow-lg shadow-xel-500/30'
                      : isToday
                        ? darkMode ? 'bg-dark-700 text-xel-400 ring-1 ring-xel-500' : 'bg-xel-50 text-xel-700 ring-1 ring-xel-200'
                        : darkMode ? 'text-dark-200 hover:bg-dark-700' : 'text-dark-700 hover:bg-dark-50'
                  )}
                >
                  <span className="font-medium text-xs mt-1">{day}</span>
                  {events.length > 0 && (
                    <div className="flex gap-0.5 mt-1">
                      {events.slice(0, 3).map(e => (
                        <span key={e.id} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: isSelected ? 'white' : e.color }} />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Day Detail / Events */}
        <div className={cn('rounded-2xl p-5',
          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100')}>
          <h3 className={cn('text-sm font-semibold mb-4', darkMode ? 'text-white' : 'text-dark-900')}>
            {selectedDate ? new Date(selectedDate + 'T00:00:00').toLocaleDateString('de', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Datum wählen'}
          </h3>

          {selectedDate ? (
            <>
              {dayEvents.length === 0 ? (
                <p className="text-sm text-dark-400 text-center py-8">Keine Events an diesem Tag</p>
              ) : (
                <div className="space-y-3">
                  {dayEvents.map(event => (
                    <div key={event.id} className={cn('rounded-xl p-3 relative group',
                      darkMode ? 'bg-dark-700' : 'bg-dark-50')}>
                      <div className="absolute top-0 left-0 w-1 h-full rounded-l-xl" style={{ backgroundColor: event.color }} />
                      <div className="pl-2">
                        <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>{event.title}</p>
                        {event.time && (
                          <p className="text-xs text-dark-400 flex items-center gap-1 mt-1">
                            <Clock size={10} /> {event.time} {event.duration && `· ${event.duration} Min.`}
                          </p>
                        )}
                        {event.description && (
                          <p className="text-xs text-dark-400 mt-1">{event.description}</p>
                        )}
                        <button onClick={() => deleteEvent(event.id)}
                          className="text-[10px] text-red-500 hover:text-red-600 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          Löschen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={() => setShowForm(true)}
                className={cn('w-full mt-4 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors',
                  darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-500 hover:bg-dark-200')}>
                <Plus size={14} /> Event hinzufügen
              </button>
            </>
          ) : (
            <p className="text-sm text-dark-400 text-center py-8">Klicke auf einen Tag im Kalender</p>
          )}
        </div>
      </div>

      {/* New Event Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in" onClick={() => setShowForm(false)}>
          <div className={cn('w-full max-w-md rounded-2xl p-6 shadow-2xl',
            darkMode ? 'bg-dark-800' : 'bg-white')} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className={cn('text-lg font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>Neues Event</h2>
              <button onClick={() => setShowForm(false)} className="text-dark-400 hover:text-dark-600"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event-Titel..."
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <div className="grid grid-cols-2 gap-4">
                <input type="date" value={selectedDate || ''} onChange={(e) => setSelectedDate(e.target.value)}
                  className={cn('px-3 py-2.5 rounded-xl text-sm border outline-none',
                    darkMode ? 'bg-dark-700 border-dark-600 text-white' : 'bg-dark-50 border-dark-200')} />
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
                  className={cn('px-3 py-2.5 rounded-xl text-sm border outline-none',
                    darkMode ? 'bg-dark-700 border-dark-600 text-white' : 'bg-dark-50 border-dark-200')} />
              </div>
              <div>
                <label className="text-xs font-medium text-dark-400 uppercase">Farbe</label>
                <div className="flex gap-2 mt-2">
                  {colors.map(c => (
                    <button key={c} onClick={() => setEventColor(c)}
                      className={cn('w-7 h-7 rounded-full transition-all', eventColor === c && 'ring-2 ring-offset-2 scale-110',
                        darkMode && 'ring-offset-dark-800')}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Beschreibung..." rows={2}
                className={cn('w-full px-3 py-2.5 rounded-xl text-sm border outline-none resize-none',
                  darkMode ? 'bg-dark-700 border-dark-600 text-white focus:border-xel-500' : 'bg-dark-50 border-dark-200 focus:border-xel-500')} />
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowForm(false)} className={cn('flex-1 py-2.5 rounded-xl text-sm font-medium',
                  darkMode ? 'bg-dark-700 text-dark-300' : 'bg-dark-100 text-dark-600')}>Abbrechen</button>
                <button onClick={handleAddEvent} className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-xel-500 to-xel-700 text-white">Erstellen</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
