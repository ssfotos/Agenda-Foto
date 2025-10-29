
import React, { useState } from 'react';
import Modal from './Modal';

interface DestructiveConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (password: string) => void;
  title: string;
  message: string;
}

const DestructiveConfirmationModal: React.FC<DestructiveConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
  const [accessKey, setAccessKey] = useState('');

  const handleConfirm = () => {
    if (accessKey) {
      onConfirm(accessKey);
    } else {
      alert("Por favor, ingresa tu clave de acceso para confirmar.");
    }
  };

  if (!isOpen) return null;
    
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="space-y-6">
        <p className="text-text-secondary text-lg">{message}</p>
        <div>
           <label htmlFor="key-confirm" className="sr-only">Clave de Acceso</label>
           <input
                id="key-confirm"
                type="password"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder="Ingresa tu clave de acceso para confirmar"
                className="w-full bg-primary p-2 rounded-md border border-gray-600"
            />
        </div>
        <div className="flex justify-end pt-4 border-t border-gray-700">
          <button
            type="button"
            onClick={onClose}
            className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="bg-danger text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-all"
          >
            Confirmar y Borrar
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default DestructiveConfirmationModal;