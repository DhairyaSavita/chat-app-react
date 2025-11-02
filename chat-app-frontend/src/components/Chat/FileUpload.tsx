import React, { useRef, useState } from 'react';
import { Message } from '../../types';
import { uploadAPI } from '../../utils/api';

interface FileUploadProps {
  conversationId: string;
  onFileUpload: (message: Message) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ conversationId, onFileUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    await uploadFile(files[0]);
  };

  const uploadFile = async (file: File) => {
    if (!file) return;

    setIsUploading(true);
    
    try {
      const response = await uploadAPI.uploadFile(conversationId, file);
      onFileUpload(response.data.data.message);
    } catch (error) {
      console.error('File upload error:', error);
      alert('Failed to upload file');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      uploadFile(files[0]);
    }
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
      />
      
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="file-upload-button"
      >
        {isUploading ? 'Uploading...' : '📎'}
      </button>

      <div
        className="drop-zone"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        style={{
          border: '2px dashed #ccc',
          padding: '20px',
          textAlign: 'center',
          margin: '10px 0',
          display: 'none' // Show on drag over with CSS
        }}
      >
        Drop files here to upload
      </div>
    </div>
  );
};

export default FileUpload;