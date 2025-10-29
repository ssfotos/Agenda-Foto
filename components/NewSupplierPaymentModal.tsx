import React, { useState, useMemo } from 'react';
import { Supplier, Event, EventType, Client, SupplierPayment } from '../types';
import Modal from './Modal';

interface NewSupplierPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  suppliers: Supplier[];
  events: Event[];
  eventTypes: EventType[];
  clients: Client[];
  addSupplierPayment: (payment: Omit<SupplierPayment, 'id'>) => void;
  supplierPayments: SupplierPayment[];
}

const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });

const NewSupplierPaymentModal: React.FC<NewSupplierPaymentModalProps> = ({ 
  isOpen, onClose, suppliers, events, eventTypes, clients, addSupplierPayment, supplierPayments
}) => {
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [selectedEventId, setSelectedEventId] = useState(''); // Optional
  const [amount, setAmount] = useState<number | ''>('');
  const [method, setMethod] = useState('Transferencia');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const eventBalances = useMemo(() => {
    if (!selectedSupplierId) return new Map<string, number>();

    const balances = new Map<string, number>();
    events.forEach(event => {
        const expensesForSupplier = (event.expenses || [])
            .filter(exp => exp.supplierId === selectedSupplierId)
            .reduce((sum, exp) => sum + exp.amount, 0);

        const paymentsForSupplier = (supplierPayments || [])
            .filter(p => p.supplierId === selectedSupplierId && p.eventId === event.id)
            .reduce((sum, p) => sum + p.amount, 0);
        
        balances.set(event.id, expensesForSupplier - paymentsForSupplier);
    });
    return balances;
  }, [selectedSupplierId, events, supplierPayments]);

  const resetForm = () => {
    setSelectedSupplierId('');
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
    if (!selectedSupplierId || !amount || amount <= 0) {
      alert("Por favor, selecciona un proveedor e ingresa un monto válido.");
      return;
    }
    addSupplierPayment({
      supplierId: selectedSupplierId,
      eventId: selectedEventId || undefined,
      amount: Number(amount),
      method,
      date: new Date(date).toISOString(),
    });
    alert("Pago a proveedor guardado exitosamente.");
    handleClose();
  };

  const getEventTypeName = (id: string) => eventTypes.find(et => et.id === id)?.name || 'N/A';
  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'N/A';
  const selectedEventBalance = selectedEventId ? eventBalances.get(selectedEventId) : undefined;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Registrar Pago a Proveedor">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Proveedor</label>
          <select value={selectedSupplierId} onChange={e => setSelectedSupplierId(e.target.value)} className="w-full bg-primary p-2 rounded-md border border-gray-600" required>
            <option value="">Seleccionar proveedor...</option>
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Asociar a Evento (Opcional)</label>
          <select value={selectedEventId} onChange={e => setSelectedEventId(e.target.value)} className="w-full bg-primary p-2 rounded-md border border-gray-600" disabled={!selectedSupplierId}>
            <option value="">Pago General / No asociar</option>
            {events.map(e => {
                const balance = eventBalances.get(e.id);
                const balanceText = (balance !== undefined && balance !== 0) ? ` (Saldo: ${formatCurrency(balance)})` : '';
                return (
                    <option key={e.id} value={e.id}>
                        {getEventTypeName(e.eventTypeId)} - {getClientName(e.clientId)}{balanceText}
                    </option>
                )
            })}
          </select>
        </div>
        
        {selectedEventId && selectedEventBalance !== undefined && selectedEventBalance <= 0 && (
            <div className="bg-yellow-900/50 border border-yellow-500 text-yellow-300 text-sm p-2 rounded-md text-center">
                Advertencia: Este evento ya está saldado con este proveedor. Registrar este pago generará un saldo a favor.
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
          <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80">Guardar Pago</button>
        </div>
      </form>
    </Modal>
  );
};

export default NewSupplierPaymentModal;