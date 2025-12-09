-- =============================================
-- MIGRATION: Add extracted_text column to documents table
-- =============================================
-- This migration adds OCR text storage to the documents table
-- Run this in Supabase SQL Editor
-- =============================================

-- Add extracted_text column to documents table
ALTER TABLE documents
ADD COLUMN IF NOT EXISTS extracted_text TEXT;

-- Add comment for documentation
COMMENT ON COLUMN documents.extracted_text IS 'Raw text extracted from document via OCR';

-- Optionally create a text search index for fast searching (GIN index)
-- Uncomment if you want full-text search capabilities
-- CREATE INDEX IF NOT EXISTS idx_documents_extracted_text_search
-- ON documents USING gin(to_tsvector('english', extracted_text));

-- =============================================
-- MIGRATION COMPLETE!
-- =============================================
-- The documents table now supports storing OCR extracted text.
-- Your Next.js app can now save extracted_text when processing documents.
-- =============================================
