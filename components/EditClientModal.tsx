import React, { useState } from 'react';
import { Client, Contact } from '../types';
import Modal from './Modal';

interface EditClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client;
  onSave: (client: Client) => void;
}

const EditClientModal: React.FC<EditClientModalProps> = ({ isOpen, onClose, client, onSave }) => {
  const [editedClient, setEditedClient] = useState<Client>(client);

  const handleClientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditedClient(prev => ({ ...prev, [name]: value }));
  };

  const handleContactChange = (index: number, field: keyof Omit<Contact, 'id'>, value: string) => {
    const updatedContacts = [...(editedClient.contacts || [])];
    updatedContacts[index] = { ...updatedContacts[index], [field]: value };
    setEditedClient(prev => ({ ...prev, contacts: updatedContacts }));
  };

  const addContact = () => {
    const newContact: Contact = { id: `new-${Date.now()}`, role: '', name: '', phone: '' };
    setEditedClient(prev => ({ ...prev, contacts: [...(prev.contacts || []), newContact] }));
  };

  const removeContact = (id: string) => {
    setEditedClient(prev => ({ ...prev, contacts: (prev.contacts || []).filter(c => c.id !== id) }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editedClient.name && editedClient.phone) {
      // Filter out empty new contacts before saving
      const finalClient = {
          ...editedClient,
          contacts: (editedClient.contacts || []).filter(c => c.name.trim() !== '' && c.role.trim() !== '')
      }
      onSave(finalClient);
    } else {
      alert("Nombre y Teléfono son requeridos.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Editar Cliente: ${client.name}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input type="text" name="name" value={editedClient.name} onChange={handleClientChange} placeholder="Nombre del Cliente*" required className="w-full bg-primary p-2 rounded-md border border-gray-600" />
          <input type="tel" name="phone" value={editedClient.phone} onChange={handleClientChange} placeholder="Teléfono Principal*" required className="w-full bg-primary p-2 rounded-md border border-gray-600" />
          <input type="email" name="email" value={editedClient.email || ''} onChange={handleClientChange} placeholder="Email" className="w-full bg-primary p-2 rounded-md border border-gray-600" />
          <input type="text" name="address" value={editedClient.address || ''} onChange={handleClientChange} placeholder="Dirección" className="w-full bg-primary p-2 rounded-md border border-gray-600" />
          <input type="text" name="instagram" value={editedClient.instagram || ''} onChange={handleClientChange} placeholder="Instagram (sin @)" className="w-full bg-primary p-2 rounded-md border border-gray-600 col-span-2" />
        </div>

        <div className="space-y-3 pt-2">
          <h4 className="font-semibold text-accent">Contactos Adicionales</h4>
          {(editedClient.contacts || []).map((contact, index) => (
            <div key={contact.id} className="p-3 border border-gray-700 rounded-lg space-y-2 bg-primary relative">
              <button type="button" onClick={() => removeContact(contact.id)} className="absolute top-2 right-2 text-danger hover:text-red-400 font-bold">&times;</button>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input type="text" placeholder="Rol" value={contact.role} onChange={e => handleContactChange(index, 'role', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600" />
                <input type="text" placeholder="Nombre" value={contact.name} onChange={e => handleContactChange(index, 'name', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600" />
                <input type="tel" placeholder="Teléfono" value={contact.phone} onChange={e => handleContactChange(index, 'phone', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600" />
                <input type="text" placeholder="Instagram" value={contact.instagram || ''} onChange={e => handleContactChange(index, 'instagram', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600" />
              </div>
            </div>
          ))}
          <button type="button" onClick={addContact} className="text-accent text-sm font-bold hover:underline">+ Agregar contacto</button>
        </div>

        <div className="flex justify-end pt-4">
          <button type="button" onClick={onClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
          <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80">Guardar Cambios</button>
        </div>
      </form>
    </Modal>
  );
};

export default EditClientModal;