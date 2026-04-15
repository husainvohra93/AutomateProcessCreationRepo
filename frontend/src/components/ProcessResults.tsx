import { ApiResponse, ProcessResult } from '../App';

interface ProcessResultsProps {
  response: ApiResponse;
  onReset: () => void;
}

export default function ProcessResults({ response, onReset }: ProcessResultsProps) {
  const { totalPending, totalSuccess, totalError, results, message } = response;

  return (
    <div className="space-y-6">
      {/* Summary bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap gap-6 items-center justify-between">
        <div className="flex gap-6">
          <Stat label="Processed" value={totalPending} color="text-gray-800" />
          <Stat label="Success" value={totalSuccess} color="text-green-600" />
          <Stat label="Failed" value={totalError} color="text-red-600" />
        </div>
        <button
          onClick={onReset}
          className="px-4 py-2 text-sm font-medium text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Upload another file
        </button>
      </div>

      {/* No pending rows message */}
      {message && results.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800 text-sm">
          {message}
        </div>
      )}

      {/* Per-process cards */}
      {results.map((result, idx) => (
        <ResultCard key={idx} result={result} />
      ))}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

function ResultCard({ result }: { result: ProcessResult }) {
  const isSuccess = result.status === 'success';

  return (
    <div className={`bg-white border rounded-xl overflow-hidden ${isSuccess ? 'border-green-200' : 'border-red-200'}`}>
      {/* Card header */}
      <div className={`px-5 py-4 flex items-center justify-between ${isSuccess ? 'bg-green-50' : 'bg-red-50'}`}>
        <div>
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            {result.application}
          </span>
          <h3 className="text-lg font-semibold text-gray-900 mt-0.5">{result.processName}</h3>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
          isSuccess ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {isSuccess ? `${result.fileCount} file${result.fileCount !== 1 ? 's' : ''} generated` : 'Failed'}
        </span>
      </div>

      {/* Card body */}
      <div className="px-5 py-4">
        {isSuccess && result.files.length > 0 ? (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Generated files
            </p>
            <ul className="space-y-1">
              {result.files.map((filePath, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="text-green-500 mt-0.5 flex-shrink-0">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd"
                        d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                        clipRule="evenodd" />
                    </svg>
                  </span>
                  <code className="text-xs bg-gray-100 px-2 py-0.5 rounded break-all">{filePath}</code>
                </li>
              ))}
            </ul>
          </div>
        ) : !isSuccess ? (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Error</p>
            <p className="text-sm text-red-600 bg-red-50 rounded p-3 font-mono whitespace-pre-wrap">
              {result.error}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
