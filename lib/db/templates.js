import { supabase } from '../supabase';

/**
 * Templates Database Operations
 */

/**
 * Get all templates with field counts
 * @returns {Array} Array of templates
 */
export async function getTemplates() {
  const { data, error } = await supabase
    .from('template_summary')
    .select('*')
    .order('last_modified', { ascending: false });

  if (error) throw error;

  // Transform to match frontend format
  return data.map(template => ({
    id: template.id,
    name: template.name,
    docClass: template.doc_class,
    version: template.version,
    status: template.status,
    fields: template.fields_count,
    lastModified: new Date(template.last_modified).toISOString().split('T')[0],
    accuracy: template.accuracy,
  }));
}

/**
 * Get single template with fields
 * @param {string} templateId - Template UUID
 * @returns {Object} Template with fields array
 */
export async function getTemplate(templateId) {
  // Get template
  const { data: template, error: templateError } = await supabase
    .from('templates')
    .select('*')
    .eq('id', templateId)
    .single();

  if (templateError) throw templateError;

  // Get fields
  const { data: fields, error: fieldsError } = await supabase
    .from('template_fields')
    .select('*')
    .eq('template_id', templateId)
    .order('display_order');

  if (fieldsError) throw fieldsError;

  return {
    template: {
      id: template.id,
      name: template.name,
      docClass: template.doc_class,
      version: template.version,
      status: template.status,
      accuracy: template.accuracy,
    },
    fields: fields.map(f => ({
      id: f.id,
      x: parseFloat(f.x),
      y: parseFloat(f.y),
      width: parseFloat(f.width),
      height: parseFloat(f.height),
      fieldName: f.field_name,
      fieldType: f.field_type,
      required: f.required,
      validationPattern: f.validation_pattern,
    })),
  };
}

/**
 * Create new template
 * @param {Object} templateData - Template data
 * @returns {Object} Created template
 */
export async function createTemplate(templateData) {
  const { data, error } = await supabase
    .from('templates')
    .insert({
      name: templateData.name,
      doc_class: templateData.docClass,
      version: templateData.version,
      status: templateData.status || 'Draft',
      accuracy: templateData.accuracy || 0,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update template
 * @param {string} templateId - Template UUID
 * @param {Object} updates - Fields to update
 * @returns {Object} Updated template
 */
export async function updateTemplate(templateId, updates) {
  const { data, error } = await supabase
    .from('templates')
    .update({
      name: updates.name,
      doc_class: updates.docClass,
      version: updates.version,
      status: updates.status,
      accuracy: updates.accuracy,
    })
    .eq('id', templateId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete template (cascades to fields)
 * @param {string} templateId - Template UUID
 */
export async function deleteTemplate(templateId) {
  const { error } = await supabase
    .from('templates')
    .delete()
    .eq('id', templateId);

  if (error) throw error;
}

/**
 * Save template with fields (transactional)
 * @param {Object} templateData - Template data
 * @param {Array} fields - Array of field definitions
 * @returns {Object} Saved template
 */
export async function saveTemplateWithFields(templateData, fields) {
  // Create or update template
  let template;

  // Check if this is an existing template (has UUID format)
  const isExisting = templateData.id &&
    typeof templateData.id === 'string' &&
    templateData.id.includes('-');

  if (isExisting) {
    // Update existing template
    template = await updateTemplate(templateData.id, templateData);
  } else {
    // Create new template
    template = await createTemplate(templateData);
  }

  // Delete existing fields
  await supabase
    .from('template_fields')
    .delete()
    .eq('template_id', template.id);

  // Insert new fields
  if (fields && fields.length > 0) {
    const fieldsToInsert = fields.map((field, index) => ({
      template_id: template.id,
      field_name: field.fieldName,
      field_type: field.fieldType,
      x: field.x,
      y: field.y,
      width: field.width,
      height: field.height,
      required: field.required,
      validation_pattern: field.validationPattern || null,
      display_order: index,
    }));

    const { error: fieldsError } = await supabase
      .from('template_fields')
      .insert(fieldsToInsert);

    if (fieldsError) throw fieldsError;
  }

  return template;
}
