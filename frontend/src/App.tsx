import { useState } from 'react';
import FileUpload from './components/FileUpload';
import ProcessResults from './components/ProcessResults';

export interface ProcessResult {
  application: string;
  processName: string;
  status: 'success' | 'error';
  fileCount?: number;
  files: string[];
  error?: string;
}

export interface ApiResponse {
  totalPending: number;
  totalSuccess: number;
  totalError: number;
  results: ProcessResult[];
  message?: string;
}

function App() {
  const [apiResponse, setApiResponse] = useState<ApiResponse | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleProcessed = (response: ApiResponse) => {
    setApiResponse(response);
    setIsProcessing(false);
    setUploadError(null);
  };

  const handleError = (error: string) => {
    setUploadError(error);
    setIsProcessing(false);
  };

  const handleReset = () => {
    setApiResponse(null);
    setUploadError(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900">Automate Process Creation</h1>
          <p className="text-sm text-gray-500 mt-1">
            Upload your Excel sheet to auto-generate code for all "To be done" processes
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {!apiResponse ? (
          <>
            <FileUpload
              onProcessed={handleProcessed}
              onError={handleError}
              isProcessing={isProcessing}
              setIsProcessing={setIsProcessing}
            />
            {uploadError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm font-medium">Error</p>
                <p className="text-red-600 text-sm mt-1">{uploadError}</p>
              </div>
            )}
          </>
        ) : (
          <ProcessResults response={apiResponse} onReset={handleReset} />
        )}
      </main>
    </div>
  );
}

export default App;
