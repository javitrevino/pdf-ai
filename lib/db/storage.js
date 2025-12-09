import { supabase } from '../supabase';

/**
 * Supabase Storage Operations for Document Files
 */

const BUCKET_NAME = 'document-uploads';

/**
 * Upload file to Supabase Storage
 * @param {File} file - The file to upload
 * @returns {Object} Upload result with file path, URL, and metadata
 */
export async function uploadDocument(file) {
  // Generate unique filename
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(7);
  const fileExt = file.name.split('.').pop();
  const filename = `${timestamp}-${randomString}.${fileExt}`;
  const filePath = `documents/${filename}`;

  // Upload to Supabase Storage
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  // Get public URL (or signed URL for private buckets)
  const { data: { publicUrl } } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    filePath: data.path,
    publicUrl,
    filename,
    originalFilename: file.name,
    fileSize: file.size,
    mimeType: file.type,
  };
}

/**
 * Get signed URL for viewing document
 * @param {string} filePath - Path to file in storage
 * @param {number} expiresIn - URL expiration time in seconds (default: 1 hour)
 * @returns {string} Signed URL
 */
export async function getDocumentUrl(filePath, expiresIn = 3600) {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(filePath, expiresIn);

  if (error) throw error;
  return data.signedUrl;
}

/**
 * Delete document from storage
 * @param {string} filePath - Path to file in storage
 */
export async function deleteDocumentFile(filePath) {
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([filePath]);

  if (error) throw error;
}

/**
 * Download document
 * @param {string} filePath - Path to file in storage
 * @returns {Blob} File data
 */
export async function downloadDocument(filePath) {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(filePath);

  if (error) throw error;
  return data;
}

/**
 * List all documents in storage
 * @param {string} folder - Folder to list (default: 'documents')
 * @returns {Array} List of files
 */
export async function listDocuments(folder = 'documents') {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .list(folder, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error) throw error;
  return data;
}
