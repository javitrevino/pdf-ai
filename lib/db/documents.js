import { supabase } from '../supabase';

/**
 * Documents Database Operations
 */

/**
 * Get all documents (queue view)
 * @returns {Array} Array of documents formatted for queue UI
 */
export async function getDocuments() {
  const { data, error } = await supabase
    .from('document_queue')
    .select('*');

  if (error) throw error;

  return data.map(doc => ({
    id: doc.id,
    filename: doc.filename,
    type: doc.type,
    date: doc.date,
    status: doc.status,
    uploadedAt: doc.uploaded_at_time,
    confidenceScore: doc.confidence_score,
  }));
}

/**
 * Get document by ID with all details
 * @param {string} documentId - Document UUID
 * @returns {Object} Complete document with fields, line items, and totals
 */
export async function getDocumentById(documentId) {
  // Get document
  const { data: document, error: docError } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .single();

  if (docError) throw docError;

  // Get fields
  const { data: fields, error: fieldsError } = await supabase
    .from('document_fields')
    .select('*')
    .eq('document_id', documentId);

  if (fieldsError) throw fieldsError;

  // Get line items
  const { data: lineItems, error: lineItemsError } = await supabase
    .from('line_items')
    .select('*')
    .eq('document_id', documentId)
    .order('line_number');

  if (lineItemsError) throw lineItemsError;

  // Get totals
  const { data: totals, error: totalsError } = await supabase
    .from('document_totals')
    .select('*')
    .eq('document_id', documentId)
    .maybeSingle();

  // totalsError is ok if no totals exist

  // Transform to frontend format
  const fieldsObject = {};
  fields.forEach(f => {
    fieldsObject[f.field_name] = f.field_value;
  });

  return {
    id: document.id,
    filename: document.filename,
    type: document.doc_type,
    status: document.status,
    confidenceScore: document.confidence_score,
    filePath: document.file_path,
    extractedText: document.extracted_text,
    fields: fieldsObject,
    lineItems: lineItems.map(li => ({
      id: li.id,
      description: li.description,
      quantity: li.quantity,
      unitPrice: li.unit_price,
      amount: li.amount,
    })),
    totals: totals ? {
      subtotal: totals.subtotal,
      tax: totals.tax,
      totalAmount: totals.total_amount,
    } : null,
  };
}

/**
 * Create document record (after upload)
 * @param {Object} documentData - Document metadata
 * @returns {Object} Created document
 */
export async function createDocument(documentData) {
  const { data, error } = await supabase
    .from('documents')
    .insert({
      filename: documentData.filename,
      original_filename: documentData.originalFilename,
      file_path: documentData.filePath,
      file_size: documentData.fileSize,
      mime_type: documentData.mimeType,
      doc_type: documentData.docType || 'Processing...',
      status: 'Ingested',
      confidence_score: null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update document status
 * @param {string} documentId - Document UUID
 * @param {string} status - New status
 * @param {Object} additionalData - Additional fields to update
 * @returns {Object} Updated document
 */
export async function updateDocumentStatus(documentId, status, additionalData = {}) {
  const updates = {
    status,
    ...additionalData,
  };

  // Set timestamp based on status
  if (status === 'Processing') {
    updates.processed_at = new Date().toISOString();
  } else if (status === 'Approved') {
    updates.approved_at = new Date().toISOString();
  } else if (status === 'Exported') {
    updates.exported_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('documents')
    .update(updates)
    .eq('id', documentId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete document
 * @param {string} documentId - Document UUID
 */
export async function deleteDocument(documentId) {
  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', documentId);

  if (error) throw error;
}
