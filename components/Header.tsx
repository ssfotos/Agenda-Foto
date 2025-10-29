import React from 'react';

interface HeaderProps {
    viewTitle: string;
    onNewEventClick: () => void;
    onNewReceiptClick: () => void;
    onNewSupplierPaymentClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ viewTitle, onNewEventClick, onNewReceiptClick, onNewSupplierPaymentClick }) => {
    return (
        <header className="bg-secondary p-4 px-8 flex justify-between items-center border-b border-primary flex-shrink-0">
            <h2 className="text-2xl font-bold">{viewTitle}</h2>
            <div className="flex items-center gap-2">
                 <button
                    onClick={onNewReceiptClick}
                    className="bg-secondary text-accent font-bold py-2 px-4 rounded-lg hover:bg-primary transition-all flex items-center gap-2 border border-accent/50"
                >
                    <span>Recibo</span>
                </button>
                 <button
                    onClick={onNewSupplierPaymentClick}
                    className="bg-secondary text-accent font-bold py-2 px-4 rounded-lg hover:bg-primary transition-all flex items-center gap-2 border border-accent/50"
                >
                    <span>Pagos</span>
                </button>
                <button
                    onClick={onNewEventClick}
                    className="bg-accent text-primary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-all flex items-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    <span>Evento</span>
                </button>
            </div>
        </header>
    );
}

export default Header;