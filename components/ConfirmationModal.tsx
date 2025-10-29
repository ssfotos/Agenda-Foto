import React from 'react';
import Modal from './Modal';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
  if (!isOpen) return null;
    
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="space-y-6">
        <p className="text-text-secondary text-lg">{message}</p>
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
            onClick={onConfirm}
            className="bg-danger text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-all"
          >
            Confirmar y Borrar
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmationModal;