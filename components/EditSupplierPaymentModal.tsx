
import React, { useState, useEffect } from 'react';
import { SupplierPayment, Event, EventType, Client } from '../types';
import Modal from './Modal';

interface EditSupplierPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: SupplierPayment | null;
  onSave: (payment: SupplierPayment) => void;
  events: Event[];
  eventTypes: EventType[];
  clients: Client[];
}

const EditSupplierPaymentModal: React.FC<EditSupplierPaymentModalProps> = ({ 
  isOpen, onClose, payment, onSave, events, eventTypes, clients
}) => {
  const [formData, setFormData] = useState<SupplierPayment | null>(null);

  useEffect(() => {
    if (payment) {
      // Deep copy to avoid mutating the original state directly
      setFormData(JSON.parse(JSON.stringify(payment)));
    } else {
      setFormData(null);
    }
  }, [payment]);

  if (!isOpen || !formData) return null;
  
  const getEventTypeName = (id: string) => eventTypes.find(et => et.id === id)?.name || 'N/A';
  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'N/A';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => prev ? {
      ...prev,
      [name]: name === 'amount' ? parseFloat(value) || '' : value
    } : null);
  };
  
  const handleDateChange = (dateString: string) => {
      const utcDate = dateString ? new Date(dateString + 'T00:00:00.000Z').toISOString() : new Date().toISOString();
      setFormData(prev => prev ? { ...prev, date: utcDate } : null);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(formData.amount);
    if (formData && !isNaN(amount) && amount > 0) {
      onSave({...formData, amount, eventId: formData.eventId || undefined});
      onClose();
    } else {
      alert("El monto debe ser un número mayor a cero.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar Pago a Proveedor">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Asociar a Evento (Opcional)</label>
          <select name="eventId" value={formData.eventId || ''} onChange={handleChange} className="w-full bg-primary p-2 rounded-md border border-gray-600">
            <option value="">Pago General / No asociar</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>
                {getEventTypeName(e.eventTypeId)} - {getClientName(e.clientId)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Monto</label>
                <input 
                    type="number" 
                    name="amount"
                    value={formData.amount} 
                    onChange={handleChange} 
                    className="w-full bg-primary p-2 rounded-md border border-gray-600"
                    required 
                />
            </div>
             <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Método de Pago</label>
                <input 
                    type="text" 
                    name="method"
                    value={formData.method} 
                    onChange={handleChange} 
                    className="w-full bg-primary p-2 rounded-md border border-gray-600"
                    required 
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Fecha</label>
                <input 
                    type="date" 
                    name="date"
                    value={new Date(formData.date).toISOString().split('T')[0]}
                    onChange={e => handleDateChange(e.target.value)} 
                    className="w-full bg-primary p-2 rounded-md border border-gray-600"
                    required 
                />
            </div>
        </div>
        
        <div className="flex justify-end pt-4">
          <button type="button" onClick={onClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
          <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80">Guardar Cambios</button>
        </div>
      </form>
    </Modal>
  );
};

export default EditSupplierPaymentModal;
