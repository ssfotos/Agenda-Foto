import React, { useState, useMemo } from 'react';
import { Event, Client, EventType, Service, Pack, Supplier, AppDatabase } from '../types';
import EditEventModal from './EditEventModal';

type SortConfig = {
  key: keyof FormattedEvent;
  direction: 'ascending' | 'descending';
} | null;

interface FormattedEvent extends Event {
    clientName: string;
    eventTypeName: string;
    isPaid: boolean;
}

interface EventManagerProps {
  events: Event[];
  clients: Client[];
  eventTypes: EventType[];
  services: Service[];
  packs: Pack[];
  suppliers: Supplier[];
  setDb: React.Dispatch<React.SetStateAction<AppDatabase | null>>;
  deleteEvent: (eventId: string) => void;
}

const EventManager: React.FC<EventManagerProps> = (props) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'ascending' });
  const [activeTab, setActiveTab] = useState<'active' | 'finished'>('active');
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });


  const getClientName = (id: string) => props.clients.find(c => c.id === id)?.name || 'N/A';
  const getEventTypeName = (id: string) => props.eventTypes.find(et => et.id === id)?.name || 'N/A';

  const formattedAndFilteredEvents = useMemo(() => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    let allFormattedEvents: FormattedEvent[] = props.events.map(event => {
        const totalContracted = (event.contractedItems || []).reduce((sum, item) => sum + item.price, 0);
        const totalPaid = (event.payments || []).reduce((sum, p) => sum + p.amount, 0);
        const isPaid = totalContracted > 0 && totalPaid >= totalContracted;

        return {
            ...event,
            clientName: getClientName(event.clientId),
            eventTypeName: getEventTypeName(event.eventTypeId),
            isPaid,
        };
    });

    // 1. Tab filter
    let filteredEvents = allFormattedEvents.filter(event => {
        const eventDate = new Date(event.date);
        if (activeTab === 'active') {
            return eventDate >= today;
        } else { // 'finished'
            return eventDate < today;
        }
    });

    // 2. Date range filter
    if (dateFilter.from) {
        const fromDate = new Date(dateFilter.from + 'T00:00:00.000Z');
        filteredEvents = filteredEvents.filter(event => new Date(event.date) >= fromDate);
    }
    if (dateFilter.to) {
        const toDate = new Date(dateFilter.to + 'T23:59:59.999Z');
        filteredEvents = filteredEvents.filter(event => new Date(event.date) <= toDate);
    }
    
    // 3. Search term filter
    if (searchTerm) {
        const search = searchTerm.toLowerCase();
        filteredEvents = filteredEvents.filter(event => 
            event.clientName.toLowerCase().includes(search) || 
            event.eventTypeName.toLowerCase().includes(search)
        );
    }

    // 4. Sorting
    if (sortConfig !== null) {
      filteredEvents.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        
        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }

    return filteredEvents;
  }, [props.events, searchTerm, props.clients, props.eventTypes, sortConfig, activeTab, dateFilter]);

  const requestSort = (key: keyof FormattedEvent) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIndicator = (key: keyof FormattedEvent) => {
    if (!sortConfig || sortConfig.key !== key) return null;
    return sortConfig.direction === 'ascending' ? '▲' : '▼';
  }

  const openEditModal = (event: Event) => {
    setSelectedEvent(event);
  };

  const closeEditModal = () => {
    setSelectedEvent(null);
  };
  
  const SortableHeader: React.FC<{ sortKey: keyof FormattedEvent, label: string }> = ({ sortKey, label }) => (
    <th className="p-4 font-semibold cursor-pointer whitespace-nowrap" onClick={() => requestSort(sortKey)}>
        {label} {getSortIndicator(sortKey)}
    </th>
  );


  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Eventos</h2>

      <div className="mb-6 border-b border-gray-700">
        <nav className="-mb-px flex space-x-4">
          <button onClick={() => setActiveTab('active')} className={`py-3 px-4 text-lg ${activeTab === 'active' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Próximos</button>
          <button onClick={() => setActiveTab('finished')} className={`py-3 px-4 text-lg ${activeTab === 'finished' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Finalizados</button>
        </nav>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6 items-center">
        <input
            type="text"
            placeholder="Buscar evento por cliente o tipo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full md:flex-1 bg-secondary p-3 rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="flex items-center gap-2">
            <label htmlFor="fromDate" className="text-sm text-text-secondary">Desde:</label>
            <input id="fromDate" type="date" value={dateFilter.from} onChange={e => setDateFilter(prev => ({...prev, from: e.target.value}))} className="bg-secondary p-2 rounded-lg border border-gray-700" />
        </div>
        <div className="flex items-center gap-2">
            <label htmlFor="toDate" className="text-sm text-text-secondary">Hasta:</label>
            <input id="toDate" type="date" value={dateFilter.to} onChange={e => setDateFilter(prev => ({...prev, to: e.target.value}))} className="bg-secondary p-2 rounded-lg border border-gray-700" />
        </div>
        <button onClick={() => setDateFilter({ from: '', to: '' })} className="bg-secondary text-text-primary py-2 px-3 rounded-lg hover:bg-primary text-sm">Limpiar</button>
      </div>

      <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-primary">
            <tr>
              <SortableHeader sortKey="date" label="Fecha" />
              <SortableHeader sortKey="eventTypeName" label="Evento" />
              <SortableHeader sortKey="clientName" label="Cliente" />
              <th className="p-4 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {formattedAndFilteredEvents.map(event => (
              <tr key={event.id} className="border-b border-gray-800 hover:bg-primary transition-colors">
                <td className="p-4 whitespace-nowrap">{new Date(event.date).toLocaleDateString('es-AR', { timeZone: 'UTC' })}</td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                      <span>{getEventTypeName(event.eventTypeId)}</span>
                      {event.isPaid && <span title="Evento 100% Pagado" className="h-3 w-3 bg-success rounded-full flex-shrink-0"></span>}
                      {event.isStaffEvent && <span className="text-xs font-bold bg-accent text-primary px-2 py-0.5 rounded-full">STAFF</span>}
                  </div>
                </td>
                <td className="p-4 text-text-secondary">{getClientName(event.clientId)}</td>
                <td className="p-4">
                  <button onClick={() => openEditModal(event)} className="bg-accent text-primary text-sm font-bold py-1 px-3 rounded-md hover:bg-opacity-80 transition-all">
                    Ver / Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {formattedAndFilteredEvents.length === 0 && (
          <p className="p-4 text-center text-text-secondary">No se encontraron eventos con los filtros actuales.</p>
        )}
      </div>

      <EditEventModal 
        isOpen={!!selectedEvent}
        onClose={closeEditModal}
        event={selectedEvent}
        {...props}
      />
    </div>
  );
};

export default EventManager;
