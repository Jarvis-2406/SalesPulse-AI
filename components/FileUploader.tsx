import React, { useRef, useState } from 'react';
import { UploadIcon, Spinner } from './icons';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
  error: string | null;
  dataLoaded: boolean;
  onReset: () => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect, isLoading, error, dataLoaded, onReset }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      onFileSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) {
      setFileName(file.name);
      onFileSelect(file);
    }
  };

  const handleReset = () => {
    setFileName(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
    onReset();
  };

  if (dataLoaded) {
    return (
      <div className="text-center p-6 bg-white/80 rounded-lg border border-green-500/50">
        <p className="text-lg font-medium text-slate-800">
          <span className="font-bold text-green-600">{fileName}</span> loaded.
        </p>
        <p className="text-sm text-slate-500 mt-1">The AI agent is now ready.</p>
        <button
          onClick={handleReset}
          className="mt-4 px-4 py-2 text-sm font-medium text-purple-700 bg-purple-100 rounded-md hover:bg-purple-200 transition-colors"
        >
          Upload New File
        </button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <label
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="flex justify-center w-full h-40 px-4 transition bg-white/50 border-2 border-slate-300 border-dashed rounded-md appearance-none cursor-pointer hover:border-purple-500 focus:outline-none"
      >
        <span className="flex flex-col items-center justify-center space-y-2">
          <UploadIcon className="w-10 h-10 text-slate-400" />
          <span className="font-medium text-slate-600">
            Drop your file here or <span className="text-brand-mauve underline">browse</span>
          </span>
          <span className="text-xs text-slate-500">Supports .csv, .xls, and .xlsx</span>
        </span>
        <input ref={fileInputRef} type="file" name="file_upload" className="hidden" accept=".csv,.xls,.xlsx" onChange={handleFileChange} />
      </label>
      {isLoading && <div className="flex items-center justify-center mt-4 text-slate-200"><Spinner className="w-5 h-5 mr-2"/> Parsing file...</div>}
      {error && <p className="mt-2 text-sm text-red-500 text-center">{error}</p>}
      {fileName && !isLoading && !error && <p className="mt-2 text-sm text-slate-200 text-center">Selected: {fileName}</p>}
    </div>
  );
};

export default FileUploader;