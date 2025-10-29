// Defines the core data structures for the application.

export interface Settings {
    accessKey: string;
}

export interface Contact {
    id: string;
    role: string;
    name: string;
    phone: string;
    instagram?: string;
}

export interface Client {
    id: string;
    name: string;
    phone: string;
    email?: string;
    address?: string;
    instagram?: string;
    contacts: Contact[];
    creditBalance?: number;
}

// Used when creating a new client before it has an ID.
export interface NewClientPayload extends Omit<Client, 'id' | 'contacts' | 'creditBalance'> {
    contacts: Omit<Contact, 'id'>[];
}


export interface Payment {
    id: string;
    amount: number;
    method: string;
    date: string; // ISO 8601 date string
}

export interface Expense {
    id: string;
    description: string;
    amount: number;
    date: string; // ISO 8601 date string
    supplierId?: string;
}

// A flexible item contracted for an event. Can be a catalog item or custom.
export interface ContractedItem {
    id: string;
    sourceId?: string; // Original ID from services or packs catalog
    name: string;
    description: string;
    price: number;
    cost?: number;
    itemType?: 'service' | 'pack' | 'custom';
}

export interface Task {
    id: string;
    description: string;
    isCompleted: boolean;
}

export interface StaffMember {
    id: string;
    name: string;
    role: string;
}

export interface Event {
    id: string;
    clientId: string;
    eventTypeId: string;
    date: string; // ISO 8601 date string
    location?: string;
    notes?: string;
    payments?: Payment[];
    expenses?: Expense[];
    contractedItems?: ContractedItem[];
    tasks?: Task[];
    isStaffEvent?: boolean;
    staff?: StaffMember[];
}

export interface EventType {
    id: string;
    name: string;
}

export interface Supplier {
    id: string;
    name: string;
    category: string;
    contact: string;
}

export interface SupplierPayment {
    id: string;
    supplierId: string;
    eventId?: string;
    amount: number;
    date: string; // ISO 8601 date string
    method: string;
}

export interface Service {
    id: string;
    name: string;
    description?: string;
    price: number;
    cost?: number;
    category: string;
    supplierId?: string;
}

export interface Pack {
    id: string;
    name: string;
    description?: string;
    price: number;
    services: string[]; // Array of Service IDs
}

// The main database structure.
export interface AppDatabase {
    settings: Settings;
    clients: Client[];
    events: Event[];
    eventTypes: EventType[];
    services: Service[];
    packs: Pack[];
    suppliers: Supplier[];
    supplierPayments: SupplierPayment[];
}