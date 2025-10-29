
import React, { useState, useEffect } from 'react';
import { Event, Payment } from '../types';
import Modal from './Modal';

interface EditReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptData: { payment: Payment; event: Event } | null;
  onSave: (eventId: string, payment: Payment) => void;
}

const EditReceiptModal: React.FC<EditReceiptModalProps> = ({ isOpen, onClose, receiptData, onSave }) => {
  const [formData, setFormData] = useState<Payment | null>(null);

  useEffect(() => {
    if (receiptData) {
      // Deep copy to avoid mutating the original state directly
      setFormData(JSON.parse(JSON.stringify(receiptData.payment)));
    } else {
      setFormData(null);
    }
  }, [receiptData]);

  if (!isOpen || !formData || !receiptData) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      onSave(receiptData.event.id, {...formData, amount});
      onClose();
    } else {
      alert('El monto debe ser un número mayor a cero.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar Recibo">
      <form onSubmit={handleSubmit} className="space-y-4">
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

export default EditReceiptModal;
