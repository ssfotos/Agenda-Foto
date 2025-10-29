import React from 'react';
import CatalogManager from './CatalogManager';
import { Service, Pack, Supplier, EventType, AppDatabase } from '../types';

// This component is largely a placeholder or a specific view into the CatalogManager.
// The main logic for managing services, packs, and event types resides in CatalogManager.
// This component ensures that if the 'services' view is ever isolated, it has a dedicated component.

interface ServiceManagerProps {
    services: Service[];
    packs: Pack[];
    suppliers: Supplier[];
    eventTypes: EventType[];
    setDb: React.Dispatch<React.SetStateAction<AppDatabase>>;
}

const ServiceManager: React.FC<ServiceManagerProps> = (props) => {
  return (
    <div>
        <h2 className="text-3xl font-bold mb-6">Catálogo</h2>
        <CatalogManager {...props} />
    </div>
  );
};

export default ServiceManager;