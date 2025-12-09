import { supabase } from '../supabase';

/**
 * Analytics Database Queries
 */

/**
 * Get document volume by date range
 * @param {string} startDate - Start date (ISO format)
 * @param {string} endDate - End date (ISO format)
 * @returns {Array} Documents within date range
 */
export async function getDocumentVolume(startDate, endDate) {
  const { data, error } = await supabase
    .from('documents')
    .select('uploaded_at, status, doc_type')
    .gte('uploaded_at', startDate)
    .lte('uploaded_at', endDate)
    .order('uploaded_at');

  if (error) throw error;
  return data;
}

/**
 * Get documents by type
 * @returns {Array} Document counts grouped by type
 */
export async function getDocumentsByType() {
  const { data, error } = await supabase
    .from('documents')
    .select('doc_type, status')
    .order('doc_type');

  if (error) throw error;

  // Group by type
  const grouped = data.reduce((acc, doc) => {
    if (!acc[doc.doc_type]) {
      acc[doc.doc_type] = { type: doc.doc_type, count: 0 };
    }
    acc[doc.doc_type].count++;
    return acc;
  }, {});

  return Object.values(grouped);
}

/**
 * Get processing efficiency metrics
 * @returns {Object} Efficiency statistics
 */
export async function getProcessingEfficiency() {
  const { data, error } = await supabase
    .from('documents')
    .select('status');

  if (error) throw error;

  const total = data.length;
  const straightThrough = data.filter(d =>
    d.status === 'Approved' || d.status === 'Exported'
  ).length;
  const manualReview = data.filter(d =>
    d.status === 'Action Required'
  ).length;

  return {
    total,
    straightThrough,
    manualReview,
    straightThroughPercentage: total > 0 ? Math.round((straightThrough / total) * 100) : 0,
    manualReviewPercentage: total > 0 ? Math.round((manualReview / total) * 100) : 0,
  };
}

/**
 * Get average confidence scores by document type
 * @returns {Array} Average confidence by document type
 */
export async function getAverageConfidenceByType() {
  const { data, error } = await supabase
    .from('documents')
    .select('doc_type, confidence_score')
    .not('confidence_score', 'is', null);

  if (error) throw error;

  // Group and calculate averages
  const grouped = data.reduce((acc, doc) => {
    if (!acc[doc.doc_type]) {
      acc[doc.doc_type] = { type: doc.doc_type, scores: [] };
    }
    acc[doc.doc_type].scores.push(doc.confidence_score);
    return acc;
  }, {});

  return Object.values(grouped).map(group => ({
    type: group.type,
    avgConfidence: Math.round(
      group.scores.reduce((a, b) => a + b, 0) / group.scores.length
    ),
  }));
}

/**
 * Get document statistics
 * @returns {Object} Overall statistics
 */
export async function getDocumentStatistics() {
  const { data, error } = await supabase
    .from('documents')
    .select('status, doc_type, confidence_score');

  if (error) throw error;

  // Group by status
  const byStatus = data.reduce((acc, doc) => {
    acc[doc.status] = (acc[doc.status] || 0) + 1;
    return acc;
  }, {});

  // Group by type
  const byType = data.reduce((acc, doc) => {
    acc[doc.doc_type] = (acc[doc.doc_type] || 0) + 1;
    return acc;
  }, {});

  // Calculate average confidence
  const confidenceScores = data
    .filter(d => d.confidence_score !== null)
    .map(d => d.confidence_score);
  const avgConfidence = confidenceScores.length > 0
    ? Math.round(confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length)
    : 0;

  return {
    totalDocuments: data.length,
    byStatus,
    byType,
    avgConfidence,
  };
}

/**
 * Get recent exports
 * @param {number} limit - Number of exports to return (default: 10)
 * @returns {Array} Recent exported documents
 */
export async function getRecentExports(limit = 10) {
  const { data, error } = await supabase
    .from('documents')
    .select('id, filename, doc_type, exported_at')
    .eq('status', 'Exported')
    .not('exported_at', 'is', null)
    .order('exported_at', { ascending: false })
    .limit(limit);

  if (error) throw error;

  return data.map(doc => ({
    id: doc.id,
    filename: doc.filename,
    type: doc.doc_type,
    exportedAt: new Date(doc.exported_at).toLocaleString(),
  }));
}
