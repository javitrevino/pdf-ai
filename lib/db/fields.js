import { supabase } from '../supabase';

/**
 * Document Fields and Line Items Operations
 */

/**
 * Helper: Infer field type from field name
 * @param {string} fieldName - Field name
 * @returns {string} Inferred field type
 */
function inferFieldType(fieldName) {
  const name = fieldName.toLowerCase();

  if (name.includes('date')) return 'date';
  if (name.includes('amount') || name.includes('total') || name.includes('subtotal') || name.includes('tax')) return 'currency';
  if (name.includes('quantity') || name.includes('number') || name.includes('price')) return 'number';

  return 'text';
}

/**
 * Save document fields
 * @param {string} documentId - Document UUID
 * @param {Object} fields - Fields object (key-value pairs)
 * @returns {Array} Saved fields
 */
export async function saveDocumentFields(documentId, fields) {
  // Delete existing fields
  await supabase
    .from('document_fields')
    .delete()
    .eq('document_id', documentId);

  // Prepare fields for insertion
  const fieldsToInsert = Object.entries(fields).map(([fieldName, fieldValue]) => ({
    document_id: documentId,
    field_name: fieldName,
    field_value: fieldValue,
    field_type: inferFieldType(fieldName),
    confidence_score: 95, // Default confidence
    manually_edited: false,
  }));

  const { data, error } = await supabase
    .from('document_fields')
    .insert(fieldsToInsert)
    .select();

  if (error) throw error;
  return data;
}

/**
 * Update single field
 * @param {string} documentId - Document UUID
 * @param {string} fieldName - Field name
 * @param {string} fieldValue - New field value
 * @returns {Object} Updated field
 */
export async function updateDocumentField(documentId, fieldName, fieldValue) {
  const { data, error } = await supabase
    .from('document_fields')
    .update({
      field_value: fieldValue,
      manually_edited: true,
    })
    .eq('document_id', documentId)
    .eq('field_name', fieldName)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Save line items
 * @param {string} documentId - Document UUID
 * @param {Array} lineItems - Array of line item objects
 * @returns {Array} Saved line items
 */
export async function saveLineItems(documentId, lineItems) {
  // Delete existing line items
  await supabase
    .from('line_items')
    .delete()
    .eq('document_id', documentId);

  if (!lineItems || lineItems.length === 0) return [];

  // Prepare line items for insertion
  const itemsToInsert = lineItems.map((item, index) => ({
    document_id: documentId,
    line_number: index + 1,
    description: item.description,
    quantity: item.quantity,
    unit_price: item.unitPrice,
    amount: item.amount,
    confidence_score: 95,
  }));

  const { data, error } = await supabase
    .from('line_items')
    .insert(itemsToInsert)
    .select();

  if (error) throw error;
  return data;
}

/**
 * Save document totals
 * @param {string} documentId - Document UUID
 * @param {Object} totals - Totals object
 * @returns {Object} Saved totals
 */
export async function saveDocumentTotals(documentId, totals) {
  // Upsert totals (insert or update)
  const { data, error } = await supabase
    .from('document_totals')
    .upsert({
      document_id: documentId,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total_amount: totals.totalAmount,
      currency: 'USD',
    }, {
      onConflict: 'document_id',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Save complete document extraction (fields + line items + totals)
 * @param {string} documentId - Document UUID
 * @param {Object} extractionData - Object containing fields, lineItems, and totals
 * @returns {Object} Success response
 */
export async function saveDocumentExtraction(documentId, extractionData) {
  const { fields, lineItems, totals } = extractionData;

  // Save fields
  if (fields) {
    await saveDocumentFields(documentId, fields);
  }

  // Save line items
  if (lineItems) {
    await saveLineItems(documentId, lineItems);
  }

  // Save totals
  if (totals) {
    await saveDocumentTotals(documentId, totals);
  }

  return { success: true };
}
