import React, { forwardRef, useMemo } from 'react';
import { Supplier, SupplierPayment, Expense } from '../types';

// FIX: Add eventId to the type to allow for correct data grouping.
interface FormattedExpense extends Expense {
    clientName: string;
    eventName: string;
    eventDate: string;
    eventId: string;
}

interface SupplierPDFReportProps {
  supplier: Supplier;
  expenses: FormattedExpense[];
  payments: SupplierPayment[];
  summary: {
      totalOwed: number;
      totalPaid: number;
      balance: number;
  };
}

const SupplierPDFReport = forwardRef<HTMLDivElement, SupplierPDFReportProps>(({ supplier, expenses, payments, summary }, ref) => {
    
    const currency = 'USD'; // Assuming a single currency for now

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('es-AR', {
        year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC'
    });

    const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', {
        style: 'currency', currency: currency
    });
    
    // FIX: Correctly group expenses by event using eventId for accurate reporting.
    const eventsWithDetails = useMemo(() => {
        const eventMap = new Map<string, {
            eventName: string;
            clientName: string;
            eventDate: string;
            eventId: string;
            expenses: FormattedExpense[];
            totalOwed: number;
        }>();

        expenses.forEach(exp => {
            const eventId = exp.eventId;
            if (!eventMap.has(eventId)) {
                 eventMap.set(eventId, {
                    eventName: exp.eventName,
                    clientName: exp.clientName,
                    eventDate: exp.eventDate,
                    eventId: exp.eventId,
                    expenses: [],
                    totalOwed: 0,
                });
            }
            const eventDetails = eventMap.get(eventId)!;
            eventDetails.expenses.push(exp);
            eventDetails.totalOwed += exp.amount;
        });

        return Array.from(eventMap.values());
    }, [expenses]);


    return (
        <div ref={ref} className="bg-white text-black p-12 font-sans" style={{ width: '210mm', minHeight: '297mm' }}>
            <div className="flex justify-between items-center border-b-2 border-gray-200 pb-4">
                <h1 className="text-3xl font-bold text-black">Estado de Cuenta</h1>
                <div>
                    <p className="text-lg font-semibold text-right">{supplier.name}</p>
                    <p className="text-sm text-black text-right">Reporte generado el {new Date().toLocaleDateString('es-AR')}</p>
                </div>
            </div>

             <div className="grid grid-cols-3 gap-4 my-8">
                <div className="bg-gray-100 p-4 rounded-lg text-center"><h3 className="text-sm uppercase text-black font-bold tracking-wider">Total Adeudado</h3><p className="text-2xl font-bold">{formatCurrency(summary.totalOwed)}</p></div>
                 <div className="bg-green-50 p-4 rounded-lg text-center"><h3 className="text-sm uppercase text-black font-bold tracking-wider">Total Pagado</h3><p className="text-2xl font-bold text-green-700">{formatCurrency(summary.totalPaid)}</p></div>
                <div className="bg-red-50 p-4 rounded-lg text-center"><h3 className="text-sm uppercase text-black font-bold tracking-wider">Saldo Pendiente</h3><p className="text-2xl font-bold text-red-700">{formatCurrency(summary.balance)}</p></div>
            </div>
            
            <h3 className="text-xl font-bold border-b border-gray-300 pb-2 mb-4">Desglose por Evento</h3>
            
            {eventsWithDetails.map((item, index) => {
                // FIX: Filter payments reliably using the eventId.
                const eventPayments = payments.filter(p => p.eventId === item.eventId);
                const eventTotalPaid = eventPayments.reduce((sum, p) => sum + p.amount, 0);
                const eventBalance = item.totalOwed - eventTotalPaid;
                return (
                <div key={index} className="mb-6 page-break-inside-avoid">
                    <div className="bg-gray-50 p-3 rounded-t-lg border-b-2 border-gray-300">
                        <h4 className="font-bold text-lg">{item.eventName} - {item.clientName}</h4>
                        <div className="flex justify-between text-xs">
                            <span>Fecha: {formatDate(item.eventDate)}</span>
                            <span className={eventBalance <= 0 ? 'font-bold text-green-700' : 'font-bold text-red-700'}>
                                Saldo Evento: {formatCurrency(eventBalance)}
                            </span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                            <h5 className="font-semibold text-sm mb-1">Cargos</h5>
                            <table className="w-full text-left text-xs"><tbody>
                                {item.expenses.map(exp => <tr key={exp.id}><td className="py-0.5 text-black">{exp.description}</td><td className="py-0.5 text-right text-black">{formatCurrency(exp.amount)}</td></tr>)}
                                <tr className="border-t"><td className="font-bold pt-1">Total Cargos</td><td className="text-right font-bold pt-1">{formatCurrency(item.totalOwed)}</td></tr>
                            </tbody></table>
                        </div>
                         <div>
                            <h5 className="font-semibold text-sm mb-1">Pagos</h5>
                            <table className="w-full text-left text-xs"><tbody>
                                {eventPayments.map(p => <tr key={p.id}><td className="py-0.5 text-black">{p.method} ({formatDate(p.date)})</td><td className="py-0.5 text-right text-green-600">{formatCurrency(p.amount)}</td></tr>)}
                                {eventPayments.length === 0 && <tr><td colSpan={2} className="text-center text-black py-1">Sin pagos para este evento.</td></tr>}
                                <tr className="border-t"><td className="font-bold pt-1">Total Pagado</td><td className="text-right font-bold pt-1">{formatCurrency(eventTotalPaid)}</td></tr>
                            </tbody></table>
                        </div>
                    </div>
                </div>
            )})}
            
             {payments.filter(p => !p.eventId).length > 0 && (
                <div className="mt-6 pt-4 border-t">
                    <h4 className="text-lg font-bold mb-2">Pagos Generales</h4>
                    <table className="w-full text-left text-sm"><tbody>
                        {payments.filter(p => !p.eventId).map(p => (
                             <tr key={p.id} className="border-b border-gray-100">
                                <td className="py-1 text-black">{formatDate(p.date)}</td>
                                <td className="py-1 text-black">{p.method}</td>
                                <td className="py-1 text-right text-green-600 font-semibold">{formatCurrency(p.amount)}</td>
                            </tr>
                        ))}
                    </tbody></table>
                </div>
             )}


        </div>
    );
});

export default SupplierPDFReport;