import React, { forwardRef } from 'react';
import { Event, Client, EventType, Service, Pack } from '../types';

interface EventPDFReportProps {
  event: Event;
  client: Client;
  eventTypeName: string;
  services: Service[];
  packs: Pack[];
}

const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });
const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('es-AR', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
});

const EventPDFReport = forwardRef<HTMLDivElement, EventPDFReportProps>(({ event, client, eventTypeName, services, packs }, ref) => {
    
    const totalContracted = (event.contractedItems || []).reduce((sum, item) => sum + item.price, 0);
    const totalPaid = (event.payments || []).reduce((sum, p) => sum + p.amount, 0);
    const balance = totalContracted - totalPaid;

    // --- Inline styles to ensure correct rendering ---
    const blackTextStyle = { color: '#000' };
    const blackBorderStyle = { borderColor: '#000' };
    const blackBorderBottomStyle = { borderBottom: '1px solid #000' };
    const blackBorderBottomStyleThick = { borderBottom: '2px solid #000' };


    return (
        <div ref={ref} className="bg-white p-12 font-sans" style={{ width: '210mm' }}>
            <header className="flex justify-between items-center pb-4 mb-8" style={blackBorderBottomStyleThick}>
                <div>
                    <h1 className="text-3xl font-bold" style={blackTextStyle}>{eventTypeName}</h1>
                    <p className="text-lg" style={blackTextStyle}>{client.name}</p>
                </div>
                <div className="text-right">
                    <h2 className="text-2xl font-light" style={blackTextStyle}>SSfotos</h2>
                    <p style={blackTextStyle}>Fecha del Evento: {formatDate(event.date)}</p>
                </div>
            </header>

            <main>
                <section className="mb-8">
                    <h3 className="text-xl font-bold border-b pb-2 mb-4" style={{...blackTextStyle, ...blackBorderBottomStyle}}>Resumen Financiero</h3>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="border p-4 rounded-lg text-center" style={blackBorderStyle}>
                            <h4 className="text-sm uppercase font-bold tracking-wider" style={blackTextStyle}>Total Contratado</h4>
                            <p className="text-2xl font-bold" style={blackTextStyle}>{formatCurrency(totalContracted)}</p>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg text-center">
                            <h4 className="text-sm uppercase font-bold tracking-wider" style={blackTextStyle}>Total Pagado</h4>
                            <p className="text-2xl font-bold text-green-700">{formatCurrency(totalPaid)}</p>
                        </div>
                        <div className="bg-red-50 p-4 rounded-lg text-center">
                            <h4 className="text-sm uppercase font-bold tracking-wider" style={blackTextStyle}>Saldo Pendiente</h4>
                            <p className="text-2xl font-bold text-red-700">{formatCurrency(balance)}</p>
                        </div>
                    </div>
                </section>

                <section className="mb-8">
                    <h3 className="text-xl font-bold border-b pb-2 mb-4" style={{...blackTextStyle, ...blackBorderBottomStyle}}>Servicios Contratados</h3>
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr style={blackBorderBottomStyleThick}>
                                <th className="p-2 font-semibold" style={blackTextStyle}>Servicio / Item</th>
                                <th className="p-2 font-semibold text-right" style={blackTextStyle}>Precio</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(event.contractedItems || []).map(item => {
                                let packMatch: Pack | undefined;

                                // 1. Primary Method: Check itemType and sourceId
                                if (item.itemType === 'pack' && item.sourceId) {
                                    packMatch = packs.find(p => p.id === item.sourceId);
                                } 
                                // 2. Fallback for older data that might have sourceId but not itemType
                                else if (!item.itemType && item.sourceId) {
                                    packMatch = packs.find(p => p.id === item.sourceId);
                                }
                                // 3. Last resort fallback for very old data with only a name
                                else if (!item.itemType && !item.sourceId) {
                                    packMatch = packs.find(p => p.name === item.name);
                                }

                                // Now, if we found a pack, render it with details.
                                if (packMatch) {
                                    const includedServices = packMatch.services
                                        .map(serviceId => services.find(s => s.id === serviceId)?.name)
                                        .filter(Boolean); // Filter out any services that couldn't be found

                                    return (
                                        <tr key={item.id} style={blackBorderBottomStyle}>
                                            <td className="p-2 align-top">
                                                <p className="font-semibold" style={blackTextStyle}>{item.name}</p>
                                                {includedServices.length > 0 && (
                                                    <ul className="pl-5 mt-1" style={{ listStyleType: 'disc', marginLeft: '20px' }}>
                                                        {includedServices.map((serviceName, index) => (
                                                            <li key={index} className="text-xs" style={blackTextStyle}>{serviceName}</li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </td>
                                            <td className="p-2 text-right align-top" style={blackTextStyle}>{formatCurrency(item.price)}</td>
                                        </tr>
                                    );
                                }
                                
                                // Otherwise, render as a simple item.
                                return (
                                    <tr key={item.id} style={blackBorderBottomStyle}>
                                        <td className="p-2 font-semibold" style={blackTextStyle}>{item.name}</td>
                                        <td className="p-2 text-right" style={blackTextStyle}>{formatCurrency(item.price)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>
                
                <section>
                    <h3 className="text-xl font-bold border-b pb-2 mb-4" style={{...blackTextStyle, ...blackBorderBottomStyle}}>Detalle de Pagos</h3>
                    <table className="w-full text-left text-sm">
                         <thead>
                            <tr style={blackBorderBottomStyleThick}>
                                <th className="p-2 font-semibold" style={blackTextStyle}>Fecha</th>
                                <th className="p-2 font-semibold" style={blackTextStyle}>Método</th>
                                <th className="p-2 font-semibold text-right" style={blackTextStyle}>Monto</th>
                            </tr>
                        </thead>
                        <tbody>
                             {(event.payments || []).map(p => (
                                <tr key={p.id} style={blackBorderBottomStyle}>
                                    <td className="p-2" style={blackTextStyle}>{formatDate(p.date)}</td>
                                    <td className="p-2" style={blackTextStyle}>{p.method}</td>
                                    <td className="p-2 text-right font-semibold text-green-700">{formatCurrency(p.amount)}</td>
                                </tr>
                             ))}
                             {(!event.payments || event.payments.length === 0) && (
                                <tr><td colSpan={3} className="text-center p-4" style={blackTextStyle}>No hay pagos registrados.</td></tr>
                             )}
                        </tbody>
                    </table>
                </section>
            </main>
        </div>
    );
});

export default EventPDFReport;