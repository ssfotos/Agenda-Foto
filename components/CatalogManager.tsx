
import React, { useState, useEffect } from 'react';
import { Service, Pack, Supplier, EventType, AppDatabase } from '../types';
import Modal from './Modal';

// Props
interface CatalogManagerProps {
    services: Service[];
    packs: Pack[];
    suppliers: Supplier[];
    eventTypes: EventType[];
    setDb: React.Dispatch<React.SetStateAction<AppDatabase>>;
}

// ServiceFormModal
const ServiceFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (service: Service | Omit<Service, 'id'>) => void;
    service: Service | Omit<Service, 'id'> | null;
    suppliers: Supplier[];
}> = ({ isOpen, onClose, onSave, service, suppliers }) => {
    const [formData, setFormData] = useState(service);

    useEffect(() => { setFormData(service); }, [service]);

    if (!formData) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const numValue = ['price', 'cost'].includes(name) ? parseFloat(value) || 0 : value;
        setFormData(prev => ({...prev!, [name]: numValue }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.name && formData.price >= 0 && formData.category) onSave(formData);
        else alert('Nombre, Precio y Categoría son requeridos.');
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={'id' in formData ? 'Editar Servicio' : 'Nuevo Servicio'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input name="name" value={formData.name} onChange={handleChange} placeholder="Nombre del servicio" className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
                <textarea name="description" value={formData.description || ''} onChange={handleChange} placeholder="Descripción" className="w-full bg-primary p-2 rounded-md border border-gray-600" />
                <div className="grid grid-cols-2 gap-4">
                  <input name="price" value={formData.price} onChange={handleChange} type="number" placeholder="Precio (Venta)" className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
                  <input name="category" value={formData.category} onChange={handleChange} placeholder="Categoría" className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
                </div>
                <select name="supplierId" value={formData.supplierId || ''} onChange={handleChange} className="w-full bg-primary p-2 rounded-md border border-gray-600">
                    <option value="">Proveedor (Opcional)</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {formData.supplierId && (
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Costo del Proveedor</label>
                        <input name="cost" value={formData.cost || ''} onChange={handleChange} type="number" placeholder="Costo (lo que pagas)" className="w-full bg-primary p-2 rounded-md border border-gray-600" />
                    </div>
                )}
                <div className="flex justify-end pt-4">
                    <button type="button" onClick={onClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
                    <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">Guardar</button>
                </div>
            </form>
        </Modal>
    );
};

// PackFormModal
const PackFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (pack: Pack | Omit<Pack, 'id'>) => void;
    pack: Pack | Omit<Pack, 'id'> | null;
    services: Service[];
}> = ({ isOpen, onClose, onSave, pack, services }) => {
    const [formData, setFormData] = useState(pack);

    useEffect(() => { setFormData(pack); }, [pack]);

    if (!formData) return null;

    const handleServiceToggle = (serviceId: string) => {
        const currentServices = formData.services || [];
        const newServices = currentServices.includes(serviceId) ? currentServices.filter(id => id !== serviceId) : [...currentServices, serviceId];
        setFormData(prev => ({ ...prev!, services: newServices }));
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev!, [name]: name === 'price' ? parseFloat(value) || 0 : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.name && formData.price >= 0 && formData.services.length > 0) onSave(formData);
        else alert('Nombre, Precio y al menos un servicio son requeridos.');
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={'id' in formData ? 'Editar Pack' : 'Nuevo Pack'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input name="name" value={formData.name} onChange={handleChange} placeholder="Nombre del pack" className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
                <textarea name="description" value={formData.description || ''} onChange={handleChange} placeholder="Descripción" className="w-full bg-primary p-2 rounded-md border border-gray-600" />
                <input name="price" value={formData.price} onChange={handleChange} type="number" placeholder="Precio" className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
                <h4 className="font-bold">Servicios Incluidos</h4>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto bg-primary p-2 rounded border border-gray-700">
                    {services.map(s => (
                        <label key={s.id} className="flex items-center gap-2 p-1 hover:bg-secondary rounded-md cursor-pointer">
                            <input type="checkbox" checked={formData.services.includes(s.id)} onChange={() => handleServiceToggle(s.id)} className="h-4 w-4 rounded bg-secondary border-gray-600 text-accent focus:ring-accent" />
                            {s.name}
                        </label>
                    ))}
                </div>
                <div className="flex justify-end pt-4">
                    <button type="button" onClick={onClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
                    <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">Guardar</button>
                </div>
            </form>
        </Modal>
    );
};

// EventTypeFormModal
const EventTypeFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (eventType: EventType | Omit<EventType, 'id'>) => void;
    eventType: EventType | Omit<EventType, 'id'> | null;
}> = ({ isOpen, onClose, onSave, eventType }) => {
    const [formData, setFormData] = useState(eventType);
    useEffect(() => { setFormData(eventType); }, [eventType]);
    if (!formData) return null;
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, name: e.target.value });
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (formData.name) onSave(formData); };
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={'id' in formData ? 'Editar Tipo de Evento' : 'Nuevo Tipo de Evento'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input name="name" value={formData.name} onChange={handleChange} placeholder="Nombre del tipo de evento" className="w-full bg-primary p-2 rounded-md border border-gray-600" required />
                <div className="flex justify-end pt-4">
                    <button type="button" onClick={onClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
                    <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">Guardar</button>
                </div>
            </form>
        </Modal>
    );
};


const CatalogManager: React.FC<CatalogManagerProps> = (props) => {
    const [activeTab, setActiveTab] = useState('services');
    const [editingService, setEditingService] = useState<Service | Omit<Service, 'id'> | null>(null);
    const [editingPack, setEditingPack] = useState<Pack | Omit<Pack, 'id'> | null>(null);
    const [editingEventType, setEditingEventType] = useState<EventType | Omit<EventType, 'id'> | null>(null);

    const openServiceModal = (s: Service | null = null) => setEditingService(s || { name: '', price: 0, category: '', description: '', cost: 0 });
    const openPackModal = (p: Pack | null = null) => setEditingPack(p || { name: '', price: 0, description: '', services: [] });
    const openEventTypeModal = (et: EventType | null = null) => setEditingEventType(et || { name: '' });
    
    const handleSaveService = (s: Service | Omit<Service, 'id'>) => {
        props.setDb(db => 'id' in s ? ({...db, services: db.services.map(i => i.id === s.id ? s : i)}) : ({...db, services: [...db.services, {...s, id: `s-${Date.now()}`}]}));
        setEditingService(null);
    }
    const handleDeleteService = (id: string) => window.confirm("¿Seguro?") && props.setDb(db => ({...db, services: db.services.filter(i => i.id !== id)}));
    
    const handleSavePack = (p: Pack | Omit<Pack, 'id'>) => {
        props.setDb(db => 'id' in p ? ({...db, packs: db.packs.map(i => i.id === p.id ? p : i)}) : ({...db, packs: [...db.packs, {...p, id: `p-${Date.now()}`}]}));
        setEditingPack(null);
    }
    const handleDeletePack = (id: string) => window.confirm("¿Seguro?") && props.setDb(db => ({...db, packs: db.packs.filter(i => i.id !== id)}));

     const handleSaveEventType = (et: EventType | Omit<EventType, 'id'>) => {
        props.setDb(db => 'id' in et ? ({...db, eventTypes: db.eventTypes.map(i => i.id === et.id ? et : i)}) : ({...db, eventTypes: [...db.eventTypes, {...et, id: `et-${Date.now()}`}]}));
        setEditingEventType(null);
    }
    const handleDeleteEventType = (id: string) => window.confirm("¿Seguro?") && props.setDb(db => ({...db, eventTypes: db.eventTypes.filter(i => i.id !== id)}));

    return (
        <div>
            <div className="flex justify-between items-center mb-6"><h2 className="text-3xl font-bold">Catálogo</h2></div>
            <div className="mb-6 border-b border-gray-700">
                <nav className="-mb-px flex space-x-4">
                    <button onClick={() => setActiveTab('services')} className={`py-3 px-4 text-lg ${activeTab === 'services' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Servicios</button>
                    <button onClick={() => setActiveTab('packs')} className={`py-3 px-4 text-lg ${activeTab === 'packs' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Packs</button>
                    <button onClick={() => setActiveTab('eventTypes')} className={`py-3 px-4 text-lg ${activeTab === 'eventTypes' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Tipos de Evento</button>
                </nav>
            </div>
            {activeTab === 'services' && (
                <div>
                    <button onClick={() => openServiceModal()} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg mb-4 hover:bg-opacity-80 transition-all">+ Nuevo Servicio</button>
                    <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">{props.services.map(s => (<div key={s.id} className="p-4 border-b border-gray-800 flex justify-between items-center hover:bg-primary"><div><p className="font-semibold">{s.name}</p><p className="text-sm text-text-secondary">{s.category} - ${s.price}</p></div><div className="space-x-2"><button onClick={() => openServiceModal(s)} className="text-accent hover:underline">Editar</button><button onClick={() => handleDeleteService(s.id)} className="text-danger hover:underline">Borrar</button></div></div>))}</div>
                </div>
            )}
            {activeTab === 'packs' && (
                 <div>
                    <button onClick={() => openPackModal()} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg mb-4 hover:bg-opacity-80 transition-all">+ Nuevo Pack</button>
                    <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">{props.packs.map(p => (<div key={p.id} className="p-4 border-b border-gray-800 flex justify-between items-center hover:bg-primary"><div><p className="font-semibold">{p.name}</p><p className="text-sm text-text-secondary">{p.services.length} servicios - ${p.price}</p></div><div className="space-x-2"><button onClick={() => openPackModal(p)} className="text-accent hover:underline">Editar</button><button onClick={() => handleDeletePack(p.id)} className="text-danger hover:underline">Borrar</button></div></div>))}</div>
                </div>
            )}
            {activeTab === 'eventTypes' && (
                 <div>
                    <button onClick={() => openEventTypeModal()} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg mb-4 hover:bg-opacity-80 transition-all">+ Nuevo Tipo</button>
                    <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">{props.eventTypes.map(et => (<div key={et.id} className="p-4 border-b border-gray-800 flex justify-between items-center hover:bg-primary"><p className="font-semibold">{et.name}</p><div className="space-x-2"><button onClick={() => openEventTypeModal(et)} className="text-accent hover:underline">Editar</button><button onClick={() => handleDeleteEventType(et.id)} className="text-danger hover:underline">Borrar</button></div></div>))}</div>
                </div>
            )}
            {editingService && <ServiceFormModal isOpen={!!editingService} onClose={() => setEditingService(null)} onSave={handleSaveService} service={editingService} suppliers={props.suppliers} />}
            {editingPack && <PackFormModal isOpen={!!editingPack} onClose={() => setEditingPack(null)} onSave={handleSavePack} pack={editingPack} services={props.services} />}
            {editingEventType && <EventTypeFormModal isOpen={!!editingEventType} onClose={() => setEditingEventType(null)} onSave={handleSaveEventType} eventType={editingEventType} />}
        </div>
    );
};

export default CatalogManager;