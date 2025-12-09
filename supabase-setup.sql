-- =============================================
-- SUPABASE DATABASE SETUP FOR IDP DEMO APP
-- =============================================
-- Copy and paste this entire file into Supabase SQL Editor
-- and run it to set up all tables, indexes, policies, and views.
--
-- IMPORTANT: Run this in the following order:
-- 1. This file (all at once is fine)
-- 2. Then create the Storage bucket (see Section 3 below)
-- 3. Optionally run sample data at the end
-- =============================================

-- =============================================
-- SECTION 1: DATABASE SCHEMA
-- =============================================

-- Enable UUID extension for auto-generating UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TEMPLATES TABLE
-- Stores document template metadata
-- =============================================
CREATE TABLE templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    doc_class TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0',
    status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Active', 'Archived')),
    accuracy INTEGER DEFAULT 0 CHECK (accuracy >= 0 AND accuracy <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for query performance
CREATE INDEX idx_templates_status ON templates(status);
CREATE INDEX idx_templates_doc_class ON templates(doc_class);
CREATE INDEX idx_templates_updated_at ON templates(updated_at DESC);

-- =============================================
-- TEMPLATE_FIELDS TABLE
-- Stores field definitions for each template
-- =============================================
CREATE TABLE template_fields (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    field_name TEXT NOT NULL,
    field_type TEXT NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'currency')),
    -- Pixel-based coordinates for field positioning on canvas
    x NUMERIC NOT NULL,
    y NUMERIC NOT NULL,
    width NUMERIC NOT NULL,
    height NUMERIC NOT NULL,
    -- Validation settings
    required BOOLEAN NOT NULL DEFAULT true,
    validation_pattern TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_template_fields_template_id ON template_fields(template_id);
CREATE INDEX idx_template_fields_display_order ON template_fields(template_id, display_order);

-- =============================================
-- DOCUMENTS TABLE
-- Stores document metadata and processing status
-- =============================================
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    file_path TEXT, -- Path in Supabase Storage
    file_size INTEGER, -- File size in bytes
    mime_type TEXT,
    doc_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Ingested' CHECK (
        status IN ('Ingested', 'Processing', 'Classified', 'Action Required', 'Approved', 'Exported')
    ),
    template_id UUID REFERENCES templates(id) ON DELETE SET NULL,
    confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    exported_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_doc_type ON documents(doc_type);
CREATE INDEX idx_documents_uploaded_at ON documents(uploaded_at DESC);
CREATE INDEX idx_documents_template_id ON documents(template_id);

-- =============================================
-- DOCUMENT_FIELDS TABLE
-- Stores extracted field values for each document
-- =============================================
CREATE TABLE document_fields (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    field_name TEXT NOT NULL,
    field_value TEXT,
    field_type TEXT NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'currency')),
    confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
    manually_edited BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_document_fields_document_id ON document_fields(document_id);
CREATE INDEX idx_document_fields_field_name ON document_fields(document_id, field_name);

-- =============================================
-- LINE_ITEMS TABLE
-- Stores line items for documents (invoices, etc.)
-- =============================================
CREATE TABLE line_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    line_number INTEGER NOT NULL,
    description TEXT,
    quantity TEXT,
    unit_price TEXT,
    amount TEXT,
    confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_line_items_document_id ON line_items(document_id);
CREATE INDEX idx_line_items_line_number ON line_items(document_id, line_number);

-- =============================================
-- DOCUMENT_TOTALS TABLE
-- Stores calculated totals for documents
-- =============================================
CREATE TABLE document_totals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    subtotal TEXT,
    tax TEXT,
    total_amount TEXT,
    currency TEXT DEFAULT 'USD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(document_id)
);

-- Index for document lookup
CREATE INDEX idx_document_totals_document_id ON document_totals(document_id);

-- =============================================
-- AUDIT_LOG TABLE (Optional but recommended)
-- Tracks all changes for compliance
-- =============================================
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data JSONB,
    new_data JSONB,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for audit queries
CREATE INDEX idx_audit_log_table_record ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_log_changed_at ON audit_log(changed_at DESC);

-- =============================================
-- SECTION 2: TRIGGERS
-- =============================================

-- UPDATED_AT TRIGGER FUNCTION
-- Automatically updates updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all tables with updated_at
CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_fields_updated_at BEFORE UPDATE ON document_fields
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_line_items_updated_at BEFORE UPDATE ON line_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_totals_updated_at BEFORE UPDATE ON document_totals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- SECTION 3: ROW LEVEL SECURITY (RLS) POLICIES
-- Demo mode: Open access, no authentication required
-- =============================================

-- Enable RLS on all tables
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_totals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Create permissive policies for demo mode (no auth required)
-- TEMPLATES
CREATE POLICY "Allow all access to templates" ON templates
    FOR ALL USING (true) WITH CHECK (true);

-- TEMPLATE_FIELDS
CREATE POLICY "Allow all access to template_fields" ON template_fields
    FOR ALL USING (true) WITH CHECK (true);

-- DOCUMENTS
CREATE POLICY "Allow all access to documents" ON documents
    FOR ALL USING (true) WITH CHECK (true);

-- DOCUMENT_FIELDS
CREATE POLICY "Allow all access to document_fields" ON document_fields
    FOR ALL USING (true) WITH CHECK (true);

-- LINE_ITEMS
CREATE POLICY "Allow all access to line_items" ON line_items
    FOR ALL USING (true) WITH CHECK (true);

-- DOCUMENT_TOTALS
CREATE POLICY "Allow all access to document_totals" ON document_totals
    FOR ALL USING (true) WITH CHECK (true);

-- AUDIT_LOG
CREATE POLICY "Allow all access to audit_log" ON audit_log
    FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- SECTION 4: HELPER VIEWS
-- =============================================

-- View: Template Summary with Field Count
CREATE OR REPLACE VIEW template_summary AS
SELECT
    t.id,
    t.name,
    t.doc_class,
    t.version,
    t.status,
    t.accuracy,
    COUNT(tf.id) AS fields_count,
    t.updated_at AS last_modified
FROM templates t
LEFT JOIN template_fields tf ON t.id = tf.template_id
GROUP BY t.id, t.name, t.doc_class, t.version, t.status, t.accuracy, t.updated_at
ORDER BY t.updated_at DESC;

-- View: Document Queue Summary
CREATE OR REPLACE VIEW document_queue AS
SELECT
    d.id,
    d.filename,
    d.doc_type AS type,
    d.status,
    TO_CHAR(d.uploaded_at, 'YYYY-MM-DD') AS date,
    TO_CHAR(d.uploaded_at, 'HH12:MI AM') AS uploaded_at_time,
    d.confidence_score
FROM documents d
ORDER BY d.uploaded_at DESC;

-- =============================================
-- SECTION 5: STORAGE BUCKET SETUP
-- =============================================
-- NOTE: You can either run this SQL, OR create the bucket
-- manually in the Supabase Dashboard under Storage section.
--
-- To create manually:
-- 1. Go to Storage in Supabase Dashboard
-- 2. Click "New bucket"
-- 3. Name: "document-uploads"
-- 4. Public: false (uncheck)
-- 5. Click Create
-- 6. Then set the policies below via Dashboard or continue with SQL
-- =============================================

-- Create storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('document-uploads', 'document-uploads', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for demo mode (open access)
CREATE POLICY "Allow public upload to document-uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'document-uploads');

CREATE POLICY "Allow public download from document-uploads"
ON storage.objects FOR SELECT
USING (bucket_id = 'document-uploads');

CREATE POLICY "Allow public update to document-uploads"
ON storage.objects FOR UPDATE
USING (bucket_id = 'document-uploads');

CREATE POLICY "Allow public delete from document-uploads"
ON storage.objects FOR DELETE
USING (bucket_id = 'document-uploads');

-- =============================================
-- SECTION 6: SAMPLE DATA (OPTIONAL)
-- =============================================
-- Uncomment the section below if you want to populate
-- the database with sample templates and documents for testing.
-- =============================================

/*
-- Insert sample templates
INSERT INTO templates (name, doc_class, version, status, accuracy)
VALUES
    ('Standard Invoice', 'Invoice', '2.1', 'Active', 98),
    ('Medical Claim Form', 'Claim Form', '1.5', 'Active', 95),
    ('W9 Tax Form', 'Form', '1.0', 'Active', 99),
    ('Purchase Order', 'Purchase Order', '1.2', 'Draft', 92);

-- Get template ID for adding sample fields
DO $$
DECLARE
    invoice_template_id UUID;
BEGIN
    SELECT id INTO invoice_template_id
    FROM templates
    WHERE name = 'Standard Invoice'
    LIMIT 1;

    -- Insert sample fields for Standard Invoice template
    IF invoice_template_id IS NOT NULL THEN
        INSERT INTO template_fields (template_id, field_name, field_type, x, y, width, height, required, display_order)
        VALUES
            (invoice_template_id, 'vendorName', 'text', 50, 80, 200, 40, true, 1),
            (invoice_template_id, 'invoiceNumber', 'text', 50, 130, 150, 40, true, 2),
            (invoice_template_id, 'invoiceDate', 'date', 50, 180, 150, 40, true, 3),
            (invoice_template_id, 'dueDate', 'date', 50, 230, 150, 40, true, 4),
            (invoice_template_id, 'address', 'text', 50, 280, 300, 60, false, 5),
            (invoice_template_id, 'subtotal', 'currency', 250, 400, 120, 40, true, 6),
            (invoice_template_id, 'tax', 'currency', 250, 450, 120, 40, true, 7),
            (invoice_template_id, 'totalAmount', 'currency', 250, 500, 120, 40, true, 8);
    END IF;
END $$;

-- Insert sample documents
INSERT INTO documents (filename, original_filename, doc_type, status, confidence_score, uploaded_at)
VALUES
    ('Invoice_ABC_Corp_2024.pdf', 'Invoice_ABC_Corp_2024.pdf', 'Invoice', 'Approved', 98, NOW() - INTERVAL '2 hours'),
    ('Claim_Form_12345.pdf', 'Claim_Form_12345.pdf', 'Claim Form', 'Action Required', 95, NOW() - INTERVAL '1 hour'),
    ('Invoice_XYZ_Ltd_Nov.pdf', 'Invoice_XYZ_Ltd_Nov.pdf', 'Invoice', 'Processing', 92, NOW() - INTERVAL '30 minutes'),
    ('Receipt_Office_Supplies.pdf', 'Receipt_Office_Supplies.pdf', 'Receipt', 'Exported', 97, NOW() - INTERVAL '5 hours'),
    ('W9_Form_Vendor_ABC.pdf', 'W9_Form_Vendor_ABC.pdf', 'Form', 'Classified', 99, NOW() - INTERVAL '3 hours');
*/

-- =============================================
-- SETUP COMPLETE!
-- =============================================
-- After running this script:
-- 1. Verify tables appear in Supabase Dashboard → Table Editor
-- 2. Verify storage bucket appears in Storage section
-- 3. Test by querying: SELECT * FROM template_summary;
-- 4. You're ready to integrate with your Next.js app!
-- =============================================
