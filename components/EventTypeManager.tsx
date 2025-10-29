import React from 'react';
import CatalogManager from './CatalogManager';
import { Service, Pack, Supplier, EventType, AppDatabase } from '../types';

// This component is a specific view into the CatalogManager, focused on Event Types.
// The main logic resides in CatalogManager. This is for structural organization if needed.

interface EventTypeManagerProps {
    services: Service[];
    packs: Pack[];
    suppliers: Supplier[];
    eventTypes: EventType[];
    setDb: React.Dispatch<React.SetStateAction<AppDatabase>>;
}

const EventTypeManager: React.FC<EventTypeManagerProps> = (props) => {
  return (
    <div>
        <h2 className="text-3xl font-bold mb-6">Gestionar Tipos de Evento</h2>
        {/* The CatalogManager component already contains the UI and logic for this.
            We could potentially pass a prop to default to the 'eventTypes' tab. */}
        <CatalogManager {...props} />
    </div>
  );
};

export default EventTypeManager;