import React, { useState } from 'react';
import { Client, Contact, NewClientPayload } from '../types';
import Modal from './Modal';

interface ClientListProps {
  clients: Client[];
  onSelectClient: (clientId: string) => void;
  // FIX: The addClient function creates a new client, so its contacts won't have IDs yet.
  // Using NewClientPayload aligns the prop type with the actual data being passed.
  addClient: (client: NewClientPayload) => void;
}

const ClientList: React.FC<ClientListProps> = ({ clients, onSelectClient, addClient }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newClient, setNewClient] = useState<Omit<NewClientPayload, 'contacts'>>({name: '', phone: '', email: '', address: '', instagram: ''});
  const [newClientContacts, setNewClientContacts] = useState<Omit<Contact, 'id'>[]>(() => Array.from({ length: 3 }, () => ({ role: '', name: '', phone: '', instagram: '' })));

  const filteredClients = clients.filter(client =>
    (client.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (client.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const resetForm = () => {
    setNewClient({name: '', phone: '', email: '', address: '', instagram: ''});
    setNewClientContacts(Array.from({ length: 3 }, () => ({ role: '', name: '', phone: '', instagram: '' })));
  }

  const handleAddContact = () => {
      setNewClientContacts(prev => [...prev, { role: '', name: '', phone: '', instagram: '' }]);
  };
  
  const handleContactChange = (index: number, field: keyof Omit<Contact, 'id'>, value: string) => {
    const updatedContacts = [...newClientContacts];
    updatedContacts[index] = { ...updatedContacts[index], [field]: value };
    setNewClientContacts(updatedContacts);
  };
  
  const handleRemoveContact = (index: number) => {
    setNewClientContacts(prev => prev.filter((_, i) => i !== index));
  }
  
  const handleClientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setNewClient(prev => ({ ...prev, [name]: value }));
  };

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    const validContacts = newClientContacts.filter(c => c.name.trim() !== '' && c.role.trim() !== '');
    
    if (newClient.name && newClient.phone) {
      addClient({ ...newClient, contacts: validContacts });
      setIsModalOpen(false);
      resetForm();
    } else {
      alert("Nombre de Cliente y Teléfono son requeridos.");
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Clientes</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all"
        >
          + Nuevo Cliente
        </button>
      </div>
      
      <div className="mb-6">
        <input
          type="text"
          placeholder="Buscar cliente por nombre o email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-secondary p-3 rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-primary">
            <tr>
              <th className="p-4 font-semibold">Nombre Cliente</th>
              <th className="p-4 font-semibold">Email</th>
              <th className="p-4 font-semibold">Teléfono Principal</th>
              <th className="p-4 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredClients.map(client => (
              <tr key={client.id} className="border-b border-gray-800 hover:bg-primary transition-colors">
                <td className="p-4">{client.name}</td>
                <td className="p-4 text-text-secondary">{client.email || 'N/A'}</td>
                <td className="p-4 text-text-secondary">{client.phone}</td>
                <td className="p-4">
                  <button 
                    onClick={() => onSelectClient(client.id)}
                    className="bg-accent text-primary text-sm font-bold py-1 px-3 rounded-md hover:bg-opacity-80 transition-all">
                    Ver Ficha
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredClients.length === 0 && (
          <p className="p-4 text-center text-text-secondary">No se encontraron clientes.</p>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Agregar Nuevo Cliente">
        <form onSubmit={handleAddClient} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" name="name" value={newClient.name} onChange={handleClientChange} placeholder="Nombre del Cliente*" required className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
            <input type="tel" name="phone" value={newClient.phone} onChange={handleClientChange} placeholder="Teléfono Principal*" required className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
            <input type="email" name="email" value={newClient.email || ''} onChange={handleClientChange} placeholder="Email" className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
            <input type="text" name="address" value={newClient.address || ''} onChange={handleClientChange} placeholder="Dirección" className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
            <input type="text" name="instagram" value={newClient.instagram || ''} onChange={handleClientChange} placeholder="Instagram (sin @)" className="w-full bg-primary p-2 rounded-md border border-gray-600 col-span-2"/>
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="font-semibold text-accent">Contactos Adicionales</h4>
            {newClientContacts.map((contact, index) => (
                <div key={index} className="p-3 border border-gray-700 rounded-lg space-y-2 bg-primary relative">
                    <button type="button" onClick={() => handleRemoveContact(index)} className="absolute top-2 right-2 text-danger hover:text-red-400 font-bold">&times;</button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input type="text" placeholder="Rol (Ej: Novia, Madre)" value={contact.role} onChange={(e) => handleContactChange(index, 'role', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600"/>
                        <input type="text" placeholder="Nombre del contacto" value={contact.name} onChange={(e) => handleContactChange(index, 'name', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600"/>
                        <input type="tel" placeholder="Teléfono" value={contact.phone} onChange={(e) => handleContactChange(index, 'phone', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600"/>
                        <input type="text" placeholder="Instagram (sin @)" value={contact.instagram || ''} onChange={(e) => handleContactChange(index, 'instagram', e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600"/>
                    </div>
                </div>
            ))}
            <button type="button" onClick={handleAddContact} className="text-accent text-sm font-bold hover:underline">+ Agregar otro contacto</button>
          </div>

          <div className="flex justify-end pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary transition-all">Cancelar</button>
            <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all">Guardar Cliente</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ClientList;