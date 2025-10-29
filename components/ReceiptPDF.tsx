import React, { forwardRef } from 'react';
import { Client, Event, Payment } from '../types';

interface ReceiptPDFProps {
  payment: Payment;
  event: Event;
  client: Client;
  eventTypeName: string;
}

const ReceiptPDF = forwardRef<HTMLDivElement, ReceiptPDFProps>(({ payment, event, client, eventTypeName }, ref) => {
    
    const formatCurrency = (amount: number) => (amount || 0).toLocaleString('es-AR', { style: 'currency', currency: 'USD' });
    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('es-AR', {
        year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
    });

    return (
        <div ref={ref} className="bg-white text-black p-12 font-sans" style={{ width: '210mm' }}>
            <div className="flex justify-between items-center border-b-2 border-gray-200 pb-4 mb-8">
                <h1 className="text-3xl font-bold text-black">Recibo de Pago</h1>
                <h2 className="text-2xl font-light text-black">SSfotos</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                    <h3 className="text-sm uppercase text-black font-bold tracking-wider">Recibí de:</h3>
                    <p className="text-lg font-semibold text-black">{client.name}</p>
                </div>
                 <div>
                    <h3 className="text-sm uppercase text-black font-bold tracking-wider">Fecha del Pago</h3>
                    <p className="text-lg font-semibold text-black">{formatDate(payment.date)}</p>
                </div>
            </div>

            <p className="text-lg mb-8">
                La suma de <span className="font-bold">{formatCurrency(payment.amount)}</span> en concepto de pago para el evento
                <span className="font-bold"> "{eventTypeName}"</span> a realizarse el día {formatDate(event.date)}.
            </p>

            <table className="w-full text-left">
                <tbody>
                    <tr className="border-t border-b">
                        <td className="py-2 font-semibold">Método de Pago:</td>
                        <td className="py-2 text-right">{payment.method}</td>
                    </tr>
                     <tr className="border-b">
                        <td className="py-2 font-semibold">Monto Recibido:</td>
                        <td className="py-2 text-right text-xl font-bold">{formatCurrency(payment.amount)}</td>
                    </tr>
                </tbody>
            </table>
            
            <div className="mt-24 text-center">
                <div className="inline-block border-t-2 pt-2">
                    <p>Firma y Aclaración</p>
                </div>
            </div>
        </div>
    );
});

export default ReceiptPDF;