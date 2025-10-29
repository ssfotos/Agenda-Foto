
import React, { useState, useMemo } from 'react';
import { Client, Event, EventType, AppDatabase, Service, Pack, Supplier } from '../types';
import EditClientModal from './EditClientModal';
import EditEventModal from './EditEventModal';

interface ClientDetailProps {
  client: Client;
  clients: Client[];
  events: Event[];
  eventTypes: EventType[];
  setDb: React.Dispatch<React.SetStateAction<AppDatabase | null>>;
  onBack: () => void;
  onNewEvent: () => void;
  services: Service[];
  packs: Pack[];
  suppliers: Supplier[];
  deleteEvent: (eventId: string) => void;
}

const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });

const ClientDetail: React.FC<ClientDetailProps> = ({ client, clients, events, eventTypes, setDb, onBack, onNewEvent, services, packs, suppliers, deleteEvent }) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  const getEventTypeName = (id: string) => eventTypes.find(et => et.id === id)?.name || 'N/A';
  
  const handleSaveClient = (updatedClient: Client) => {
      setDb(prevDb => {
          if (!prevDb) return null;
          return {
              ...prevDb,
              clients: prevDb.clients.map(c => c.id === updatedClient.id ? updatedClient : c)
          }
      });
      setIsEditModalOpen(false);
  };
  
  const financialSummary = useMemo(() => {
      let totalContracted = 0;
      let totalPaid = 0;
      events.forEach(event => {
          totalContracted += (event.contractedItems || []).reduce((sum, item) => sum + item.price, 0);
          totalPaid += (event.payments || []).reduce((sum, p) => sum + p.amount, 0);
      });
      return {
          totalContracted,
          totalPaid,
          balance: totalContracted - totalPaid,
      };
  }, [events]);

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
            <button onClick={onBack} className="text-sm text-accent mb-2 hover:underline">&larr; Volver a Clientes</button>
            <h2 className="text-3xl font-bold">{client.name}</h2>
        </div>
        <button onClick={() => setIsEditModalOpen(true)} className="bg-secondary text-accent font-bold py-2 px-4 rounded-lg hover:bg-primary transition-all">
            Editar Ficha
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Client Info */}
        <div className="lg:col-span-1 bg-secondary p-6 rounded-lg shadow-lg space-y-4">
            <h3 className="text-xl font-bold border-b border-gray-700 pb-2">Información de Contacto</h3>
            <div><p className="text-sm text-text-secondary">Teléfono Principal</p><p>{client.phone}</p></div>
            {client.email && <div><p className="text-sm text-text-secondary">Email</p><p>{client.email}</p></div>}
            {client.address && <div><p className="text-sm text-text-secondary">Dirección</p><p>{client.address}</p></div>}
            {client.instagram && <div><p className="text-sm text-text-secondary">Instagram</p><a href={`https://instagram.com/${client.instagram}`} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">@{client.instagram}</a></div>}

            {client.creditBalance && client.creditBalance > 0 && (
                <div className="pt-4">
                    <h4 className="font-bold text-lg text-success">Saldo a Favor</h4>
                    <p className="text-2xl font-bold text-success">{formatCurrency(client.creditBalance)}</p>
                </div>
            )}

            {(client.contacts || []).length > 0 && (
                <div className="pt-4">
                    <h4 className="font-bold text-lg border-b border-gray-700 pb-1 mb-2">Otros Contactos</h4>
                    {client.contacts.map(contact => (
                        <div key={contact.id} className="mb-2 p-2 bg-primary rounded-md">
                            <p className="font-semibold">{contact.name} <span className="text-sm font-normal text-text-secondary">({contact.role})</span></p>
                            <p className="text-sm">{contact.phone}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
        
        {/* Right Column: Events & Finances */}
        <div className="lg:col-span-2 space-y-8">
            <div className="bg-secondary p-6 rounded-lg shadow-lg">
                <h3 className="text-xl font-bold mb-4">Resumen Financiero Total</h3>
                <div className="grid grid-cols-3 gap-4 text-center">
                    <div><p className="text-sm text-text-secondary">Total Contratado</p><p className="font-bold text-2xl">{formatCurrency(financialSummary.totalContracted)}</p></div>
                    <div><p className="text-sm text-text-secondary">Total Pagado</p><p className="font-bold text-2xl text-success">{formatCurrency(financialSummary.totalPaid)}</p></div>
                    <div><p className="text-sm text-text-secondary">Saldo Pendiente</p><p className={`font-bold text-2xl ${financialSummary.balance > 0 ? 'text-danger' : 'text-success'}`}>{formatCurrency(financialSummary.balance)}</p></div>
                </div>
            </div>

            <div className="bg-secondary p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold">Eventos Contratados</h3>
                    <button onClick={onNewEvent} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">+ Nuevo Evento</button>
                </div>
                <div className="space-y-3">
                    {events.length > 0 ? events.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(event => (
                        <div key={event.id} className="p-3 bg-primary rounded-md flex justify-between items-center">
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="font-bold">{getEventTypeName(event.eventTypeId)}</p>
                                    {event.isStaffEvent && <span className="text-xs font-bold bg-accent text-primary px-2 py-0.5 rounded-full">STAFF</span>}
                                </div>
                                <p className="text-sm text-text-secondary">{new Date(event.date).toLocaleDateString('es-AR', { timeZone: 'UTC' })}</p>
                            </div>
                             <button onClick={() => setEditingEvent(event)} className="bg-accent text-primary text-sm font-bold py-1 px-3 rounded-md hover:bg-opacity-80 transition-all">
                                Editar
                            </button>
                        </div>
                    )) : <p className="text-center text-text-secondary">Este cliente no tiene eventos.</p>}
                </div>
            </div>
        </div>
      </div>
      
      {isEditModalOpen && <EditClientModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} client={client} onSave={handleSaveClient} />}

      <EditEventModal
        isOpen={!!editingEvent}
        onClose={() => setEditingEvent(null)}
        event={editingEvent}
        clients={clients}
        eventTypes={eventTypes}
        services={services}
        packs={packs}
        suppliers={suppliers}
        setDb={setDb}
        deleteEvent={deleteEvent}
      />
    </div>
  );
};

export default ClientDetail;