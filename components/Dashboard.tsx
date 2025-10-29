
import React, { useState, useMemo } from 'react';
import { Event, Client, EventType } from '../types';

interface DashboardProps {
  events: Event[];
  clients: Client[];
  eventTypes: EventType[];
}

const Dashboard: React.FC<DashboardProps> = ({ events, clients, eventTypes }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  
  // States for the date picker dropdowns
  const [pickerYear, setPickerYear] = useState(currentDate.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(currentDate.getMonth());

  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'N/A';
  const getEventTypeName = (id: string) => eventTypes.find(et => et.id === id)?.name || 'N/A';
  
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const upcomingEvents = events
    .filter(event => new Date(event.date) >= today)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);
    
  const eventsByDate = useMemo(() => {
    const map = new Map<string, number>();
    events.forEach(event => {
      const eventDate = new Date(event.date);
      // Normalize to UTC date string YYYY-MM-DD
      const dateKey = `${eventDate.getUTCFullYear()}-${String(eventDate.getUTCMonth() + 1).padStart(2, '0')}-${String(eventDate.getUTCDate()).padStart(2, '0')}`;
      map.set(dateKey, (map.get(dateKey) || 0) + 1);
    });
    return map;
  }, [events]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  
  const handleDatePickerChange = () => {
      setCurrentDate(new Date(pickerYear, pickerMonth, 1));
      setIsPickerOpen(false);
  };
  
  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const days = [];
    
    // Adjust for Monday start: getDay() is 0 for Sun, 1 for Mon...
    // We want Mon to be 0.
    let startOffset = firstDayOfMonth.getDay() - 1;
    if (startOffset === -1) startOffset = 6; // Sunday

    for (let i = 0; i < startOffset; i++) {
      days.push({ key: `empty-${i}`, day: null, isToday: false });
    }

    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
      const date = new Date(Date.UTC(year, month, day));
      const isToday = new Date(date.getTime() + date.getTimezoneOffset() * 60000).toDateString() === new Date().toDateString();
      days.push({ key: `${year}-${month}-${day}`, day, isToday, date });
    }
    return days;
  };
  
  const days = generateCalendarDays();
  const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  
  const yearsForPicker = Array.from({ length: 16 }, (_, i) => new Date().getFullYear() - 5 + i);
  const monthsForPicker = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];


  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Calendar */}
      <div className="lg:col-span-2 bg-secondary p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <button onClick={handlePrevMonth} className="p-2 rounded-full hover:bg-primary">&lt;</button>
            <div className="relative">
                <button onClick={() => setIsPickerOpen(!isPickerOpen)} className="font-bold text-xl text-accent capitalize">
                    {currentDate.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
                </button>
                {isPickerOpen && (
                    <div className="absolute top-full mt-2 bg-primary border border-gray-700 rounded-lg p-3 shadow-lg z-10 w-64 -translate-x-1/4">
                        <div className="flex gap-2">
                            <select value={pickerMonth} onChange={e => setPickerMonth(parseInt(e.target.value))} className="w-full bg-secondary p-1 rounded">
                                {monthsForPicker.map((m, i) => <option key={i} value={i}>{m}</option>)}
                            </select>
                            <select value={pickerYear} onChange={e => setPickerYear(parseInt(e.target.value))} className="w-full bg-secondary p-1 rounded">
                                {yearsForPicker.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                        <button onClick={handleDatePickerChange} className="w-full bg-accent text-primary font-bold py-1 mt-2 rounded">Ir</button>
                    </div>
                )}
            </div>
            <button onClick={handleNextMonth} className="p-2 rounded-full hover:bg-primary">&gt;</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekDays.map(day => <div key={day} className="font-semibold text-xs text-text-secondary">{day}</div>)}
          {days.map(({ key, day, isToday, date }) => {
            const dateKey = date ? `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}` : '';
            const eventCount = eventsByDate.get(dateKey) || 0;
            
            let dayClass = 'h-12 w-12 flex items-center justify-center rounded-lg transition-colors';
            if(isToday && eventCount === 0) dayClass += ' bg-gray-300 text-black font-bold';
            if(eventCount === 1) dayClass += ' bg-warning text-primary font-bold';
            if(eventCount >= 2) dayClass += ' bg-danger text-white font-bold';
            
            return (
              <div key={key} className={day ? dayClass : ''}>
                {day}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column */}
      <div className="space-y-8">
        <div className="bg-secondary p-6 rounded-lg shadow-lg">
          <h3 className="text-xl font-bold mb-4">Próximos 5 Eventos</h3>
          {upcomingEvents.length > 0 ? (
            <ul className="space-y-4">
              {upcomingEvents.map(event => (
                <li key={event.id} className="p-3 bg-primary rounded-md">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-bold text-sm">{getEventTypeName(event.eventTypeId)}</p>
                      <p className="text-xs text-text-secondary">{getClientName(event.clientId)}</p>
                    </div>
                    <p className="text-xs font-semibold text-accent">
                      {new Date(event.date).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-secondary">No hay eventos próximos.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;