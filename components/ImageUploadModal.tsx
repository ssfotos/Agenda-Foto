import React, { useState } from 'react';
import Modal from './Modal';

interface ImageUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File) => void;
  title?: string;
}

const ImageUploadModal: React.FC<ImageUploadModalProps> = ({ isOpen, onClose, onUpload, title = "Subir Imagen" }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedFile(null);
      setPreview(null);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      onUpload(selectedFile);
      onClose();
    } else {
      alert("Por favor, selecciona un archivo primero.");
    }
  };
  
  const handleClose = () => {
    setSelectedFile(null);
    setPreview(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <div className="space-y-4">
        <div className="w-full h-64 bg-primary border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center">
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-full max-w-full object-contain" />
          ) : (
            <p className="text-text-secondary">Vista previa de la imagen</p>
          )}
        </div>
        
        <input 
          type="file" 
          accept="image/*"
          onChange={handleFileChange}
          className="block w-full text-sm text-text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-accent file:text-primary hover:file:bg-opacity-80"
        />

        <div className="flex justify-end pt-4 border-t border-gray-700">
          <button type="button" onClick={handleClose} className="bg-secondary text-text-primary py-2 px-4 rounded-lg mr-2 hover:bg-primary">Cancelar</button>
          <button onClick={handleUpload} disabled={!selectedFile} className="bg-accent text-primary font-bold py-2 px-4 rounded-lg disabled:opacity-50">
            Subir
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ImageUploadModal;