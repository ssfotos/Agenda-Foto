import { AppDatabase } from '../types';

let ACCESS_KEY: string | null = null;

export function setAccessKey(key: string) {
    ACCESS_KEY = key;
}

export function getAccessKey(): string | null {
    return ACCESS_KEY;
}

export function clearAccessKey() {
    ACCESS_KEY = null;
}

// Helper function to handle fetch requests
async function apiRequest<T>(
    endpoint: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE', 
    body?: any, 
    isFormData = false,
    forceBlob = false // Added flag to force blob response for file downloads
): Promise<T> {
    const headers: HeadersInit = {};
    
    if (ACCESS_KEY) {
        headers['X-Auth-Key'] = ACCESS_KEY;
    }
    
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }

    const config: RequestInit = {
        method,
        headers,
    };

    if (body) {
       config.body = isFormData ? body : JSON.stringify(body);
    }
    
    const response = await fetch(endpoint, config);
    
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Ocurrió un error desconocido' }));
        throw new Error(errorData.message || 'La petición a la API falló');
    }

    // If we are forcing a blob (for backup), skip all other checks and return the blob
    if (forceBlob) {
        return response.blob() as unknown as T;
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null as T;
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
        return response.json();
    }
    
    // Fallback for other file types, though not used by backup anymore
    return response.blob() as unknown as T;
}


// --- Auth & Settings ---
export const login = (accessKey: string) => apiRequest<{ message: string }>('/api/login', 'POST', { accessKey });

export const updateAccessKey = (currentKey: string, newKey: string) => 
    apiRequest<{ message: string }>('/api/settings/key', 'POST', { currentKey, newKey });


// --- Data Management ---
export const loadData = () => apiRequest<AppDatabase>('/api/data', 'GET');

export const saveData = (db: AppDatabase) => apiRequest<void>('/api/data', 'POST', db);


// --- Backup & Restore ---
// The final 'true' argument forces the response to be treated as a Blob.
export const backupDatabase = () => apiRequest<Blob>('/api/backup', 'GET', undefined, false, true);

export const restoreDatabase = (backupFile: File) => {
    const formData = new FormData();
    formData.append('backupFile', backupFile);
    return apiRequest<{ message: string }>('/api/restore', 'POST', formData, true);
};

// --- Destructive Actions ---
export const clearAllData = (accessKey: string) => 
    apiRequest<{ message: string }>('/api/data/clear', 'POST', { accessKey });