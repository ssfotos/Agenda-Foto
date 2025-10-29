import React, { useState } from 'react';
import { Client, EventType, Event, NewClientPayload } from '../types';
import Modal from './Modal';

interface NewEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  eventTypes: EventType[];
  addEvent: (event: Omit<Event, 'id'>) => void;
  addClient: (client: NewClientPayload) => Client;
}

const NewEventModal: React.FC<NewEventModalProps> = ({ isOpen, onClose, clients, eventTypes, addEvent, addClient }) => {
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [isNewClient, setIsNewClient] = useState(false);
  const [isStaffEvent, setIsStaffEvent] = useState(false);
  const [newEvent, setNewEvent] = useState<Partial<Omit<Event, 'id'>>>({
    date: new Date().toISOString().split('T')[0],
    location: '',
    notes: '',
  });
  const [newClient, setNewClient] = useState<NewClientPayload>({name: '', phone: '', contacts: []});

  const resetForm = () => {
    setSelectedClientId('');
    setIsNewClient(false);
    setIsStaffEvent(false);
    setNewEvent({ date: new Date().toISOString().split('T')[0], location: '', notes: '' });
    setNewClient({name: '', phone: '', contacts: []});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let finalClientId = selectedClientId;
    
    if (isNewClient) {
      if (!newClient.name || !newClient.phone) {
        alert("El nombre y teléfono del nuevo cliente son requeridos.");
        return;
      }
      const createdClient = addClient(newClient);
      finalClientId = createdClient.id;
    }

    if (!finalClientId || !newEvent.eventTypeId || !newEvent.date) {
      alert("Cliente, tipo de evento y fecha son requeridos.");
      return;
    }

    addEvent({
      ...newEvent,
      clientId: finalClientId,
      eventTypeId: newEvent.eventTypeId,
      date: new Date(newEvent.date).toISOString(),
      isStaffEvent: isStaffEvent,
    } as Omit<Event, 'id'>);
    
    alert("Evento creado exitosamente.");
    handleClose();
  };

  const handleEventChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewEvent(prev => ({ ...prev, [name]: value }));
  };
  
  const handleClientFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setNewClient(prev => ({...prev, [name]: value}));
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Crear Nuevo Evento">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Cliente</label>
          <div className="flex gap-2">
            <select 
                value={selectedClientId} 
                onChange={e => { setSelectedClientId(e.target.value); setIsNewClient(false); }} 
                className="w-full bg-primary p-2 rounded-md border border-gray-600"
                disabled={isNewClient}
            >
              <option value="">Seleccionar cliente existente...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button type="button" onClick={() => { setIsNewClient(!isNewClient); setSelectedClientId(''); }} className={`px-3 rounded-md ${isNewClient ? 'bg-accent text-primary' : 'bg-secondary'}`}>
              {isNewClient ? 'Elegir' : 'Nuevo'}
            </button>
          </div>
        </div>
        
        {isNewClient && (
            <div className="p-3 border border-accent/50 rounded-lg bg-primary space-y-2">
                <h4 className="text-accent font-semibold">Datos del Nuevo Cliente</h4>
                <input type="text" name="name" value={newClient.name} onChange={handleClientFormChange} placeholder="Nombre del Cliente*" required={isNewClient} className="w-full bg-secondary p-2 rounded-md border border-gray-600"/>
                <input type="tel" name="phone" value={newClient.phone} onChange={handleClientFormChange} placeholder="Teléfono Principal*" required={isNewClient} className="w-full bg-secondary p-2 rounded-md border border-gray-600"/>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Tipo de Evento</label>
            <select name="eventTypeId" value={newEvent.eventTypeId || ''} onChange={handleEventChange} className="w-full bg-primary p-2 rounded-md border border-gray-600" required>
              <option value="">Seleccionar tipo...</option>
              {eventTypes.map(et => <option key={et.id} value={et.id}>{et.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Fecha del Evento</label>
            <input type="date" name="date" value={newEvent.date ? new Date(newEvent.date).toISOString().split('T')[0] : ''} onChange={handleEventChange} className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Ubicación (Opcional)</label>
          <input type="text" name="location" value={newEvent.location || ''} onChange={handleEventChange} placeholder="Ej: Salón Paraíso" className="w-full bg-primary p-2 rounded-md border border-gray-600" />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Notas (Opcional)</label>
          <textarea name="notes" value={newEvent.notes || ''} onChange={handleEventChange} rows={3} placeholder="Detalles importantes del evento..." className="w-full bg-primary p-2 rounded-md border border-gray-600" />
        </div>
        
        <div>
            <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isStaffEvent} onChange={(e) => setIsStaffEvent(e.target.checked)} className="h-4 w-4 rounded bg-secondary border-gray-600 text-accent focus:ring-accent" />
                <span>Marcar como evento de Staff (interno)</span>
            </label>
        </div>

        <div className="flex justify-end pt-4">
          <button type="button" onClick={handleClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
          <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80">Crear Evento</button>
        </div>
      </form>
    </Modal>
  );
};

export default NewEventModal;