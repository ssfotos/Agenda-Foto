import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Event, Client, EventType, Supplier, Payment, Expense, SupplierPayment } from '../types';
import Modal from './Modal';
import ReceiptPDF from './ReceiptPDF';
import SupplierPaymentPDF from './SupplierPaymentPDF';
import EditReceiptModal from './EditReceiptModal';
import EditSupplierPaymentModal from './EditSupplierPaymentModal';


declare const jspdf: any;
declare const html2canvas: any;

type SortConfig<T> = { key: keyof T; direction: 'ascending' | 'descending' } | null;

// Custom hook for sorting and searching table data
const useSortableData = <T extends object>(items: T[], searchKeys: (keyof T)[], initialSortConfig: SortConfig<T> = null) => {
    const [sortConfig, setSortConfig] = useState<SortConfig<T>>(initialSortConfig);
    const [searchTerm, setSearchTerm] = useState('');

    const sortedAndFilteredItems = useMemo(() => {
        let sortableItems = [...items];

        if (searchTerm) {
            sortableItems = sortableItems.filter(item => {
                return searchKeys.some(key => {
                    const value = item[key];
                    return typeof value === 'string' && value.toLowerCase().includes(searchTerm.toLowerCase());
                });
            });
        }

        if (sortConfig !== null) {
            sortableItems.sort((a, b) => {
                if (a[sortConfig.key] < b[sortConfig.key]) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (a[sortConfig.key] > b[sortConfig.key]) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [items, sortConfig, searchTerm, searchKeys]);

    const requestSort = (key: keyof T) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    return { items: sortedAndFilteredItems, requestSort, sortConfig, searchTerm, setSearchTerm };
};


interface FinanceManagerProps {
  events: Event[];
  clients: Client[];
  eventTypes: EventType[];
  suppliers: Supplier[];
  supplierPayments: SupplierPayment[];
  updateClientPayment: (eventId: string, payment: Payment) => void;
  updateSupplierPayment: (payment: SupplierPayment) => void;
}

const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });
const formatDate = (date: string) => new Date(date).toLocaleDateString('es-AR', { timeZone: 'UTC' });


const FinanceManager: React.FC<FinanceManagerProps> = ({ events, clients, eventTypes, suppliers, supplierPayments, updateClientPayment, updateSupplierPayment }) => {
  const [activeTab, setActiveTab] = useState('summary');

  const [detailModalEvent, setDetailModalEvent] = useState<Event | null>(null);
  
  const [receiptToPrint, setReceiptToPrint] = useState<{payment: Payment, event: Event} | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  
  const [paymentToPrint, setPaymentToPrint] = useState<SupplierPayment | null>(null);
  const paymentRef = useRef<HTMLDivElement>(null);

  const [editingReceipt, setEditingReceipt] = useState<{payment: Payment, event: Event} | null>(null);
  const [editingPayment, setEditingPayment] = useState<SupplierPayment | null>(null);

  const getClientName = (clientId: string) => clients.find(c => c.id === clientId)?.name || 'N/A';
  const getEventTypeName = (eventTypeId: string) => eventTypes.find(et => et.id === eventTypeId)?.name || 'N/A';
  const getSupplierName = (supplierId?: string) => suppliers.find(s => s.id === supplierId)?.name || 'N/A';
  
  // --- Data preparation for tables ---
  const eventSummaries = useMemo(() => events.map(event => {
    const totalContracted = (event.contractedItems || []).reduce((sum, item) => sum + item.price, 0);
    const income = (event.payments || []).reduce((sum, p) => sum + p.amount, 0);
    const balance = totalContracted - income;
    const totalExpenses = (event.expenses || []).reduce((sum, e) => sum + e.amount, 0);
    const margin = totalContracted - totalExpenses;
    return {
        ...event,
        eventName: getEventTypeName(event.eventTypeId),
        clientName: getClientName(event.clientId),
        totalContracted,
        income,
        balance,
        totalExpenses,
        margin
    };
  }), [events, clients, eventTypes]);

  const allClientPayments = useMemo(() => {
    const payments: (Payment & { event: Event, clientName: string, eventName: string })[] = [];
    events.forEach(event => {
      (event.payments || []).forEach(p => payments.push({ 
        ...p, 
        event,
        clientName: getClientName(event.clientId),
        eventName: getEventTypeName(event.eventTypeId)
      }));
    });
    return payments;
  }, [events, clients, eventTypes]);
  
  const allSupplierPayments = useMemo(() => supplierPayments.map(p => ({
    ...p,
    supplierName: getSupplierName(p.supplierId),
    eventName: p.eventId ? getEventTypeName(events.find(e => e.id === p.eventId)?.eventTypeId || '') : 'Pago General'
  })), [supplierPayments, suppliers, events, eventTypes]);
  
  // --- Hook instances for each table ---
  const { items: eventItems, requestSort: requestEventSort, sortConfig: eventSortConfig, searchTerm: eventSearch, setSearchTerm: setEventSearch } = useSortableData(eventSummaries, ['eventName', 'clientName'], { key: 'date', direction: 'ascending' });
  const { items: receiptItems, requestSort: requestReceiptSort, sortConfig: receiptSortConfig, searchTerm: receiptSearch, setSearchTerm: setReceiptSearch } = useSortableData(allClientPayments, ['clientName', 'eventName', 'method']);
  const { items: paymentItems, requestSort: requestPaymentSort, sortConfig: paymentSortConfig, searchTerm: paymentSearch, setSearchTerm: setPaymentSearch } = useSortableData(allSupplierPayments, ['supplierName', 'eventName', 'method']);
  
  // --- PDF Generation ---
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
  };
  
  useEffect(() => {
    if (receiptToPrint && receiptRef.current) {
      const client = clients.find(c => c.id === receiptToPrint.event.clientId);
      const fileName = `recibo_${client?.name.replace(/\s/g, '_')}_${receiptToPrint.payment.id}.pdf`;
      const timer = setTimeout(() => {
        generatePdf(receiptRef.current, fileName).finally(() => setReceiptToPrint(null));
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [receiptToPrint, clients]);
  
  useEffect(() => {
    if (paymentToPrint && paymentRef.current) {
      const supplier = suppliers.find(s => s.id === paymentToPrint.supplierId);
      const fileName = `pago_${supplier?.name.replace(/\s/g, '_')}_${paymentToPrint.id}.pdf`;
      const timer = setTimeout(() => {
        generatePdf(paymentRef.current, fileName).finally(() => setPaymentToPrint(null));
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [paymentToPrint, suppliers]);
  
  const SortableHeader = ({ sortKey, label, requestSort, sortConfig }: any) => {
      const isSorted = sortConfig?.key === sortKey;
      const direction = isSorted ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : '';
      return <th className="p-4 font-semibold cursor-pointer whitespace-nowrap" onClick={() => requestSort(sortKey)}>{label} {direction}</th>;
  }

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Finanzas</h2>

      <div className="mb-6 border-b border-gray-700">
        <nav className="-mb-px flex space-x-4">
          <button onClick={() => setActiveTab('summary')} className={`py-3 px-4 text-lg ${activeTab === 'summary' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Resumen por Evento</button>
          <button onClick={() => setActiveTab('receipts')} className={`py-3 px-4 text-lg ${activeTab === 'receipts' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Listado de Recibos</button>
          <button onClick={() => setActiveTab('payments')} className={`py-3 px-4 text-lg ${activeTab === 'payments' ? 'border-b-2 border-accent text-accent font-semibold' : 'text-text-secondary'}`}>Listado de Pagos</button>
        </nav>
      </div>

      {activeTab === 'summary' && (
        <div>
            <input type="text" placeholder="Buscar por evento o cliente..." value={eventSearch} onChange={e => setEventSearch(e.target.value)} className="w-full bg-secondary p-3 rounded-lg border border-gray-700 mb-4"/>
            <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1200px] text-left">
                        <thead className="bg-primary"><tr>
                            <SortableHeader sortKey="date" label="Fecha" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="eventName" label="Evento" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="clientName" label="Cliente" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="totalContracted" label="Contratado" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="income" label="Cobrado" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="balance" label="Saldo" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="totalExpenses" label="Gastos" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <SortableHeader sortKey="margin" label="Margen" requestSort={requestEventSort} sortConfig={eventSortConfig} />
                            <th className="p-4 font-semibold">Acciones</th>
                        </tr></thead>
                        <tbody>
                            {eventItems.map(event => (
                                <tr key={event.id} className="border-b border-gray-800 hover:bg-primary">
                                    <td className="p-4 whitespace-nowrap">{formatDate(event.date)}</td>
                                    <td className="p-4">{event.eventName}</td>
                                    <td className="p-4 text-text-secondary">{event.clientName}</td>
                                    <td className="p-4 font-semibold">{formatCurrency((event as any).totalContracted)}</td>
                                    <td className="p-4 text-success">{formatCurrency((event as any).income)}</td>
                                    <td className={`p-4 font-semibold ${(event as any).balance > 0 ? 'text-danger' : 'text-success'}`}>{formatCurrency((event as any).balance)}</td>
                                    <td className="p-4 text-warning">{formatCurrency((event as any).totalExpenses)}</td>
                                    <td className={`p-4 font-bold ${(event as any).margin >= 0 ? '' : 'text-danger'}`}>{formatCurrency((event as any).margin)}</td>
                                    <td className="p-4"><button onClick={() => setDetailModalEvent(event)} className="text-accent hover:underline">Ver Detalle</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}
      
      {activeTab === 'receipts' && (
         <div>
            <input type="text" placeholder="Buscar por cliente, evento o método..." value={receiptSearch} onChange={e => setReceiptSearch(e.target.value)} className="w-full bg-secondary p-3 rounded-lg border border-gray-700 mb-4"/>
            <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left">
                        <thead className="bg-primary"><tr>
                            <SortableHeader sortKey="date" label="Fecha" requestSort={requestReceiptSort} sortConfig={receiptSortConfig} />
                            <SortableHeader sortKey="clientName" label="Cliente" requestSort={requestReceiptSort} sortConfig={receiptSortConfig} />
                            <SortableHeader sortKey="eventName" label="Evento" requestSort={requestReceiptSort} sortConfig={receiptSortConfig} />
                            <SortableHeader sortKey="method" label="Método" requestSort={requestReceiptSort} sortConfig={receiptSortConfig} />
                            <SortableHeader sortKey="amount" label="Monto" requestSort={requestReceiptSort} sortConfig={receiptSortConfig} />
                            <th className="p-4 font-semibold">Acciones</th>
                        </tr></thead>
                        <tbody>
                            {receiptItems.map(p => (
                                <tr key={p.id} className="border-b border-gray-800 hover:bg-primary">
                                    <td className="p-4">{formatDate(p.date)}</td>
                                    <td className="p-4">{p.clientName}</td>
                                    <td className="p-4 text-text-secondary">{p.eventName}</td>
                                    <td className="p-4 text-text-secondary">{p.method}</td>
                                    <td className="p-4 text-right text-success font-semibold">{formatCurrency(p.amount)}</td>
                                    <td className="p-4 space-x-2">
                                        <button onClick={() => setEditingReceipt({payment: p, event: p.event})} className="text-accent hover:underline">Detalle</button>
                                        <button onClick={() => setReceiptToPrint({payment: p, event: p.event})} className="text-accent hover:underline">Imprimir</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}
      
      {activeTab === 'payments' && (
        <div>
            <input type="text" placeholder="Buscar por proveedor o evento..." value={paymentSearch} onChange={e => setPaymentSearch(e.target.value)} className="w-full bg-secondary p-3 rounded-lg border border-gray-700 mb-4"/>
            <div className="bg-secondary rounded-lg shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-left">
                        <thead className="bg-primary"><tr>
                            <SortableHeader sortKey="date" label="Fecha" requestSort={requestPaymentSort} sortConfig={paymentSortConfig} />
                            <SortableHeader sortKey="supplierName" label="Proveedor" requestSort={requestPaymentSort} sortConfig={paymentSortConfig} />
                            <SortableHeader sortKey="eventName" label="Evento Asociado" requestSort={requestPaymentSort} sortConfig={paymentSortConfig} />
                            <SortableHeader sortKey="method" label="Método" requestSort={requestPaymentSort} sortConfig={paymentSortConfig} />
                            <SortableHeader sortKey="amount" label="Monto" requestSort={requestPaymentSort} sortConfig={paymentSortConfig} />
                            <th className="p-4 font-semibold">Acciones</th>
                        </tr></thead>
                        <tbody>
                            {paymentItems.map(p => (
                                <tr key={p.id} className="border-b border-gray-800 hover:bg-primary">
                                    <td className="p-4">{formatDate(p.date)}</td>
                                    <td className="p-4">{p.supplierName}</td>
                                    <td className="p-4 text-text-secondary">{p.eventName}</td>
                                    <td className="p-4 text-text-secondary">{p.method}</td>
                                    <td className="p-4 text-right text-danger font-semibold">{formatCurrency(p.amount)}</td>
                                    <td className="p-4 space-x-2">
                                        <button onClick={() => setEditingPayment(p)} className="text-accent hover:underline">Detalle</button>
                                        <button onClick={() => setPaymentToPrint(p)} className="text-accent hover:underline">Imprimir</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}

      {/* Event Detail Modal */}
      {detailModalEvent && <EventDetailModal isOpen={!!detailModalEvent} onClose={() => setDetailModalEvent(null)} event={detailModalEvent} getSupplierName={getSupplierName} />}

      {/* Hidden containers for PDF generation */}
      {receiptToPrint && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
            <ReceiptPDF 
                ref={receiptRef} 
                payment={receiptToPrint.payment}
                event={receiptToPrint.event}
                client={clients.find(c => c.id === receiptToPrint.event.clientId)!}
                eventTypeName={getEventTypeName(receiptToPrint.event.eventTypeId)}
            />
        </div>
      )}
      {paymentToPrint && (
        <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
            <SupplierPaymentPDF
                ref={paymentRef}
                payment={paymentToPrint}
                supplier={suppliers.find(s => s.id === paymentToPrint.supplierId)!}
                event={events.find(e => e.id === paymentToPrint.eventId)}
            />
        </div>
      )}

      <EditReceiptModal
        isOpen={!!editingReceipt}
        onClose={() => setEditingReceipt(null)}
        receiptData={editingReceipt}
        onSave={updateClientPayment}
      />
      <EditSupplierPaymentModal
        isOpen={!!editingPayment}
        onClose={() => setEditingPayment(null)}
        payment={editingPayment}
        onSave={updateSupplierPayment}
        events={events}
        eventTypes={eventTypes}
        clients={clients}
      />

    </div>
  );
};

const EventDetailModal = ({ isOpen, onClose, event, getSupplierName }: { isOpen: boolean, onClose: () => void, event: Event, getSupplierName: (id?: string) => string }) => {
    const [activeTab, setActiveTab] = useState('income');
    const client = event as any; // Cast because we added clientName to the event object
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`${client.eventName} - ${client.clientName}`}>
            <div className="mb-4 border-b border-gray-700">
                <nav className="-mb-px flex space-x-4">
                    <button onClick={() => setActiveTab('income')} className={`py-2 px-3 ${activeTab === 'income' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Ingresos</button>
                    <button onClick={() => setActiveTab('expenses')} className={`py-2 px-3 ${activeTab === 'expenses' ? 'border-b-2 border-accent text-accent' : 'text-text-secondary'}`}>Gastos</button>
                </nav>
            </div>
            {activeTab === 'income' && (
                <div className="space-y-2">
                    {(event.payments || []).length > 0 ? (event.payments || []).map(p => (
                        <div key={p.id} className="bg-primary p-2 rounded-md flex justify-between items-center">
                            <div>
                                <p className="font-semibold">{p.method}</p>
                                <p className="text-xs text-text-secondary">{formatDate(p.date)}</p>
                            </div>
                            <p className="font-bold text-success">{formatCurrency(p.amount)}</p>
                        </div>
                    )) : <p className="text-center text-text-secondary">No hay ingresos registrados para este evento.</p>}
                </div>
            )}
             {activeTab === 'expenses' && (
                <div className="space-y-2">
                    {(event.expenses || []).length > 0 ? (event.expenses || []).map(e => (
                        <div key={e.id} className="bg-primary p-2 rounded-md flex justify-between items-center">
                            <div>
                                <p className="font-semibold">{e.description}</p>
                                <p className="text-xs text-text-secondary">{getSupplierName(e.supplierId)} - {formatDate(e.date)}</p>
                            </div>
                            <p className="font-bold text-danger">{formatCurrency(e.amount)}</p>
                        </div>
                    )) : <p className="text-center text-text-secondary">No hay gastos registrados para este evento.</p>}
                </div>
            )}
        </Modal>
    );
};


export default FinanceManager;