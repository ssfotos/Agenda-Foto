
import React, { useState } from 'react';
import { AppDatabase } from '../types';
import * as api from '../lib/api';
import DestructiveConfirmationModal from './DestructiveConfirmationModal';

interface SettingsManagerProps {
  setDb: React.Dispatch<React.SetStateAction<AppDatabase | null>>;
}

const SettingsManager: React.FC<SettingsManagerProps> = ({ setDb }) => {
  const [currentKey, setCurrentKey] = useState('');
  const [newKey, setNewKey] = useState('');
  const [confirmNewKey, setConfirmNewKey] = useState('');
  const [isClearDataModalOpen, setIsClearDataModalOpen] = useState(false);

  const handleKeyChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newKey !== confirmNewKey) {
      alert("Las nuevas claves no coinciden.");
      return;
    }
    if (!currentKey || !newKey) {
      alert("Todos los campos son requeridos.");
      return;
    }
    try {
      await api.updateAccessKey(currentKey, newKey);
      api.setAccessKey(newKey); // Update the key in the app session
      alert("Clave de acceso actualizada exitosamente.");
      setCurrentKey('');
      setNewKey('');
      setConfirmNewKey('');
    } catch (error: any) {
      alert(`Error al cambiar la clave: ${error.message}`);
    }
  };

  const handleBackup = async () => {
    try {
      const blob = await api.backupDatabase();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ssfotos_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      alert(`Error al descargar la copia de seguridad: ${error.message}`);
    }
  };
  
  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm("¿Estás seguro de que quieres restaurar esta copia de seguridad? Todos los datos actuales se sobrescribirán.")) {
      return;
    }
    try {
      await api.restoreDatabase(file);
      alert("Copia de seguridad restaurada. La aplicación se recargará.");
      window.location.reload();
    } catch(error: any) {
       alert(`Error al restaurar la copia de seguridad: ${error.message}`);
    }
  };
  
  const handleClearData = async (accessKey: string) => {
    try {
        await api.clearAllData(accessKey);
        alert("Todos los datos han sido borrados. La aplicación se recargará.");
        window.location.reload();
    } catch (error: any) {
        alert(`Error al borrar los datos: ${error.message}`);
    } finally {
        setIsClearDataModalOpen(false);
    }
  };

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Configuración</h2>

      <div className="space-y-8 max-w-2xl mx-auto">
        {/* Change Access Key */}
        <div className="bg-secondary p-6 rounded-lg">
          <h3 className="text-xl font-bold mb-4 text-accent">Cambiar Clave de Acceso</h3>
          <form onSubmit={handleKeyChange} className="space-y-4">
            <input type="password" value={currentKey} onChange={e => setCurrentKey(e.target.value)} placeholder="Clave Actual" className="w-full bg-primary p-2 rounded-md border border-gray-600" required/>
            <input type="password" value={newKey} onChange={e => setNewKey(e.target.value)} placeholder="Nueva Clave" className="w-full bg-primary p-2 rounded-md border border-gray-600" required/>
            <input type="password" value={confirmNewKey} onChange={e => setConfirmNewKey(e.target.value)} placeholder="Confirmar Nueva Clave" className="w-full bg-primary p-2 rounded-md border border-gray-600" required/>
            <div className="flex justify-end">
              <button type="submit" className="bg-accent text-primary font-bold py-2 px-4 rounded-lg">Guardar Nueva Clave</button>
            </div>
          </form>
        </div>

        {/* Backup & Restore */}
        <div className="bg-secondary p-6 rounded-lg">
           <h3 className="text-xl font-bold mb-4 text-accent">Copia de Seguridad</h3>
           <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={handleBackup} className="flex-1 bg-blue-600 text-white font-bold py-2 px-4 rounded-lg">Descargar Copia de Seguridad</button>
                <label className="flex-1 bg-green-600 text-white font-bold py-2 px-4 rounded-lg text-center cursor-pointer">
                    Restaurar Desde Archivo
                    <input type="file" accept=".json" onChange={handleRestore} className="hidden"/>
                </label>
           </div>
           <p className="text-xs text-text-secondary mt-2 text-center">Restaurar sobrescribirá todos los datos actuales.</p>
        </div>

        {/* Danger Zone */}
        <div className="bg-red-900/50 p-6 rounded-lg border border-danger">
           <h3 className="text-xl font-bold mb-4 text-danger">Zona de Peligro</h3>
           <div className="flex justify-between items-center">
                <div>
                    <p className="font-semibold">Borrar todos los datos</p>
                    <p className="text-sm text-text-secondary">Esta acción es irreversible y eliminará clientes, eventos y toda la configuración.</p>
                </div>
                <button onClick={() => setIsClearDataModalOpen(true)} className="bg-danger text-white font-bold py-2 px-4 rounded-lg">Borrar Datos</button>
           </div>
        </div>
      </div>
      
      <DestructiveConfirmationModal
        isOpen={isClearDataModalOpen}
        onClose={() => setIsClearDataModalOpen(false)}
        onConfirm={handleClearData}
        title="Confirmar Borrado Total de Datos"
        message="Esta acción es irreversible. Para confirmar, por favor ingresa tu clave de acceso actual. Todos los datos de la aplicación serán eliminados."
      />
    </div>
  );
};

export default SettingsManager;