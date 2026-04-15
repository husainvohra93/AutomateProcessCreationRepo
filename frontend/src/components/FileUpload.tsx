import { useRef, useState, DragEvent, ChangeEvent } from 'react';
import axios from 'axios';
import { ApiResponse } from '../App';

interface FileUploadProps {
  onProcessed: (response: ApiResponse) => void;
  onError: (error: string) => void;
  isProcessing: boolean;
  setIsProcessing: (v: boolean) => void;
}

export default function FileUpload({
  onProcessed,
  onError,
  isProcessing,
  setIsProcessing,
}: FileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptFile = (file: File) => {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
      onError('Please upload an .xlsx or .xls file.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) acceptFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) acceptFile(file);
  };

  const handleProcess = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const { data } = await axios.post<ApiResponse>('/api/process-excel', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300_000, // 5 min — Claude may take time per row
      });
      onProcessed(data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = err.response?.data?.error || err.message;
        onError(msg);
      } else {
        onError('An unexpected error occurred.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isProcessing && inputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors
          ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-gray-50'}
          ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={handleFileChange}
          disabled={isProcessing}
        />
        <div className="flex flex-col items-center gap-3">
          <svg className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {selectedFile ? (
            <div>
              <p className="text-base font-semibold text-gray-800">{selectedFile.name}</p>
              <p className="text-sm text-gray-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
            </div>
          ) : (
            <div>
              <p className="text-base font-semibold text-gray-700">
                Drop your Excel file here, or <span className="text-blue-600">browse</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">Supports .xlsx and .xls</p>
            </div>
          )}
        </div>
      </div>

      {/* Expected format info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
        <p className="font-semibold text-blue-800 mb-2">Expected Excel columns:</p>
        <div className="grid grid-cols-2 gap-1 text-blue-700">
          <span><strong>Application</strong> — App name</span>
          <span><strong>TechStack</strong> — e.g. Springboot, React, MongoDB</span>
          <span><strong>ProcessName</strong> — e.g. CreateEmployee</span>
          <span><strong>ProcessDescription</strong> — Natural language description</span>
          <span className="col-span-2"><strong>Status</strong> — Rows with <code className="bg-blue-100 px-1 rounded">To be done</code> will be processed</span>
        </div>
      </div>

      {/* Process button */}
      <button
        onClick={handleProcess}
        disabled={!selectedFile || isProcessing}
        className={`
          w-full py-3 px-6 rounded-lg font-semibold text-white transition-colors
          ${!selectedFile || isProcessing
            ? 'bg-gray-300 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'}
        `}
      >
        {isProcessing ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Generating code with Claude AI...
          </span>
        ) : (
          'Process Excel'
        )}
      </button>
    </div>
  );
}
