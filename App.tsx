
import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import ClientList from './components/ClientList';
// FIX: Resolved 'not a module' errors by providing content for the imported components. The import paths below are correct.
import ClientDetail from './components/ClientDetail';
import EventManager from './components/EventManager';
import FinanceManager from './components/FinanceManager';
import SupplierManager from './components/SupplierManager';
import CatalogManager from './components/CatalogManager';
import SettingsManager from './components/SettingsManager';
import LoginScreen from './components/LoginScreen';
import NewEventModal from './components/NewEventModal';
import NewReceiptModal from './components/NewReceiptModal';
import NewSupplierPaymentModal from './components/NewSupplierPaymentModal';

import { AppDatabase, Client, Event, NewClientPayload, Payment, Supplier, SupplierPayment } from './types';
import * as api from './lib/api';
import { debounce } from './lib/utils';

const App: React.FC = () => {
    const [db, setDb] = useState<AppDatabase | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [activeView, setActiveView] = useState('dashboard');
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

    // Modals state
    const [isNewEventModalOpen, setIsNewEventModalOpen] = useState(false);
    const [isNewReceiptModalOpen, setIsNewReceiptModalOpen] = useState(false);
    const [isNewSupplierPaymentModalOpen, setIsNewSupplierPaymentModalOpen] = useState(false);
    
    // Debounced save function
    const debouncedSave = useCallback(debounce((data: AppDatabase) => {
        api.saveData(data).catch(err => setError(`Failed to save data: ${err.message}`));
    }, 1000), []);

    useEffect(() => {
        const key = sessionStorage.getItem('accessKey');
        if (key) {
            api.setAccessKey(key);
            handleLoadData();
        } else {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (db) {
            debouncedSave(db);
        }
    }, [db, debouncedSave]);

    const handleLogin = async (key: string) => {
        setError('');
        try {
            await api.login(key);
            api.setAccessKey(key);
            sessionStorage.setItem('accessKey', key);
            await handleLoadData();
        } catch (err: any) {
            setError(err.message || 'Login failed');
        }
    };
    
    const handleLogout = () => {
        api.clearAccessKey();
        sessionStorage.removeItem('accessKey');
        setIsLoggedIn(false);
        setDb(null);
    }

    const handleLoadData = async () => {
        setIsLoading(true);
        setError('');
        try {
            const data = await api.loadData();
            setDb(data);
            setIsLoggedIn(true);
        } catch (err: any) {
            setError(err.message || 'Failed to load data');
            setIsLoggedIn(false); // Force logout on data load failure
            api.clearAccessKey();
            sessionStorage.removeItem('accessKey');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSetDb = (updater: React.SetStateAction<AppDatabase | null>) => {
      setDb(updater);
    }
    
    // --- Data mutation functions ---
    const addClient = (clientPayload: NewClientPayload): Client => {
        const newClient: Client = { ...clientPayload, id: `c-${Date.now()}`, contacts: clientPayload.contacts.map(c => ({...c, id: `ct-${Date.now()}-${Math.random()}`}))};
        setDb(prevDb => prevDb ? { ...prevDb, clients: [...prevDb.clients, newClient] } : null);
        return newClient;
    };
    
    const addEvent = (eventPayload: Omit<Event, 'id'>) => {
        const newEvent: Event = { ...eventPayload, id: `e-${Date.now()}` };
        setDb(prevDb => prevDb ? { ...prevDb, events: [...prevDb.events, newEvent] } : null);
    };
    
    const deleteEvent = (eventId: string) => {
        if (window.confirm("¿Estás seguro que quieres borrar este evento? Los pagos de clientes se convertirán en saldo a favor y los pagos a proveedores quedarán como pagos a cuenta.")) {
            setDb(prevDb => {
                if (!prevDb) return null;

                const eventToDelete = prevDb.events.find(e => e.id === eventId);
                if (!eventToDelete) return prevDb;

                let updatedClients = [...prevDb.clients];
                let updatedSupplierPayments = [...prevDb.supplierPayments];
                
                // 1. Convert client payments to client credit
                const totalPaidByClient = (eventToDelete.payments || []).reduce((sum, p) => sum + p.amount, 0);
                if (totalPaidByClient > 0) {
                    updatedClients = updatedClients.map(c => {
                        if (c.id === eventToDelete.clientId) {
                            return {
                                ...c,
                                creditBalance: (c.creditBalance || 0) + totalPaidByClient
                            };
                        }
                        return c;
                    });
                }
                
                // 2. Unlink supplier payments from the event
                updatedSupplierPayments = updatedSupplierPayments.map(p => {
                    if (p.eventId === eventId) {
                        return { ...p, eventId: undefined };
                    }
                    return p;
                });
                
                // 3. Remove the event
                const updatedEvents = prevDb.events.filter(e => e.id !== eventId);
                
                return {
                    ...prevDb,
                    clients: updatedClients,
                    supplierPayments: updatedSupplierPayments,
                    events: updatedEvents
                };
            });
        }
    };


    const addClientPayment = (eventId: string, payment: Omit<Payment, 'id'>) => {
        const newPayment: Payment = { ...payment, id: `pay-${Date.now()}`};
        setDb(prevDb => {
            if (!prevDb) return null;
            return {
                ...prevDb,
                events: prevDb.events.map(e => e.id === eventId ? {...e, payments: [...(e.payments || []), newPayment]} : e)
            }
        });
    };

    const updateClientPayment = (eventId: string, payment: Payment) => {
        setDb(prevDb => {
            if (!prevDb) return null;
            return {
                ...prevDb,
                events: prevDb.events.map(e => {
                    if (e.id === eventId) {
                        return {
                            ...e,
                            payments: (e.payments || []).map(p => p.id === payment.id ? payment : p)
                        };
                    }
                    return e;
                })
            };
        });
    };
    
    const addSupplierPayment = (payment: Omit<SupplierPayment, 'id'>) => {
        const newPayment: SupplierPayment = { ...payment, id: `spay-${Date.now()}`};
        setDb(prevDb => prevDb ? { ...prevDb, supplierPayments: [...(prevDb.supplierPayments || []), newPayment] } : null);
    };

    const updateSupplierPayment = (payment: SupplierPayment) => {
        setDb(prevDb => {
            if (!prevDb) return null;
            return {
                ...prevDb,
                supplierPayments: prevDb.supplierPayments.map(p => p.id === payment.id ? payment : p)
            }
        });
    }

    const deleteSupplierPayment = (paymentId: string) => {
        setDb(prevDb => {
            if (!prevDb) return null;
            return {
                ...prevDb,
                supplierPayments: prevDb.supplierPayments.filter(p => p.id !== paymentId)
            }
        });
    }

    const addSupplier = (supplier: Omit<Supplier, 'id'>) => {
        const newSupplier: Supplier = { ...supplier, id: `sup-${Date.now()}`};
        setDb(prevDb => prevDb ? { ...prevDb, suppliers: [...prevDb.suppliers, newSupplier] } : null);
    };
    
    const updateSupplier = (supplier: Supplier) => {
        setDb(prevDb => prevDb ? { ...prevDb, suppliers: prevDb.suppliers.map(s => s.id === supplier.id ? supplier : s) } : null);
    };

    const deleteSupplier = (supplierId: string) => {
        setDb(prevDb => prevDb ? { ...prevDb, suppliers: prevDb.suppliers.filter(s => s.id !== supplierId) } : null);
    }
    
    const updateEvent = (event: Event) => {
        setDb(prevDb => {
            if (!prevDb) return null;
            return {
                ...prevDb,
                events: prevDb.events.map(e => e.id === event.id ? event : e)
            }
        });
    }

    if (isLoading) {
        return <div className="flex items-center justify-center h-screen bg-primary text-white">Loading...</div>;
    }

    if (!isLoggedIn || !db) {
        return <LoginScreen onLogin={handleLogin} error={error} />;
    }

    const viewTitles: { [key: string]: string } = {
        dashboard: 'Dashboard',
        clients: selectedClientId ? `Ficha de Cliente: ${db.clients.find(c => c.id === selectedClientId)?.name}` : 'Clientes',
        events: 'Eventos',
        finance: 'Finanzas',
        suppliers: 'Proveedores',
        services: 'Catálogo de Servicios',
        settings: 'Configuración',
    };

    const renderView = () => {
        switch (activeView) {
            case 'dashboard':
                return <Dashboard events={db.events} clients={db.clients} eventTypes={db.eventTypes} />;
            case 'clients':
                return selectedClientId ? 
                    <ClientDetail 
                        client={db.clients.find(c => c.id === selectedClientId)!}
                        clients={db.clients}
                        events={db.events.filter(e => e.clientId === selectedClientId)}
                        eventTypes={db.eventTypes}
                        setDb={handleSetDb}
                        onBack={() => setSelectedClientId(null)}
                        onNewEvent={() => setIsNewEventModalOpen(true)}
                        services={db.services}
                        packs={db.packs}
                        suppliers={db.suppliers}
                        deleteEvent={deleteEvent}
                    /> : 
                    <ClientList clients={db.clients} onSelectClient={setSelectedClientId} addClient={addClient} />;
            case 'events':
                return <EventManager events={db.events} clients={db.clients} eventTypes={db.eventTypes} services={db.services} packs={db.packs} suppliers={db.suppliers} setDb={handleSetDb} deleteEvent={deleteEvent} />;
            case 'finance':
                return <FinanceManager 
                    events={db.events} 
                    clients={db.clients} 
                    eventTypes={db.eventTypes} 
                    suppliers={db.suppliers} 
                    supplierPayments={db.supplierPayments} 
                    updateClientPayment={updateClientPayment}
                    updateSupplierPayment={updateSupplierPayment}
                />;
            case 'suppliers':
                return <SupplierManager 
                    suppliers={db.suppliers} 
                    addSupplier={addSupplier}
                    updateSupplier={updateSupplier}
                    deleteSupplier={deleteSupplier}
                    events={db.events}
                    clients={db.clients}
                    eventTypes={db.eventTypes}
                    supplierPayments={db.supplierPayments}
                    addSupplierPayment={addSupplierPayment}
                    updateSupplierPayment={updateSupplierPayment}
                    deleteSupplierPayment={deleteSupplierPayment}
                    updateEvent={updateEvent}
                />;
            case 'services':
                return <CatalogManager services={db.services} packs={db.packs} suppliers={db.suppliers} eventTypes={db.eventTypes} setDb={handleSetDb} />;
            case 'settings':
                return <SettingsManager setDb={setDb} />;
            default:
                return <div>View not found</div>;
        }
    };
    
    const handleSetActiveView = (view: string) => {
        setSelectedClientId(null); // Reset client selection when changing views
        setActiveView(view);
    }

    return (
        <div className="flex h-screen bg-primary text-text-primary font-sans">
            <Sidebar activeView={activeView} setActiveView={handleSetActiveView} onLogout={handleLogout} />
            <main className="flex-1 flex flex-col overflow-hidden">
                <Header 
                    viewTitle={viewTitles[activeView]}
                    onNewEventClick={() => setIsNewEventModalOpen(true)}
                    onNewReceiptClick={() => setIsNewReceiptModalOpen(true)}
                    onNewSupplierPaymentClick={() => setIsNewSupplierPaymentModalOpen(true)}
                />
                <div className="flex-1 p-8 overflow-y-auto">
                    {renderView()}
                </div>
            </main>
            
            {/* Global Modals */}
            <NewEventModal 
                isOpen={isNewEventModalOpen} 
                onClose={() => setIsNewEventModalOpen(false)} 
                clients={db.clients} 
                eventTypes={db.eventTypes} 
                addEvent={addEvent} 
                addClient={addClient} 
            />
            <NewReceiptModal isOpen={isNewReceiptModalOpen} onClose={() => setIsNewReceiptModalOpen(false)} clients={db.clients} events={db.events} eventTypes={db.eventTypes} addClientPayment={addClientPayment} />
            <NewSupplierPaymentModal isOpen={isNewSupplierPaymentModalOpen} onClose={() => setIsNewSupplierPaymentModalOpen(false)} suppliers={db.suppliers} events={db.events} eventTypes={db.eventTypes} clients={db.clients} addSupplierPayment={addSupplierPayment} supplierPayments={db.supplierPayments} />
        </div>
    );
};

export default App;