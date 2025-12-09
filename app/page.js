'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import {
  Upload,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Send,
  Eye,
  Loader2,
} from 'lucide-react';
import { getDocuments, uploadDocument, createDocument, updateDocumentStatus, saveDocumentExtraction } from '@/lib/db';

const statusConfig = {
  Ingested: { color: 'bg-blue-100 text-blue-800', icon: FileText },
  Processing: { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  Classified: { color: 'bg-purple-100 text-purple-800', icon: Eye },
  'Action Required': { color: 'bg-orange-100 text-orange-800', icon: AlertCircle },
  Approved: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
  Exported: { color: 'bg-gray-100 text-gray-800', icon: Send },
};

export default function DocumentQueue() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Load documents from database on mount
  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    try {
      setLoading(true);
      const data = await getDocuments();
      setDocuments(data);
    } catch (error) {
      console.error('Error loading documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }

  const onDrop = async (acceptedFiles) => {
    try {
      // Upload each file and create database record
      for (const file of acceptedFiles) {
        // Upload to Supabase Storage
        const uploadResult = await uploadDocument(file);

        // Create database record
        const document = await createDocument({
          filename: uploadResult.filename,
          originalFilename: uploadResult.originalFilename,
          filePath: uploadResult.filePath,
          fileSize: uploadResult.fileSize,
          mimeType: uploadResult.mimeType,
          docType: 'Processing...',
        });

        // Process document with OCR in the background
        processDocumentOCR(document.id, uploadResult.filePath, uploadResult.mimeType);
      }

      toast.success(`${acceptedFiles.length} document(s) uploaded successfully!`);
      await loadDocuments(); // Refresh list immediately
    } catch (error) {
      console.error('Error uploading documents:', error);
      toast.error('Failed to upload documents');
    }
  };

  async function processDocumentOCR(documentId, filePath, mimeType) {
    try {
      // Update status to Processing
      await updateDocumentStatus(documentId, 'Processing');
      await loadDocuments();

      // Step 1: Call OCR API to extract raw text
      const ocrResponse = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath, mimeType }),
      });

      const ocrResult = await ocrResponse.json();

      if (!ocrResult.success) {
        // OCR failed
        console.error('OCR failed:', ocrResult.error);
        await updateDocumentStatus(documentId, 'Action Required', {
          doc_type: 'Unknown',
        });
        await loadDocuments();
        toast.error('OCR processing failed for a document');
        return;
      }

      // Step 2: Extract structured fields from OCR text
      const extractionResponse = await fetch('/api/extract-fields', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extractedText: ocrResult.text,
          docType: 'Invoice', // You can add classification logic later
        }),
      });

      const extractionResult = await extractionResponse.json();

      if (extractionResult.success) {
        // Save extracted fields, line items, and totals to database
        await saveDocumentExtraction(documentId, {
          fields: extractionResult.fields,
          lineItems: extractionResult.lineItems,
          totals: extractionResult.totals,
        });

        // Update document status with extracted text
        await updateDocumentStatus(documentId, 'Classified', {
          doc_type: 'Invoice',
          confidence_score: 95,
          extracted_text: ocrResult.text,
        });

        await loadDocuments();
      } else {
        // Field extraction failed, but we still have OCR text
        console.error('Field extraction failed:', extractionResult.error);
        await updateDocumentStatus(documentId, 'Action Required', {
          doc_type: 'Invoice',
          extracted_text: ocrResult.text,
        });
        await loadDocuments();
        toast.error('Field extraction failed - manual review needed');
      }
    } catch (error) {
      console.error('Error processing document:', error);
      await updateDocumentStatus(documentId, 'Action Required', {
        doc_type: 'Error',
      });
      await loadDocuments();
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
  });

  const handleRowClick = (doc) => {
    if (doc.status === 'Action Required' || doc.status === 'Classified') {
      router.push(`/review/${doc.id}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Document Queue</h1>

        {/* Upload Zone */}
        <motion.div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-12 mb-8 text-center cursor-pointer transition-all ${
            isDragActive
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-gray-300 bg-white hover:border-indigo-400 hover:bg-gray-50'
          }`}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <input {...getInputProps()} />
          <motion.div
            animate={{
              y: isDragActive ? -10 : 0,
            }}
            transition={{ duration: 0.2 }}
          >
            <Upload
              className={`mx-auto h-12 w-12 mb-4 ${
                isDragActive ? 'text-indigo-500' : 'text-gray-400'
              }`}
            />
            <p className="text-lg font-medium text-gray-700">
              {isDragActive
                ? 'Drop the files here...'
                : 'Drag & drop files here, or click to select'}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Supports PDF, PNG, JPG files
            </p>
          </motion.div>
        </motion.div>

        {/* Document List */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Recent Documents ({documents.length})
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              <span className="ml-3 text-gray-600">Loading documents...</span>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-20">
              <FileText className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-600 text-lg">No documents yet</p>
              <p className="text-gray-500 text-sm mt-2">
                Upload your first document to get started
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Filename
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <AnimatePresence>
                  {documents.map((doc, index) => {
                    const StatusIcon = statusConfig[doc.status]?.icon || FileText;
                    const isClickable =
                      doc.status === 'Action Required' || doc.status === 'Classified';

                    return (
                      <motion.tr
                        key={doc.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className={`${
                          isClickable
                            ? 'cursor-pointer hover:bg-indigo-50 transition-colors'
                            : ''
                        }`}
                        onClick={() => handleRowClick(doc)}
                        whileHover={isClickable ? { scale: 1.01 } : {}}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <FileText className="h-5 w-5 text-gray-400 mr-3" />
                            <div className="text-sm font-medium text-gray-900">
                              {doc.filename}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">{doc.type}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {doc.date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {doc.uploadedAt}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <motion.span
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className={`px-3 py-1 inline-flex items-center gap-2 text-xs leading-5 font-semibold rounded-full ${
                              statusConfig[doc.status]?.color
                            }`}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {doc.status}
                          </motion.span>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
        </div>

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4"
        >
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
            <div className="text-sm text-blue-800">
              <p className="font-medium">Tip:</p>
              <p className="mt-1">
                Click on documents with &quot;Action Required&quot; or &quot;Classified&quot; status to
                review and approve extracted data.
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
