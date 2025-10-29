import React, { useState } from 'react';
import { Supplier, Event, Client, EventType, SupplierPayment } from '../types';
import Modal from './Modal';
import SupplierDetailModal from './SupplierDetailModal';
import ConfirmationModal from './ConfirmationModal';

interface SupplierManagerProps {
  suppliers: Supplier[];
  addSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  updateSupplier: (supplier: Supplier) => void;
  deleteSupplier: (supplierId: string) => void;
  events: Event[];
  clients: Client[];
  eventTypes: EventType[];
  supplierPayments: SupplierPayment[];
  addSupplierPayment: (payment: Omit<SupplierPayment, 'id'>) => void;
  updateSupplierPayment: (payment: SupplierPayment) => void;
  deleteSupplierPayment: (paymentId: string) => void;
  updateEvent: (event: Event) => void;
}

const SupplierManager: React.FC<SupplierManagerProps> = (props) => {
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | Omit<Supplier, 'id'> | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);

  const openFormModal = (supplier: Supplier | null = null) => {
    setEditingSupplier(supplier || { name: '', category: '', contact: '' });
    setIsFormModalOpen(true);
  };
  
  const handleSaveSupplier = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSupplier || !editingSupplier.name) return;

    if ('id' in editingSupplier) {
      props.updateSupplier(editingSupplier);
    } else {
      props.addSupplier(editingSupplier);
    }
    setIsFormModalOpen(false);
    setEditingSupplier(null);
  };

  const openDeleteConfirmation = (supplier: Supplier) => {
    setSupplierToDelete(supplier);
  };
  
  const confirmDelete = () => {
    if (supplierToDelete) {
        props.deleteSupplier(supplierToDelete.id);
        setSupplierToDelete(null);
    }
  };
  
  const openDetailModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
  };
  
  const closeDetailModal = () => {
    setSelectedSupplier(null);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Proveedores</h2>
        <button onClick={() => openFormModal()} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all">
          + Nuevo Proveedor
        </button>
      </div>

      <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-primary">
            <tr>
              <th className="p-4 font-semibold">Nombre</th>
              <th className="p-4 font-semibold">Categoría</th>
              <th className="p-4 font-semibold">Contacto</th>
              <th className="p-4 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {props.suppliers.map(supplier => (
              <tr key={supplier.id} className="border-b border-gray-800 hover:bg-primary">
                <td className="p-4 font-semibold">{supplier.name}</td>
                <td className="p-4 text-text-secondary">{supplier.category}</td>
                <td className="p-4 text-text-secondary">{supplier.contact}</td>
                <td className="p-4 space-x-2">
                  <button onClick={() => openDetailModal(supplier)} className="text-accent hover:underline">Ver C/C</button>
                  <button onClick={() => openFormModal(supplier)} className="text-accent hover:underline">Editar</button>
                  <button onClick={() => openDeleteConfirmation(supplier)} className="text-danger hover:underline">Borrar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
         {props.suppliers.length === 0 && <p className="text-center p-4 text-text-secondary">No hay proveedores registrados.</p>}
      </div>

      {/* Add/Edit Supplier Modal */}
      <Modal isOpen={isFormModalOpen} onClose={() => setIsFormModalOpen(false)} title={editingSupplier && 'id' in editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}>
        {editingSupplier && (
            <form onSubmit={handleSaveSupplier} className="space-y-4">
                <input type="text" value={editingSupplier.name} onChange={e => setEditingSupplier({...editingSupplier, name: e.target.value})} placeholder="Nombre" className="w-full bg-primary p-2 rounded-md border border-gray-600" required/>
                <input type="text" value={editingSupplier.category} onChange={e => setEditingSupplier({...editingSupplier, category: e.target.value})} placeholder="Categoría" className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
                <input type="text" value={editingSupplier.contact} onChange={e => setEditingSupplier({...editingSupplier, contact: e.target.value})} placeholder="Contacto (Email, Teléfono, etc.)" className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
                <div className="flex justify-end pt-4">
                    <button type="button" onClick={() => setIsFormModalOpen(false)} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
                    <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">Guardar</button>
                </div>
            </form>
        )}
      </Modal>

      {/* Detail Modal */}
      {selectedSupplier && (
        <SupplierDetailModal
            isOpen={!!selectedSupplier}
            onClose={closeDetailModal}
            supplier={selectedSupplier}
            events={props.events}
            clients={props.clients}
            eventTypes={props.eventTypes}
            payments={props.supplierPayments.filter(p => p.supplierId === selectedSupplier.id)}
            addPayment={props.addSupplierPayment}
            updatePayment={props.updateSupplierPayment}
            deletePayment={props.deleteSupplierPayment}
            updateEvent={props.updateEvent}
        />
      )}
      
      {/* Delete Confirmation */}
      {supplierToDelete && (
        <ConfirmationModal 
            isOpen={!!supplierToDelete}
            onClose={() => setSupplierToDelete(null)}
            onConfirm={confirmDelete}
            title={`Borrar Proveedor: ${supplierToDelete.name}`}
            message="¿Estás seguro de que quieres borrar este proveedor? Esta acción es irreversible."
        />
      )}

    </div>
  );
};

export default SupplierManager;