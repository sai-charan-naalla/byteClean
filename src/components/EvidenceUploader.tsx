import React, { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  AlertCircle,
  Eye,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { EvidenceFile } from '../types';
import {
  validateEvidenceFile,
  uploadEvidenceFile,
} from '../services/storageService';

interface EvidenceUploaderProps {
  label?: string;
  helperText?: string;
  files: EvidenceFile[];
  onChange: (files: EvidenceFile[]) => void;
  storageBasePath: string;
  uploadedBy: string;
  disabled?: boolean;
}

export const EvidenceUploader: React.FC<EvidenceUploaderProps> = ({
  label = 'Upload Evidence Photos / Documents',
  helperText = 'Supported formats: PNG, JPG, JPEG, PDF (up to 10MB each)',
  files,
  onChange,
  storageBasePath,
  uploadedBy,
  disabled = false,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewModalFile, setPreviewModalFile] = useState<EvidenceFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);
    setUploading(true);
    setUploadProgress(10);

    const uploadedResults: EvidenceFile[] = [];

    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const validation = validateEvidenceFile(file);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        const evidence = await uploadEvidenceFile(
          file,
          storageBasePath,
          uploadedBy,
          (prog) => setUploadProgress(prog)
        );
        uploadedResults.push(evidence);
      }

      onChange([...files, ...uploadedResults]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload selected file.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || uploading) return;
    handleFilesSelected(e.dataTransfer.files);
  };

  const removeFile = (index: number) => {
    const updated = [...files];
    updated.splice(index, 1);
    onChange(updated);
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-gray-800">{label}</label>
        <span className="text-xs text-gray-500">{files.length} attached</span>
      </div>

      {/* Drag & Drop Area */}
      <div
        id="dropzone-evidence"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !disabled && !uploading && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
          disabled
            ? 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
            : 'border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          className="hidden"
          onChange={(e) => handleFilesSelected(e.target.files)}
          disabled={disabled || uploading}
        />

        <div className="flex flex-col items-center justify-center gap-2">
          {uploading ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-emerald-800">
                Uploading evidence... {uploadProgress > 0 ? `${uploadProgress}%` : ''}
              </p>
              <div className="w-48 h-2 bg-emerald-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${Math.max(15, uploadProgress)}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="p-3 bg-white rounded-full shadow-sm border border-emerald-100 text-emerald-700">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  Click to browse or drag & drop files
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{helperText}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Uploaded File List */}
      {files.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {files.map((file, idx) => {
            const isImage = file.fileType.startsWith('image/');
            const isPdf = file.fileType.includes('pdf');

            return (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-gray-200 shadow-xs hover:border-gray-300 transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {isImage ? (
                    <img
                      src={file.downloadURL}
                      alt={file.fileName}
                      className="w-10 h-10 object-cover rounded-md border border-gray-100 bg-gray-50 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                      <FileText className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-gray-800 truncate" title={file.fileName}>
                      {file.fileName}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {formatBytes(file.fileSize)} • {isPdf ? 'PDF' : 'Image'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 ml-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModalFile(file)}
                    className="p-1.5 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                    title="Preview file"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Dialog */}
      {previewModalFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-800 truncate">
                {previewModalFile.fileName}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewModalFile(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold px-2 py-0.5 rounded hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto py-4 flex items-center justify-center bg-gray-50 rounded-xl my-2">
              {previewModalFile.fileType.startsWith('image/') ? (
                <img
                  src={previewModalFile.downloadURL}
                  alt={previewModalFile.fileName}
                  className="max-h-[60vh] max-w-full object-contain rounded-md shadow-xs"
                />
              ) : (
                <div className="text-center p-8">
                  <FileText className="w-16 h-16 text-rose-500 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-gray-800">{previewModalFile.fileName}</p>
                  <p className="text-xs text-gray-500 mt-1 mb-4">PDF Document ({formatBytes(previewModalFile.fileSize)})</p>
                  <a
                    href={previewModalFile.downloadURL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition"
                  >
                    Open PDF in New Window
                  </a>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setPreviewModalFile(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-200 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
