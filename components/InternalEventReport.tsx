import React, { forwardRef } from 'react';
import { Event, Client, EventType, Supplier } from '../types';

interface InternalEventReportProps {
  event: Event;
  client: Client;
  eventTypeName: string;
  suppliers: Supplier[];
}

const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });
const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('es-AR', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC'
});

const InternalEventReport = forwardRef<HTMLDivElement, InternalEventReportProps>(({ event, client, eventTypeName, suppliers }, ref) => {
    
    const getSupplierName = (id?: string) => suppliers.find(s => s.id === id)?.name || 'N/A';

    const totalIncome = (event.payments || []).reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = (event.expenses || []).reduce((sum, e) => sum + e.amount, 0);
    const profit = totalIncome - totalExpenses;

    return (
        <div ref={ref} className="bg-white text-black p-12 font-sans" style={{ width: '210mm' }}>
            <header className="flex justify-between items-start border-b-2 border-gray-200 pb-4 mb-8">
                <div>
                    <p className="text-sm uppercase text-black font-bold tracking-wider">Reporte Interno de Evento</p>
                    <h1 className="text-3xl font-bold text-black">{eventTypeName}</h1>
                    <p className="text-lg text-black">{client.name}</p>
                </div>
                <div className="text-right">
                    <h2 className="text-2xl font-light text-black">SSfotos</h2>
                    <p className="text-black">Fecha del Evento: {formatDate(event.date)}</p>
                </div>
            </header>

            <main>
                <section className="mb-8">
                    <h3 className="text-xl font-bold border-b border-gray-300 pb-2 mb-4">Resumen de Rentabilidad</h3>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-green-50 p-4 rounded-lg text-center">
                            <h4 className="text-sm uppercase text-black font-bold tracking-wider">Ingresos Totales</h4>
                            <p className="text-2xl font-bold text-green-700">{formatCurrency(totalIncome)}</p>
                        </div>
                        <div className="bg-red-50 p-4 rounded-lg text-center">
                            <h4 className="text-sm uppercase text-black font-bold tracking-wider">Gastos Totales</h4>
                            <p className="text-2xl font-bold text-red-700">{formatCurrency(totalExpenses)}</p>
                        </div>
                         <div className="bg-blue-50 p-4 rounded-lg text-center">
                            <h4 className="text-sm uppercase text-black font-bold tracking-wider">Ganancia Neta</h4>
                            <p className={`text-2xl font-bold ${profit >= 0 ? 'text-blue-700' : 'text-red-700'}`}>{formatCurrency(profit)}</p>
                        </div>
                    </div>
                </section>
                
                <section>
                    <h3 className="text-xl font-bold border-b border-gray-300 pb-2 mb-4">Desglose de Gastos</h3>
                     {(event.expenses || []).length > 0 ? (
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="p-2 font-semibold">Fecha</th>
                                    <th className="p-2 font-semibold">Descripción</th>
                                    <th className="p-2 font-semibold">Proveedor</th>
                                    <th className="p-2 font-semibold text-right">Monto</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(event.expenses || []).map(exp => (
                                    <tr key={exp.id} className="border-b">
                                        <td className="p-2">{formatDate(exp.date)}</td>
                                        <td className="p-2">{exp.description}</td>
                                        <td className="p-2 text-black">{getSupplierName(exp.supplierId)}</td>
                                        <td className="p-2 text-right text-red-600">{formatCurrency(exp.amount)}</td>
                                    </tr>
                                ))}
                                <tr className="bg-gray-50 font-bold">
                                    <td colSpan={3} className="p-2 text-right">Total Gastos:</td>
                                    <td className="p-2 text-right">{formatCurrency(totalExpenses)}</td>
                                </tr>
                            </tbody>
                        </table>
                    ) : (
                        <p className="text-center p-4">No hay gastos registrados para este evento.</p>
                    )}
                </section>

                 <section className="mt-8">
                    <h3 className="text-xl font-bold border-b border-gray-300 pb-2 mb-4">Notas Internas</h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-sm text-black whitespace-pre-wrap">{event.notes || 'No hay notas internas.'}</p>
                    </div>
                </section>

            </main>
        </div>
    );
});

export default InternalEventReport;