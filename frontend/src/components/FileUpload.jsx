import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  FileText,
  Table,
  CheckCircle,
  Loader,
  X,
  Database,
} from "lucide-react";
import { uploadFile, indexPdf } from "../api";

const FileCard = ({ file, onRemove }) => {
  const isCSV = file.type === "csv" || file.type === "xlsx";
  const isPDF = file.type === "pdf";

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-[#161b22] border border-[#30363d] group">
      <div
        className={`p-2 rounded-md ${isCSV ? "bg-green-500/10 text-green-400" : "bg-blue-500/10 text-blue-400"}`}
      >
        {isCSV ? <Table size={16} /> : <FileText size={16} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[#e6edf3] truncate">
          {file.filename}
        </p>
        <p className="text-xs text-[#7d8590]">
          {(file.size_bytes / 1024).toFixed(1)} KB · {file.type.toUpperCase()}
        </p>
      </div>
      {file.indexed && (
        <div className="flex items-center gap-1 text-xs text-green-400">
          <Database size={12} />
          <span>Indexed</span>
        </div>
      )}
      <CheckCircle size={16} className="text-green-400 shrink-0" />
    </div>
  );
};

export default function FileUpload({
  uploadedFiles,
  setUploadedFiles,
  selectedFiles,
  setSelectedFiles,
}) {
  const [uploading, setUploading] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [error, setError] = useState(null);

  const onDrop = useCallback(
    async (acceptedFiles) => {
      setUploading(true);
      setError(null);

      for (const file of acceptedFiles) {
        try {
          const result = await uploadFile(file);
          const fileData = { ...result, indexed: false };

          if (result.type === "pdf") {
            setIndexing(true);
            try {
              await indexPdf(result.filename);
              fileData.indexed = true;
            } catch {
              fileData.indexed = false;
            }
            setIndexing(false);
          }

          setUploadedFiles((prev) => {
            const exists = prev.find((f) => f.filename === result.filename);
            if (exists)
              return prev.map((f) =>
                f.filename === result.filename ? fileData : f,
              );
            return [...prev, fileData];
          });

          setSelectedFiles((prev) => {
            const ext = result.type;
            if (ext === "pdf") return { ...prev, pdf: result.filename };
            if (ext === "csv" || ext === "xlsx")
              return { ...prev, csv: result.filename };
            return prev;
          });
        } catch (err) {
          setError(err.response?.data?.detail || "Upload failed");
        }
      }
      setUploading(false);
    },
    [setUploadedFiles, setSelectedFiles],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/pdf": [".pdf"],
    },
    multiple: true,
  });

  return (
    <div className="flex flex-col gap-4">
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
          ${
            isDragActive
              ? "border-[#2f81f7] bg-[#2f81f7]/5"
              : "border-[#30363d] hover:border-[#484f58] hover:bg-[#161b22]/50"
          }
        `}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div
            className={`p-3 rounded-full transition-colors ${isDragActive ? "bg-[#2f81f7]/20" : "bg-[#21262d]"}`}
          >
            <Upload
              size={24}
              className={isDragActive ? "text-[#2f81f7]" : "text-[#7d8590]"}
            />
          </div>
          <div>
            <p className="text-sm font-medium text-[#e6edf3]">
              {isDragActive
                ? "Drop files here"
                : "Drop files or click to upload"}
            </p>
            <p className="text-xs text-[#7d8590] mt-1">
              CSV, XLSX, or PDF · Max 50MB
            </p>
          </div>
        </div>

        {(uploading || indexing) && (
          <div className="absolute inset-0 rounded-xl bg-[#0d1117]/80 flex items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-[#e6edf3]">
              <Loader size={16} className="animate-spin text-[#2f81f7]" />
              {indexing
                ? "Indexing PDF into vector database..."
                : "Uploading..."}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <X size={14} />
          {error}
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-[#7d8590] uppercase tracking-wider">
            Uploaded Files
          </p>
          {uploadedFiles.map((file) => (
            <FileCard key={file.filename} file={file} />
          ))}
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="p-3 rounded-lg bg-[#161b22] border border-[#30363d]">
          <p className="text-xs font-medium text-[#7d8590] uppercase tracking-wider mb-2">
            Active Context
          </p>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#7d8590]">Spreadsheet</span>
              <span className="text-xs font-mono text-[#e6edf3]">
                {selectedFiles.csv || "None"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#7d8590]">Report</span>
              <span className="text-xs font-mono text-[#e6edf3]">
                {selectedFiles.pdf || "None"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
