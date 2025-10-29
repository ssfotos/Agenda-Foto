import React, { useState, useEffect, forwardRef, useRef } from 'react';
import { Event, Client, EventType, AppDatabase, Service, Pack, Supplier, Task, ContractedItem, Payment, Expense, StaffMember } from '../types';
import Modal from './Modal';
import EventPDFReport from './EventPDFReport';
import InternalEventReport from './InternalEventReport';
import ConfirmationModal from './ConfirmationModal';


declare const jspdf: any;
declare const html2canvas: any;

interface EditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: Event | null;
  clients: Client[];
  eventTypes: EventType[];
  services: Service[];
  packs: Pack[];
  suppliers: Supplier[];
  setDb: React.Dispatch<React.SetStateAction<AppDatabase | null>>;
  deleteEvent: (eventId: string) => void;
}

const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });

const EditEventModal: React.FC<EditEventModalProps> = ({ isOpen, onClose, event, clients, eventTypes, services, packs, suppliers, setDb, deleteEvent }) => {
  const [editedEvent, setEditedEvent] = useState<Event | null>(event);
  const [activeTab, setActiveTab] = useState('details');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  const reportClientRef = useRef<HTMLDivElement>(null);
  const reportInternalRef = useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = useState<string | null>(null);


  useEffect(() => {
    // Deep copy to prevent unintended mutations
    setEditedEvent(event ? JSON.parse(JSON.stringify(event)) : null);
    setActiveTab('details'); // Reset tab on new event
  }, [event]);
  
  const generatePdf = async (element: HTMLElement | null, fileName: string) => {
    if (!element) return;
    try {
        const { jsPDF } = jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        const canvas = await html2canvas(element, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        doc.save(fileName);
    } catch (error) { console.error("Error generating PDF:", error); }
    finally {
      setIsPrinting(null);
    }
  };
  
  useEffect(() => {
    if (isPrinting === 'client' && reportClientRef.current) {
      generatePdf(reportClientRef.current, `reporte_cliente_${client?.name.replace(/\s/g, '_')}.pdf`);
    } else if (isPrinting === 'internal' && reportInternalRef.current) {
       generatePdf(reportInternalRef.current, `reporte_interno_${client?.name.replace(/\s/g, '_')}.pdf`);
    }
  }, [isPrinting]);

  if (!isOpen || !editedEvent) return null;

  const client = clients.find(c => c.id === editedEvent.clientId);
  const eventTypeName = eventTypes.find(et => et.id === editedEvent.eventTypeId)?.name || 'N/A';
  
  const handleSave = () => {
      if (!editedEvent) return;
      setDb(prevDb => {
          if (!prevDb) return null;
          return {
              ...prevDb,
              events: prevDb.events.map(e => e.id === editedEvent.id ? editedEvent : e)
          }
      });
      onClose();
  };
  
  const handleConfirmDelete = () => {
    deleteEvent(editedEvent.id);
    setIsDeleteModalOpen(false);
    onClose();
  }
  
  // --- Generic Handler for nested state ---
  const handleNestedChange = <K extends keyof Event>(field: K, value: Event[K]) => {
      setEditedEvent(prev => prev ? { ...prev, [field]: value } : null);
  }

  // --- TAB RENDERERS ---

  const DetailsTab = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div><label className="text-sm text-text-secondary">Cliente</label><p className="font-bold">{client?.name}</p></div>
        <div>
          <label className="text-sm text-text-secondary">Tipo de Evento</label>
          <select value={editedEvent.eventTypeId} onChange={(e) => handleNestedChange('eventTypeId', e.target.value)} className="w-full bg-primary p-2 rounded-md border border-gray-600">
            {eventTypes.map(et => <option key={et.id} value={et.id}>{et.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm text-text-secondary">Fecha</label>
          <input type="date" value={new Date(editedEvent.date).toISOString().split('T')[0]} onChange={e => handleNestedChange('date', new Date(e.target.value).toISOString())} className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
        </div>
        <div>
          <label className="text-sm text-text-secondary">Ubicación</label>
          <input type="text" value={editedEvent.location || ''} onChange={e => handleNestedChange('location', e.target.value)} className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
        </div>
      </div>
      <div>
        <label className="text-sm text-text-secondary">Notas Internas</label>
        <textarea value={editedEvent.notes || ''} onChange={e => handleNestedChange('notes', e.target.value)} rows={4} className="w-full bg-primary p-2 rounded-md border border-gray-600"/>
      </div>
       <div>
            <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editedEvent.isStaffEvent || false} onChange={(e) => handleNestedChange('isStaffEvent', e.target.checked)} className="h-4 w-4 rounded bg-secondary border-gray-600 text-accent focus:ring-accent" />
                <span>Marcar como evento de Staff (interno)</span>
            </label>
        </div>
    </div>
  );
  
  const ContractTab = () => {
      const [customService, setCustomService] = useState({name: '', price: ''});

      const handleAddItem = (item: Service | Pack) => {
          const isPack = 'services' in item;
          const newItem: ContractedItem = {
              id: `ci-${Date.now()}`,
              sourceId: item.id,
              name: item.name,
              description: item.description || '',
              price: item.price,
              cost: 'cost' in item ? item.cost : undefined,
              itemType: isPack ? 'pack' : 'service',
          };
          handleNestedChange('contractedItems', [...(editedEvent.contractedItems || []), newItem]);
      };
      
      const handleAddCustomItem = () => {
          if (!customService.name || !customService.price) return;
          const newItem: ContractedItem = {
              id: `ci-${Date.now()}`,
              name: customService.name,
              description: 'Servicio personalizado',
              price: parseFloat(customService.price),
              itemType: 'custom',
          };
          handleNestedChange('contractedItems', [...(editedEvent.contractedItems || []), newItem]);
          setCustomService({name: '', price: ''});
      };
      
      const handleItemChange = (itemId: string, field: 'price', value: number) => {
          const updatedItems = (editedEvent.contractedItems || []).map(item =>
              item.id === itemId ? { ...item, [field]: value } : item
          );
          handleNestedChange('contractedItems', updatedItems);
      };
      
      const handleRemoveItem = (itemId: string) => {
          const updatedItems = (editedEvent.contractedItems || []).filter(item => item.id !== itemId);
          handleNestedChange('contractedItems', updatedItems);
      };

      const totalContracted = (editedEvent.contractedItems || []).reduce((sum, item) => sum + item.price, 0);

      return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-lg">Items Contratados</h4>
                    <span className="font-bold text-xl">{formatCurrency(totalContracted)}</span>
                  </div>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                      {(editedEvent.contractedItems || []).map(item => (
                          <div key={item.id} className="bg-primary p-2 rounded-md flex items-center gap-2">
                              <span className="flex-1">{item.name}</span>
                              <input type="number" value={item.price} onChange={e => handleItemChange(item.id, 'price', parseFloat(e.target.value) || 0)} className="w-28 bg-secondary p-1 rounded-md text-right border border-gray-600"/>
                              <button onClick={() => handleRemoveItem(item.id)} className="text-danger font-bold">&times;</button>
                          </div>
                      ))}
                  </div>
              </div>
              <div className="space-y-4">
                  <div>
                      <h4 className="font-bold mb-2">Agregar del Catálogo</h4>
                      <select onChange={(e) => handleAddItem([...services, ...packs].find(i => i.id === e.target.value)!)} className="w-full bg-secondary p-2 rounded-md border border-gray-600">
                          <option>Seleccionar...</option>
                          <optgroup label="Servicios">
                              {services.map(s => <option key={s.id} value={s.id}>{s.name} - {formatCurrency(s.price)}</option>)}
                          </optgroup>
                          <optgroup label="Packs">
                               {packs.map(p => <option key={p.id} value={p.id}>{p.name} - {formatCurrency(p.price)}</option>)}
                          </optgroup>
                      </select>
                  </div>
                  <div>
                      <h4 className="font-bold mb-2">Agregar Personalizado</h4>
                      <div className="space-y-2">
                          <input type="text" placeholder="Nombre del item" value={customService.name} onChange={e => setCustomService({...customService, name: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                          <input type="number" placeholder="Precio" value={customService.price} onChange={e => setCustomService({...customService, price: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                          <button onClick={handleAddCustomItem} className="w-full bg-accent text-primary font-bold py-1 rounded-md">Agregar</button>
                      </div>
                  </div>
              </div>
          </div>
      );
  };
  
  const PaymentsTab = () => {
    const [newPayment, setNewPayment] = useState({amount: '', method: 'Transferencia', date: new Date().toISOString().split('T')[0]});

    const handleAddPayment = () => {
        if (!newPayment.amount) return;
        const payment: Payment = {
            id: `pay-${Date.now()}`,
            amount: parseFloat(newPayment.amount),
            method: newPayment.method,
            date: new Date(newPayment.date).toISOString()
        };
        handleNestedChange('payments', [...(editedEvent.payments || []), payment]);
        setNewPayment({amount: '', method: 'Transferencia', date: new Date().toISOString().split('T')[0]});
    };

    const handleRemovePayment = (paymentId: string) => {
        handleNestedChange('payments', (editedEvent.payments || []).filter(p => p.id !== paymentId));
    };

    const totalContracted = (editedEvent.contractedItems || []).reduce((sum, item) => sum + item.price, 0);
    const totalPaid = (editedEvent.payments || []).reduce((sum, p) => sum + p.amount, 0);

    return (
        <div>
             <div className="grid grid-cols-3 gap-4 text-center mb-6 bg-primary p-4 rounded-lg">
                <div><p className="text-sm text-text-secondary">Total Contratado</p><p className="font-bold text-2xl">{formatCurrency(totalContracted)}</p></div>
                <div><p className="text-sm text-text-secondary">Total Pagado</p><p className="font-bold text-2xl text-success">{formatCurrency(totalPaid)}</p></div>
                <div><p className="text-sm text-text-secondary">Saldo</p><p className={`font-bold text-2xl ${totalContracted - totalPaid > 0 ? 'text-danger' : 'text-success'}`}>{formatCurrency(totalContracted - totalPaid)}</p></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <h4 className="font-bold text-lg">Pagos Registrados</h4>
                     <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                         {(editedEvent.payments || []).map(p => (
                             <div key={p.id} className="bg-primary p-2 rounded-md flex justify-between items-center">
                                 <div>
                                     <p className="font-semibold text-success">{formatCurrency(p.amount)}</p>
                                     <p className="text-xs text-text-secondary">{p.method} - {new Date(p.date).toLocaleDateString('es-AR', {timeZone: 'UTC'})}</p>
                                 </div>
                                 <button onClick={() => handleRemovePayment(p.id)} className="text-danger font-bold">&times;</button>
                             </div>
                         ))}
                     </div>
                </div>
                <div className="bg-primary p-4 rounded-lg space-y-3">
                    <h4 className="font-bold text-lg">Registrar Nuevo Pago</h4>
                     <input type="number" placeholder="Monto" value={newPayment.amount} onChange={e => setNewPayment({...newPayment, amount: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                     <input type="text" placeholder="Método" value={newPayment.method} onChange={e => setNewPayment({...newPayment, method: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                     <input type="date" value={newPayment.date} onChange={e => setNewPayment({...newPayment, date: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                     <button onClick={handleAddPayment} className="w-full bg-accent text-primary font-bold py-1 rounded-md">Agregar Pago</button>
                </div>
            </div>
        </div>
    );
  };
  
  const ExpensesTab = () => {
      const [newExpense, setNewExpense] = useState({description: '', amount: '', date: new Date().toISOString().split('T')[0], supplierId: ''});
      const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
      
      const handleAddExpense = () => {
          if (!newExpense.description || !newExpense.amount) return;
          const expense: Expense = {
              id: `exp-${Date.now()}`,
              description: newExpense.description,
              amount: parseFloat(newExpense.amount),
              date: new Date(newExpense.date).toISOString(),
              supplierId: newExpense.supplierId || undefined
          };
          handleNestedChange('expenses', [...(editedEvent.expenses || []), expense]);
          setNewExpense({description: '', amount: '', date: new Date().toISOString().split('T')[0], supplierId: ''});
      };
      
      const handleRemoveExpense = (expenseId: string) => {
          handleNestedChange('expenses', (editedEvent.expenses || []).filter(e => e.id !== expenseId));
      };
      
      const handleStartEdit = (expense: Expense) => {
        setEditingExpense(JSON.parse(JSON.stringify(expense)));
      };

      const handleCancelEdit = () => {
          setEditingExpense(null);
      };

      const handleUpdateExpense = () => {
          if (!editingExpense) return;
          const updatedExpenses = (editedEvent.expenses || []).map(exp => 
              exp.id === editingExpense.id ? editingExpense : exp
          );
          handleNestedChange('expenses', updatedExpenses);
          setEditingExpense(null);
      };

      const handleEditingExpenseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          const { name, value } = e.target;
          setEditingExpense(prev => prev ? {
              ...prev,
              [name]: name === 'amount' ? parseFloat(value) || 0 : value
          } : null);
      }

      const totalExpenses = (editedEvent.expenses || []).reduce((sum, e) => sum + e.amount, 0);

      return (
           <div>
            <div className="text-right mb-4"><span className="font-bold text-lg">Total Gastos: </span><span className="font-bold text-2xl text-danger">{formatCurrency(totalExpenses)}</span></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <h4 className="font-bold text-lg">Gastos Registrados</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {(editedEvent.expenses || []).map(exp => (
                            <div key={exp.id}>
                                {editingExpense?.id === exp.id ? (
                                    <div className="bg-primary p-3 rounded-md border border-accent/50 space-y-2">
                                        <input type="text" name="description" value={editingExpense.description} onChange={handleEditingExpenseChange} className="w-full bg-secondary p-1 rounded-md text-sm"/>
                                        <input type="number" name="amount" value={editingExpense.amount} onChange={handleEditingExpenseChange} className="w-full bg-secondary p-1 rounded-md text-sm"/>
                                        <div className="flex justify-end items-center gap-2 pt-1">
                                            <button onClick={handleCancelEdit} className="text-sm text-text-secondary hover:underline">Cancelar</button>
                                            <button onClick={handleUpdateExpense} className="text-sm bg-accent text-primary font-bold py-1 px-2 rounded-md">Guardar</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bg-primary p-2 rounded-md flex justify-between items-center">
                                        <div>
                                            <p className="font-semibold">{exp.description}</p>
                                            <p className="text-xs text-text-secondary">{suppliers.find(s => s.id === exp.supplierId)?.name || 'Varios'} - {new Date(exp.date).toLocaleDateString('es-AR', {timeZone: 'UTC'})}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <span className="font-bold text-danger">{formatCurrency(exp.amount)}</span>
                                          <button onClick={() => handleStartEdit(exp)} className="text-accent text-xs hover:underline">Editar</button>
                                          <button onClick={() => handleRemoveExpense(exp.id)} className="text-danger font-bold">&times;</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-primary p-4 rounded-lg space-y-3">
                    <h4 className="font-bold text-lg">Registrar Nuevo Gasto</h4>
                    <input type="text" placeholder="Descripción" value={newExpense.description} onChange={e => setNewExpense({...newExpense, description: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                    <input type="number" placeholder="Monto" value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                    <input type="date" value={newExpense.date} onChange={e => setNewExpense({...newExpense, date: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                    <select value={newExpense.supplierId} onChange={e => setNewExpense({...newExpense, supplierId: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600">
                        <option value="">Proveedor (Opcional)</option>
                        {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <button onClick={handleAddExpense} className="w-full bg-accent text-primary font-bold py-1 rounded-md">Agregar Gasto</button>
                </div>
            </div>
        </div>
      );
  };
  
  const TasksTab = () => {
    const [newTaskDesc, setNewTaskDesc] = useState('');
    
    const handleToggleTask = (taskId: string) => {
        const updatedTasks = (editedEvent.tasks || []).map(t => t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t);
        handleNestedChange('tasks', updatedTasks);
    };

    const handleAddTask = () => {
        if (!newTaskDesc.trim()) return;
        const newTask: Task = {
            id: `task-${Date.now()}`,
            description: newTaskDesc.trim(),
            isCompleted: false
        };
        handleNestedChange('tasks', [...(editedEvent.tasks || []), newTask]);
        setNewTaskDesc('');
    };
    
    const handleRemoveTask = (taskId: string) => {
        handleNestedChange('tasks', (editedEvent.tasks || []).filter(t => t.id !== taskId));
    };

    return (
        <div>
            <div className="flex gap-2 mb-4">
                <input type="text" value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)} placeholder="Nueva tarea..." className="flex-1 bg-primary p-2 rounded-md border border-gray-600" />
                <button onClick={handleAddTask} className="bg-accent text-primary font-bold px-4 rounded-md">Agregar</button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                {(editedEvent.tasks || []).map(task => (
                    <div key={task.id} className={`flex items-center gap-3 p-2 rounded-md ${task.isCompleted ? 'bg-green-900/50' : 'bg-primary'}`}>
                        <input type="checkbox" checked={task.isCompleted} onChange={() => handleToggleTask(task.id)} className="h-4 w-4 rounded bg-secondary border-gray-600 text-accent focus:ring-accent" />
                        <span className={`flex-1 ${task.isCompleted ? 'line-through text-text-secondary' : ''}`}>{task.description}</span>
                        <button onClick={() => handleRemoveTask(task.id)} className="text-danger font-bold">&times;</button>
                    </div>
                ))}
                {(!editedEvent.tasks || editedEvent.tasks.length === 0) && <p className="text-center text-text-secondary">No hay tareas.</p>}
            </div>
        </div>
    );
  };
  
  const StaffTab = () => {
    const [newStaff, setNewStaff] = useState({ name: '', role: ''});

    const handleAddStaff = () => {
        if (!newStaff.name || !newStaff.role) return;
        const member: StaffMember = { id: `staff-${Date.now()}`, ...newStaff };
        handleNestedChange('staff', [...(editedEvent.staff || []), member]);
        setNewStaff({name: '', role: ''});
    };
    
    const handleRemoveStaff = (staffId: string) => {
        handleNestedChange('staff', (editedEvent.staff || []).filter(s => s.id !== staffId));
    };

    return (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <h4 className="font-bold text-lg">Personal Asignado</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {(editedEvent.staff || []).map(s => (
                        <div key={s.id} className="bg-primary p-2 rounded-md flex justify-between items-center">
                            <div>
                                <p className="font-semibold">{s.name}</p>
                                <p className="text-xs text-text-secondary">{s.role}</p>
                            </div>
                            <button onClick={() => handleRemoveStaff(s.id)} className="text-danger font-bold">&times;</button>
                        </div>
                    ))}
                </div>
            </div>
            <div className="bg-primary p-4 rounded-lg space-y-3">
                <h4 className="font-bold text-lg">Asignar Personal</h4>
                <input type="text" placeholder="Nombre" value={newStaff.name} onChange={e => setNewStaff({...newStaff, name: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                <input type="text" placeholder="Rol (Ej: Fotógrafo)" value={newStaff.role} onChange={e => setNewStaff({...newStaff, role: e.target.value})} className="w-full bg-secondary p-2 rounded-md border border-gray-600" />
                <button onClick={handleAddStaff} className="w-full bg-accent text-primary font-bold py-1 rounded-md">Asignar</button>
            </div>
        </div>
    );
  };

  return (
    <>
    <Modal isOpen={isOpen} onClose={onClose} title={`Editar Evento: ${eventTypeName} - ${client?.name}`}>
      <div className="space-y-4">
        <div className="border-b border-gray-700">
          <nav className="-mb-px flex space-x-2 overflow-x-auto">
            <button onClick={() => setActiveTab('details')} className={`py-2 px-3 whitespace-nowrap ${activeTab === 'details' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Detalles</button>
            <button onClick={() => setActiveTab('contract')} className={`py-2 px-3 whitespace-nowrap ${activeTab === 'contract' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Contrato</button>
            <button onClick={() => setActiveTab('expenses')} className={`py-2 px-3 whitespace-nowrap ${activeTab === 'expenses' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Gastos</button>
            <button onClick={() => setActiveTab('payments')} className={`py-2 px-3 whitespace-nowrap ${activeTab === 'payments' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Pagos</button>
            <button onClick={() => setActiveTab('tasks')} className={`py-2 px-3 whitespace-nowrap ${activeTab === 'tasks' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Tareas</button>
            <button onClick={() => setActiveTab('staff')} className={`py-2 px-3 whitespace-nowrap ${activeTab === 'staff' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Personal</button>
          </nav>
        </div>

        <div className="min-h-[350px]">
            {activeTab === 'details' && <DetailsTab />}
            {activeTab === 'contract' && <ContractTab />}
            {activeTab === 'payments' && <PaymentsTab />}
            {activeTab === 'expenses' && <ExpensesTab />}
            {activeTab === 'tasks' && <TasksTab />}
            {activeTab === 'staff' && <StaffTab />}
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-gray-700">
          <div className="flex gap-2">
            <button onClick={() => setIsPrinting('client')} disabled={isPrinting !== null} className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-50">Reporte Cliente</button>
            <button onClick={() => setIsPrinting('internal')} disabled={isPrinting !== null} className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg text-sm disabled:opacity-50">Reporte Interno</button>
          </div>
          <div className="flex gap-2">
             <button onClick={() => setIsDeleteModalOpen(true)} className="bg-danger text-white font-bold py-2 px-4 rounded-lg">Borrar</button>
             <button onClick={onClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg">Cancelar</button>
             <button onClick={handleSave} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">Guardar</button>
          </div>
        </div>
      </div>
    </Modal>
    
    <ConfirmationModal 
      isOpen={isDeleteModalOpen} 
      onClose={() => setIsDeleteModalOpen(false)}
      onConfirm={handleConfirmDelete}
      title="Borrar Evento"
      message="¿Estás seguro que quieres borrar este evento? Los pagos de clientes se convertirán en saldo a favor y los pagos a proveedores quedarán como pagos a cuenta."
    />
    
    {isPrinting && client && (
      <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
        {isPrinting === 'client' && <EventPDFReport ref={reportClientRef} event={editedEvent} client={client} eventTypeName={eventTypeName} services={services} packs={packs} />}
        {isPrinting === 'internal' && <InternalEventReport ref={reportInternalRef} event={editedEvent} client={client} eventTypeName={eventTypeName} suppliers={suppliers} />}
      </div>
    )}
    </>
  );
};

export default EditEventModal;