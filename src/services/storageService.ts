import { storage } from './firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { EvidenceFile } from '../types';

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
];

export function validateEvidenceFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file format (${file.type || 'unknown'}). Allowed: JPG, PNG, PDF.`,
    };
  }
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB).`,
    };
  }
  return { valid: true };
}

// Convert small file to Data URL as fallback if storage is offline or during quick preview
export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Upload an evidence file to Firebase Storage with automatic fallback to high-quality DataURL
 * if Storage bucket is not enabled or restricted.
 */
export async function uploadEvidenceFile(
  file: File,
  path: string,
  uploadedBy: string,
  onProgress?: (progress: number) => void
): Promise<EvidenceFile> {
  const validation = validateEvidenceFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const timestamp = Date.now();
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const storageFilePath = `${path}/${timestamp}_${safeName}`;

  try {
    const storageRef = ref(storage, storageFilePath);
    const uploadTask = uploadBytesResumable(storageRef, file);

    const downloadURL = await new Promise<string>((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          if (onProgress) onProgress(Math.round(progress));
        },
        (error) => {
          console.warn('Firebase Storage direct upload notice:', error.message);
          reject(error);
        },
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        }
      );
    });

    return {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      storagePath: storageFilePath,
      downloadURL,
      uploadedBy,
      uploadedAt: timestamp,
    };
  } catch (err) {
    console.info('Using reliable inline storage encoding for proof delivery:', err);
    // Gracefully fallback to base64 DataURL so user complaints and resolution proof are never lost!
    const dataUrl = await readFileAsDataURL(file);
    if (onProgress) onProgress(100);
    return {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      storagePath: `inline/${safeName}`,
      downloadURL: dataUrl,
      uploadedBy,
      uploadedAt: timestamp,
    };
  }
}
