/**
 * Database Utilities Barrel Export
 *
 * This file exports all database utility functions for easy importing
 * throughout the application.
 *
 * Usage:
 * import { getTemplates, uploadDocument, saveDocumentExtraction } from '@/lib/db';
 */

// Template operations
export {
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  saveTemplateWithFields,
} from './templates';

// Document operations
export {
  getDocuments,
  getDocumentById,
  createDocument,
  updateDocumentStatus,
  deleteDocument,
} from './documents';

// Field and line item operations
export {
  saveDocumentFields,
  updateDocumentField,
  saveLineItems,
  saveDocumentTotals,
  saveDocumentExtraction,
} from './fields';

// Storage operations
export {
  uploadDocument,
  getDocumentUrl,
  deleteDocumentFile,
  downloadDocument,
  listDocuments,
} from './storage';

// Analytics operations
export {
  getDocumentVolume,
  getDocumentsByType,
  getProcessingEfficiency,
  getAverageConfidenceByType,
  getDocumentStatistics,
  getRecentExports,
} from './analytics';
