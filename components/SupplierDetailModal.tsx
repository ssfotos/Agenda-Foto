import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Supplier, SupplierPayment, Event, Client, EventType, Expense } from '../types';
import Modal from './Modal';
import SupplierPDFReport from './SupplierPDFReport';

// These declare global variables loaded from script tags in index.html
declare const jspdf: any;
declare const html2canvas: any;

interface SupplierDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier;
  events: Event[];
  clients: Client[];
  eventTypes: EventType[];
  payments: SupplierPayment[];
  addPayment: (payment: Omit<SupplierPayment, 'id'>) => void;
  updatePayment: (payment: SupplierPayment) => void;
  deletePayment: (paymentId: string) => void;
  updateEvent: (event: Event) => void;
}

type SortConfig = { key: string; direction: 'ascending' | 'descending' } | null;


// Helper to format currency
const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });
const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('es-AR', { timeZone: 'UTC' });


const SupplierDetailModal: React.FC<SupplierDetailModalProps> = ({
  isOpen, onClose, supplier, events, clients, eventTypes, payments, addPayment, updatePayment, deletePayment, updateEvent
}) => {
  const [activeTab, setActiveTab] = useState('pending');
  const [editingPayment, setEditingPayment] = useState<SupplierPayment | Omit<SupplierPayment, 'id'> | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  
  // New states for filtering and sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'ascending' });

  const getClientName = (clientId: string) => clients.find(c => c.id === clientId)?.name || 'N/A';
  const getEventTypeName = (eventTypeId: string) => eventTypes.find(et => et.id === eventTypeId)?.name || 'N/A';
  
  // Reset sorting when tab changes
  useEffect(() => {
    if (activeTab === 'pending') setSortConfig({ key: 'date', direction: 'ascending' });
    else if (activeTab === 'paid') setSortConfig({ key: 'date', direction: 'descending' });
    else if (activeTab === 'payments') setSortConfig({ key: 'date', direction: 'descending' });
  }, [activeTab]);


  const supplierExpenses = useMemo(() => {
    const allExpenses: (Expense & { event: Event })[] = [];
    events.forEach(event => {
      (event.expenses || []).forEach(expense => {
        if (expense.supplierId === supplier.id) {
          allExpenses.push({ ...expense, event });
        }
      });
    });
    return allExpenses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [events, supplier.id]);

  const summary = useMemo(() => {
    const totalOwed = supplierExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = totalOwed - totalPaid;
    return { totalOwed, totalPaid, balance };
  }, [supplierExpenses, payments]);
  
  const detailedAccount = useMemo(() => {
    const pendingEvents: any[] = [];
    const paidEvents: any[] = [];
    
    const eventDataMap = new Map<string, { event: Event; expenses: Expense[]; totalOwed: number }>();
    events.forEach(event => {
        const eventExpenses = (event.expenses || []).filter(e => e.supplierId === supplier.id);
        if (eventExpenses.length > 0) {
            const totalOwed = eventExpenses.reduce((sum, e) => sum + e.amount, 0);
            eventDataMap.set(event.id, { event, expenses: eventExpenses, totalOwed });
        }
    });

    const eventPaymentsMap = new Map<string, { payments: SupplierPayment[]; totalPaid: number }>();
    payments.forEach(payment => {
        if (payment.eventId) {
            if (!eventPaymentsMap.has(payment.eventId)) {
                eventPaymentsMap.set(payment.eventId, { payments: [], totalPaid: 0 });
            }
            const data = eventPaymentsMap.get(payment.eventId)!;
            data.payments.push(payment);
            data.totalPaid += payment.amount;
        }
    });

    eventDataMap.forEach((data, eventId) => {
        const paymentData = eventPaymentsMap.get(eventId) || { payments: [], totalPaid: 0 };
        const balance = data.totalOwed - paymentData.totalPaid;
        const fullEventData = {
            id: eventId,
            date: data.event.date,
            event: {
                ...data.event,
                clientName: getClientName(data.event.clientId),
                eventTypeName: getEventTypeName(data.event.eventTypeId)
            },
            expenses: data.expenses,
            payments: paymentData.payments,
            totalOwed: data.totalOwed,
            totalPaid: paymentData.totalPaid,
            balance
        };

        if (balance > 0.001) pendingEvents.push(fullEventData);
        else paidEvents.push(fullEventData);
    });

    return { pendingEvents, paidEvents, allPayments: [...payments] };
  }, [events, payments, supplier.id, clients, eventTypes]);
  
  const filteredAndSortedData = useMemo(() => {
      let items: any[] = [];
      if (activeTab === 'pending') items = detailedAccount.pendingEvents;
      if (activeTab === 'paid') items = detailedAccount.paidEvents;
      if (activeTab === 'payments') items = detailedAccount.allPayments;

      if (dateFilter.from) {
          const fromDate = new Date(dateFilter.from + 'T00:00:00.000Z');
          items = items.filter(item => new Date(item.date || item.event?.date) >= fromDate);
      }
      if (dateFilter.to) {
          const toDate = new Date(dateFilter.to + 'T23:59:59.999Z');
          items = items.filter(item => new Date(item.date || item.event?.date) <= toDate);
      }
      if (searchTerm) {
          const search = searchTerm.toLowerCase();
          items = items.filter(item => {
              if (activeTab === 'payments') {
                  const event = events.find(e => e.id === item.eventId);
                  const eventName = event ? `${getEventTypeName(event.eventTypeId)} - ${getClientName(event.clientId)}` : 'pago general';
                  return item.method.toLowerCase().includes(search) || eventName.toLowerCase().includes(search);
              } else {
                  return item.event.clientName.toLowerCase().includes(search) || item.event.eventTypeName.toLowerCase().includes(search);
              }
          });
      }
      if (sortConfig !== null) {
          items.sort((a, b) => {
              let aValue: any, bValue: any;
              const key = sortConfig.key;

              if (key === 'date') { aValue = new Date(a.date || a.event.date).getTime(); bValue = new Date(b.date || b.event.date).getTime(); } 
              else if (key === 'clientName') { aValue = a.event.clientName; bValue = b.event.clientName; } 
              else if (key === 'eventName') { 
                  if(activeTab === 'payments'){
                    const eventA = events.find(e => e.id === a.eventId); aValue = eventA ? getEventTypeName(eventA.eventTypeId) : 'AAA';
                    const eventB = events.find(e => e.id === b.eventId); bValue = eventB ? getEventTypeName(eventB.eventTypeId) : 'AAA';
                  } else {
                    aValue = a.event.eventTypeName; bValue = b.event.eventTypeName;
                  }
              }
              else { aValue = a[key]; bValue = b[key]; }

              if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
              if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
              return 0;
          });
      }
      return items;
  }, [detailedAccount, activeTab, searchTerm, dateFilter, sortConfig, events, getClientName, getEventTypeName]);


  const formattedExpensesForReport = useMemo(() => {
    return supplierExpenses.map(exp => ({ ...exp, clientName: getClientName(exp.event.clientId), eventName: getEventTypeName(exp.event.eventTypeId), eventDate: exp.event.date, eventId: exp.event.id }));
  }, [supplierExpenses, getClientName, getEventTypeName]);

  const generatePdf = async () => { setIsExporting(true); };
  
  useEffect(() => {
    if (!isExporting || !reportRef.current) return;
    const exportAsync = async () => {
        try {
            const { jsPDF } = jspdf;
            const doc = new jsPDF('p', 'mm', 'a4');
            const canvas = await html2canvas(reportRef.current, { scale: 2 });
            const imgData = canvas.toDataURL('image/png');
            const pdfWidth = doc.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            doc.save(`cuenta_corriente_${supplier.name.replace(/\s/g, '_')}.pdf`);
        } catch (error) { console.error("Error al generar el PDF:", error); alert("Hubo un error al generar el PDF."); } 
        finally { setIsExporting(false); }
    }
    const timer = setTimeout(exportAsync, 100);
    return () => clearTimeout(timer);
  }, [isExporting, supplier.name]);

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment || editingPayment.amount <= 0) { alert("El monto del pago debe ser mayor a cero."); return; }
    if ('id' in editingPayment) { updatePayment(editingPayment); } 
    else { addPayment({ ...editingPayment, supplierId: supplier.id }); }
    setEditingPayment(null);
  };
  
  const handlePaymentFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!editingPayment) return;
    const { name, value } = e.target;
    setEditingPayment(prev => ({ ...prev!, [name]: name === 'amount' ? parseFloat(value) || 0 : value }));
  };
  
  const handlePaymentDateChange = (dateString: string) => {
    if (!editingPayment) return;
    const utcDate = dateString ? new Date(dateString + 'T00:00:00Z').toISOString() : new Date().toISOString();
    setEditingPayment(prev => ({ ...prev!, date: utcDate }));
  };

  const openNewPaymentForm = () => {
    setEditingPayment({ supplierId: supplier.id, amount: 0, date: new Date().toISOString(), method: 'Transferencia', eventId: '' });
  };
  
  const requestSort = (key: string) => {
      let direction: 'ascending' | 'descending' = 'ascending';
      if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
          direction = 'descending';
      }
      setSortConfig({ key, direction });
  };
  
  const SortableHeader: React.FC<{ sortKey: string, label: string, className?: string }> = ({ sortKey, label, className }) => {
      const isSorted = sortConfig?.key === sortKey;
      const direction = isSorted ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : '';
      return <th className={`p-2 font-semibold cursor-pointer whitespace-nowrap ${className}`} onClick={() => requestSort(sortKey)}>{label} {direction}</th>;
  };

  const balanceLabel = summary.balance >= 0 ? 'SALDO DEUDOR' : 'SALDO A FAVOR';
  const balanceColor = summary.balance > 0 ? 'text-warning' : 'text-success';

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title={`Cuenta Corriente: ${supplier.name}`}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-primary p-3 rounded-lg text-center"><div className="text-xs text-text-secondary">TOTAL ADEUDADO</div><div className="font-bold text-lg">{formatCurrency(summary.totalOwed)}</div></div>
            <div className="bg-primary p-3 rounded-lg text-center"><div className="text-xs text-text-secondary">TOTAL PAGADO</div><div className="font-bold text-lg text-success">{formatCurrency(summary.totalPaid)}</div></div>
            <div className="bg-primary p-3 rounded-lg text-center"><div className="text-xs text-text-secondary">{balanceLabel}</div><div className={`font-bold text-lg ${balanceColor}`}>{formatCurrency(Math.abs(summary.balance))}</div></div>
          </div>
          
          <div className="border-b border-gray-700">
            <nav className="-mb-px flex space-x-4">
                <button onClick={() => setActiveTab('pending')} className={`py-2 px-3 ${activeTab === 'pending' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Pendientes</button>
                <button onClick={() => setActiveTab('paid')} className={`py-2 px-3 ${activeTab === 'paid' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Saldados</button>
                <button onClick={() => setActiveTab('payments')} className={`py-2 px-3 ${activeTab === 'payments' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Pagos y Saldo</button>
            </nav>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4 py-2 items-center">
              <input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full md:flex-1 bg-primary p-2 rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-accent" />
              <div className="flex items-center gap-2"><label className="text-sm">Desde:</label><input type="date" value={dateFilter.from} onChange={e => setDateFilter(prev => ({...prev, from: e.target.value}))} className="bg-primary p-2 rounded-lg border border-gray-600" /></div>
              <div className="flex items-center gap-2"><label className="text-sm">Hasta:</label><input type="date" value={dateFilter.to} onChange={e => setDateFilter(prev => ({...prev, to: e.target.value}))} className="bg-primary p-2 rounded-lg border border-gray-600" /></div>
              <button onClick={() => { setDateFilter({ from: '', to: '' }); setSearchTerm(''); }} className="bg-secondary text-text-primary py-2 px-3 rounded-lg hover:bg-primary text-sm">Limpiar</button>
          </div>
          
          <div className="min-h-[300px] max-h-[50vh] overflow-y-auto pr-2">
            {activeTab === 'pending' && (
                <table className="w-full text-left text-sm">
                    <thead className="bg-primary sticky top-0"><tr>
                        <SortableHeader sortKey="date" label="Fecha Evento" />
                        <SortableHeader sortKey="eventName" label="Evento" />
                        <SortableHeader sortKey="clientName" label="Cliente" />
                        <SortableHeader sortKey="balance" label="Saldo" className="text-right" />
                    </tr></thead>
                    <tbody>
                        {filteredAndSortedData.length > 0 ? filteredAndSortedData.map(item => (
                            <tr key={item.id} className="border-b border-gray-800 hover:bg-primary/50">
                                <td className="p-2">{formatDate(item.event.date)}</td>
                                <td className="p-2">{item.event.eventTypeName}</td>
                                <td className="p-2 text-text-secondary">{item.event.clientName}</td>
                                <td className="p-2 text-right font-bold text-warning">{formatCurrency(item.balance)}</td>
                            </tr>
                        )) : <tr><td colSpan={4} className="text-text-secondary text-center py-8">No hay servicios pendientes de pago.</td></tr>}
                    </tbody>
                </table>
            )}
            {activeTab === 'paid' && (
                 <table className="w-full text-left text-sm">
                    <thead className="bg-primary sticky top-0"><tr>
                        <SortableHeader sortKey="date" label="Fecha Evento" />
                        <SortableHeader sortKey="eventName" label="Evento" />
                        <SortableHeader sortKey="clientName" label="Cliente" />
                        <SortableHeader sortKey="totalOwed" label="Total" className="text-right"/>
                    </tr></thead>
                    <tbody>
                        {filteredAndSortedData.length > 0 ? filteredAndSortedData.map(item => (
                            <tr key={item.id} className="border-b border-gray-800 hover:bg-primary/50">
                                <td className="p-2">{formatDate(item.event.date)}</td>
                                <td className="p-2">{item.event.eventTypeName}</td>
                                <td className="p-2 text-text-secondary">{item.event.clientName}</td>
                                <td className="p-2 text-right text-success">{formatCurrency(item.totalOwed)}</td>
                            </tr>
                        )) : <tr><td colSpan={4} className="text-text-secondary text-center py-8">No hay servicios saldados.</td></tr>}
                    </tbody>
                </table>
            )}
             {activeTab === 'payments' && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row justify-end items-center gap-2">
                        <button onClick={generatePdf} disabled={isExporting} className="w-full sm:w-auto bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50">{isExporting ? 'Generando...' : 'Exportar PDF'}</button>
                        <button onClick={openNewPaymentForm} className="w-full sm:w-auto bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all">+ Nuevo Pago</button>
                    </div>
                    {editingPayment && (
                        <form onSubmit={handleSavePayment} className="bg-primary p-4 rounded-lg space-y-3 border border-accent/50">
                        <h4 className="font-semibold text-accent">{ 'id' in editingPayment ? 'Editar Pago' : 'Registrar Nuevo Pago'}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <input type="number" name="amount" placeholder="Monto" value={editingPayment.amount} onChange={handlePaymentFormChange} className="bg-secondary p-2 rounded-md border border-gray-600" />
                            <input type="text" name="method" placeholder="Método" value={editingPayment.method} onChange={handlePaymentFormChange} className="bg-secondary p-2 rounded-md border border-gray-600" />
                            <input type="date" name="date" value={new Date(editingPayment.date).toISOString().split('T')[0]} onChange={e => handlePaymentDateChange(e.target.value)} className="bg-secondary p-2 rounded-md border border-gray-600" />
                            <select name="eventId" value={editingPayment.eventId || ''} onChange={handlePaymentFormChange} className="bg-secondary p-2 rounded-md border border-gray-600">
                                <option value="">Pago General (Saldo a Favor)</option>
                                {events.map(e => <option key={e.id} value={e.id}>{getEventTypeName(e.eventTypeId)} - {getClientName(e.clientId)}</option>)}
                            </select>
                        </div>
                        <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditingPayment(null)} className="bg-secondary py-1 px-3 rounded-md">Cancelar</button><button type="submit" className="bg-accent text-primary font-bold py-1 px-3 rounded-md">Guardar</button></div>
                        </form>
                    )}
                    <table className="w-full text-left text-sm">
                        <thead className="bg-primary sticky top-0"><tr>
                            <SortableHeader sortKey="date" label="Fecha" />
                            <SortableHeader sortKey="eventName" label="Evento Asociado" />
                            <SortableHeader sortKey="method" label="Método" />
                            <SortableHeader sortKey="amount" label="Monto" className="text-right" />
                            <th className="p-2 font-semibold">Acciones</th>
                        </tr></thead>
                        <tbody>
                            {filteredAndSortedData.length > 0 ? filteredAndSortedData.map(p => (
                                <tr key={p.id} className="border-b border-gray-800 hover:bg-primary/50">
                                    <td className="p-2">{formatDate(p.date)}</td>
                                    <td className="p-2 text-text-secondary">{p.eventId ? `${getEventTypeName(events.find(e => e.id === p.eventId)?.eventTypeId || '')} - ${getClientName(events.find(e => e.id === p.eventId)?.clientId || '')}` : 'Pago General'}</td>
                                    <td className="p-2">{p.method}</td>
                                    <td className="p-2 text-right font-semibold text-success">{formatCurrency(p.amount)}</td>
                                    <td className="p-2 space-x-2">
                                        <button onClick={() => setEditingPayment(JSON.parse(JSON.stringify(p)))} className="text-accent hover:underline">Editar</button>
                                        <button onClick={() => window.confirm('¿Seguro que quieres borrar este pago?') && deletePayment(p.id)} className="text-danger hover:underline">Borrar</button>
                                    </td>
                                </tr>
                            )) : <tr><td colSpan={5} className="text-text-secondary text-center py-8">No hay pagos registrados para este proveedor.</td></tr>}
                        </tbody>
                    </table>
                </div>
             )}
          </div>
        </div>
      </Modal>

      {isExporting && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0, width: '210mm' }}>
            <SupplierPDFReport ref={reportRef} supplier={supplier} expenses={formattedExpensesForReport} payments={payments} summary={summary}/>
        </div>
      )}
    </>
  );
};

export default SupplierDetailModal;