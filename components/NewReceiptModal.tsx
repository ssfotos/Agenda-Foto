import React, { useState, useMemo, useEffect } from 'react';
import { Client, Event, EventType, Payment } from '../types';
import Modal from './Modal';

interface NewReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  events: Event[];
  eventTypes: EventType[];
  addClientPayment: (eventId: string, payment: Omit<Payment, 'id'>) => void;
}

const NewReceiptModal: React.FC<NewReceiptModalProps> = ({ isOpen, onClose, clients, events, eventTypes, addClientPayment }) => {
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [method, setMethod] = useState('Transferencia');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const clientEvents = useMemo(() => {
    if (!selectedClientId) return [];
    return events.filter(e => e.clientId === selectedClientId);
  }, [selectedClientId, events]);
  
  // Reset event selection if client changes
  useEffect(() => {
    setSelectedEventId('');
  }, [selectedClientId]);

  const resetForm = () => {
    setSelectedClientId('');
    setSelectedEventId('');
    setAmount('');
    setMethod('Transferencia');
    setDate(new Date().toISOString().split('T')[0]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !amount || amount <= 0) {
      alert("Por favor, complete todos los campos requeridos.");
      return;
    }
    addClientPayment(selectedEventId, {
      amount: Number(amount),
      method,
      date: new Date(date).toISOString(),
    });
    alert("Recibo guardado exitosamente.");
    handleClose();
  };

  const getEventTypeName = (id: string) => eventTypes.find(et => et.id === id)?.name || 'N/A';

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Registrar Nuevo Recibo">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Cliente</label>
          <select value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} className="w-full bg-primary p-2 rounded-md border border-gray-600" required>
            <option value="">Seleccionar cliente...</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {selectedClientId && (
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Evento</label>
            <select value={selectedEventId} onChange={e => setSelectedEventId(e.target.value)} className="w-full bg-primary p-2 rounded-md border border-gray-600" required>
              <option value="">Seleccionar evento...</option>
              {clientEvents.map(e => (
                <option key={e.id} value={e.id}>
                  {getEventTypeName(e.eventTypeId)} - {new Date(e.date).toLocaleDateString('es-AR', {timeZone: 'UTC'})}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Monto</label>
                <input 
                    type="number" 
                    value={amount} 
                    onChange={e => setAmount(parseFloat(e.target.value) || '')} 
                    className="w-full bg-primary p-2 rounded-md border border-gray-600"
                    required 
                />
            </div>
             <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Método de Pago</label>
                <input 
                    type="text" 
                    value={method} 
                    onChange={e => setMethod(e.target.value)} 
                    className="w-full bg-primary p-2 rounded-md border border-gray-600"
                    required 
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Fecha</label>
                <input 
                    type="date" 
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                    className="w-full bg-primary p-2 rounded-md border border-gray-600"
                    required 
                />
            </div>
        </div>
        
        <div className="flex justify-end pt-4">
          <button type="button" onClick={handleClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
          <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80">Guardar Recibo</button>
        </div>
      </form>
    </Modal>
  );
};

export default NewReceiptModal;