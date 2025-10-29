import { AppDatabase, EventType } from '../types';

// This file can hold the initial structure of the database.
// This is useful for creating a new database file if one doesn't exist,
// or for resetting the data to a clean state.

export const INITIAL_EVENT_TYPES: EventType[] = [
    { id: 'et1', name: 'Boda' },
    { id: 'et2', name: 'Quince Años' },
    { id: 'et3', name: 'Evento Corporativo' },
    { id: 'et4', name: 'Producción' },
    { id: 'et5', name: 'Foto Producto' },
];

export const getInitialDbStructure = (accessKey: string): AppDatabase => ({
    settings: {
        accessKey: accessKey,
    },
    clients: [],
    events: [],
    eventTypes: INITIAL_EVENT_TYPES,
    services: [],
    packs: [],
    suppliers: [],
    supplierPayments: [],
});