'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter, useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CheckCircle,
  FileText,
  Building2,
  Calendar,
  DollarSign,
  Hash,
  MapPin,
  Sparkles,
  ShoppingCart,
  Trash2,
  Plus,
  Loader2,
} from 'lucide-react';
import { getDocumentById, saveDocumentExtraction, updateDocumentStatus } from '@/lib/db';

export default function ReviewDocument() {
  const params = useParams();
  const router = useRouter();
  const documentId = params.id; // This is now a UUID

  const [loading, setLoading] = useState(true);
  const [document, setDocument] = useState(null);
  const [formData, setFormData] = useState({});
  const [lineItems, setLineItems] = useState([]);
  const [totals, setTotals] = useState({});
  const [highlightedField, setHighlightedField] = useState(null);
  const [highlightedLineItem, setHighlightedLineItem] = useState(null);

  // Load document from database
  useEffect(() => {
    loadDocument();
  }, [documentId]);

  async function loadDocument() {
    try {
      setLoading(true);
      const data = await getDocumentById(documentId);
      setDocument(data);
      setFormData(data.fields || {});
      setLineItems(data.lineItems || []);
      setTotals(data.totals || {});
    } catch (error) {
      console.error('Error loading document:', error);
      toast.error('Failed to load document');
      // Optionally redirect back to queue
      setTimeout(() => router.push('/'), 3000);
    } finally {
      setLoading(false);
    }
  }

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleTotalChange = (field, value) => {
    setTotals((prev) => ({ ...prev, [field]: value }));
  };

  const handleLineItemChange = (itemId, field, value) => {
    setLineItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
    );
  };

  const handleAddLineItem = () => {
    const newItem = {
      id: Date.now(),
      description: '',
      quantity: '',
      unitPrice: '',
      amount: '',
    };
    setLineItems((prev) => [...prev, newItem]);
    toast.success('Line item added');
  };

  const handleDeleteLineItem = (itemId) => {
    setLineItems((prev) => prev.filter((item) => item.id !== itemId));
    toast.success('Line item removed');
  };

  const handleApprove = async () => {
    try {
      // Save all extraction data to database
      await saveDocumentExtraction(documentId, {
        fields: formData,
        lineItems,
        totals,
      });

      // Update document status to Approved
      await updateDocumentStatus(documentId, 'Approved');

      toast.success('Document approved and queued for export!', {
        icon: '✅',
        duration: 3000,
      });

      setTimeout(() => {
        router.push('/');
      }, 1000);
    } catch (error) {
      console.error('Error approving document:', error);
      toast.error('Failed to approve document');
    }
  };

  const renderField = (label, field, icon, placeholder = '', isTotal = false) => {
    const Icon = icon;
    const isHighlighted = highlightedField === field;
    const value = isTotal ? (totals[field] || '') : (formData[field] || '');
    const onChange = isTotal ? handleTotalChange : handleFieldChange;

    return (
      <motion.div
        className="mb-4"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
          <Icon className="h-4 w-4 text-indigo-600" />
          {label}
        </label>
        <motion.input
          type="text"
          value={value}
          onChange={(e) => onChange(field, e.target.value)}
          onFocus={() => setHighlightedField(field)}
          onBlur={() => setHighlightedField(null)}
          placeholder={placeholder}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
            isHighlighted
              ? 'border-indigo-500 bg-indigo-50 shadow-md'
              : 'border-gray-300 bg-white'
          } ${field === 'totalAmount' ? 'font-bold text-lg' : ''}`}
          whileFocus={{ scale: 1.02 }}
        />
      </motion.div>
    );
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading document...</p>
        </div>
      </div>
    );
  }

  // Show error state if no document
  if (!document) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Document not found</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 text-indigo-600 hover:text-indigo-700"
          >
            Return to Queue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <motion.button
                onClick={() => router.push('/')}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
                whileHover={{ x: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <ArrowLeft className="h-5 w-5" />
                Back to Queue
              </motion.button>
              <div className="h-6 w-px bg-gray-300"></div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  {document.filename}
                </h1>
                <p className="text-sm text-gray-500">Document Type: {document.type}</p>
              </div>
            </div>
            <motion.button
              onClick={handleApprove}
              className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <CheckCircle className="h-5 w-5" />
              Approve & Export
            </motion.button>
          </div>
        </div>
      </div>

      {/* Split Screen Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Panel - Document Viewer */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-lg shadow-lg overflow-hidden"
          >
            <div className="bg-gradient-to-r from-gray-700 to-gray-800 px-6 py-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-white" />
              <h2 className="text-lg font-semibold text-white">
                Original Document
              </h2>
            </div>

            {/* Mock PDF Viewer */}
            <div className="p-8 bg-gray-100 min-h-[600px] relative overflow-y-auto">
              <div className="bg-white shadow-xl rounded-lg p-8 max-w-md mx-auto">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {document.type.toUpperCase()}
                  </h3>
                  <div className="h-1 w-20 bg-indigo-600 mx-auto mt-2"></div>
                </div>

                {/* Header Fields */}
                <div className="space-y-3 text-sm mb-6">
                  {Object.entries(formData).map(([key, value], index) => (
                    <motion.div
                      key={key}
                      className={`p-3 rounded transition-all ${
                        highlightedField === key
                          ? 'bg-yellow-100 border-2 border-yellow-400 shadow-lg'
                          : 'bg-gray-50'
                      }`}
                      animate={{
                        scale: highlightedField === key ? 1.05 : 1,
                      }}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 font-medium capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}:
                        </span>
                        <span className="font-semibold text-gray-900">{value}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Line Items Table (for invoices) */}
                {document.type === 'Invoice' && lineItems && lineItems.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-xs font-semibold text-gray-700 mb-2 uppercase">
                      Line Items
                    </h4>
                    <div className="border border-gray-300 rounded overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-2 py-2 text-left font-semibold">Description</th>
                            <th className="px-2 py-2 text-right font-semibold">Qty</th>
                            <th className="px-2 py-2 text-right font-semibold">Price</th>
                            <th className="px-2 py-2 text-right font-semibold">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lineItems.map((item) => (
                            <motion.tr
                              key={item.id}
                              className={`border-t transition-all ${
                                highlightedLineItem === item.id
                                  ? 'bg-yellow-100 border-2 border-yellow-400'
                                  : 'bg-white'
                              }`}
                              animate={{
                                scale: highlightedLineItem === item.id ? 1.02 : 1,
                              }}
                            >
                              <td className="px-2 py-2">{item.description}</td>
                              <td className="px-2 py-2 text-right">{item.quantity}</td>
                              <td className="px-2 py-2 text-right">${item.unitPrice}</td>
                              <td className="px-2 py-2 text-right font-semibold">
                                ${item.amount}
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Totals */}
                {document.type === 'Invoice' && totals && (
                  <div className="space-y-2 text-sm border-t-2 border-gray-300 pt-4">
                    {Object.entries(totals).map(([key, value]) => (
                      <motion.div
                        key={key}
                        className={`p-3 rounded transition-all ${
                          highlightedField === key
                            ? 'bg-yellow-100 border-2 border-yellow-400 shadow-lg'
                            : 'bg-gray-50'
                        }`}
                        animate={{
                          scale: highlightedField === key ? 1.05 : 1,
                        }}
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium capitalize">
                            {key.replace(/([A-Z])/g, ' $1').trim()}:
                          </span>
                          <span className={`font-semibold ${
                            key === 'totalAmount' ? 'text-lg text-gray-900' : 'text-gray-900'
                          }`}>
                            ${value}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* AI Badge */}
                <motion.div
                  className="mt-6 flex items-center justify-center gap-2 text-indigo-600"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-medium">
                    Data extracted by AI
                  </span>
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Right Panel - Extraction Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-lg shadow-lg overflow-hidden"
          >
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-white" />
              <h2 className="text-lg font-semibold text-white">
                Extracted Data
              </h2>
            </div>

            <div className="p-6">
              <div className="mb-6 bg-purple-50 border border-purple-200 rounded-lg p-4">
                <p className="text-sm text-purple-800">
                  Review the extracted fields below. Click on any field to see its
                  location highlighted in the document.
                </p>
              </div>

              <form className="space-y-4">
                {document.type === 'Invoice' && (
                  <>
                    {/* Header Fields */}
                    {renderField('Vendor Name', 'vendorName', Building2, 'Company name')}
                    {renderField('Invoice Number', 'invoiceNumber', Hash, 'INV-XXXX')}
                    {renderField('Invoice Date', 'invoiceDate', Calendar, 'YYYY-MM-DD')}
                    {renderField('Due Date', 'dueDate', Calendar, 'YYYY-MM-DD')}
                    {renderField('Address', 'address', MapPin, 'Full address')}

                    {/* Line Items Table */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="mt-6 mb-6"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
                          <ShoppingCart className="h-4 w-4 text-indigo-600" />
                          Line Items
                        </label>
                        <motion.button
                          type="button"
                          onClick={handleAddLineItem}
                          className="flex items-center gap-1 px-3 py-1 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <Plus className="h-3 w-3" />
                          Add Item
                        </motion.button>
                      </div>

                      <div className="border border-gray-300 rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                  Description
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase w-20">
                                  Qty
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase w-24">
                                  Unit Price
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase w-28">
                                  Amount
                                </th>
                                <th className="px-3 py-2 w-12"></th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {lineItems.map((item, index) => (
                                <motion.tr
                                  key={item.id}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: index * 0.05 }}
                                  className={`${
                                    highlightedLineItem === item.id
                                      ? 'bg-indigo-50 ring-2 ring-indigo-500'
                                      : 'hover:bg-gray-50'
                                  }`}
                                  onFocus={() => setHighlightedLineItem(item.id)}
                                  onBlur={() => setHighlightedLineItem(null)}
                                >
                                  <td className="px-3 py-2">
                                    <input
                                      type="text"
                                      value={item.description}
                                      onChange={(e) =>
                                        handleLineItemChange(
                                          item.id,
                                          'description',
                                          e.target.value
                                        )
                                      }
                                      onFocus={() => setHighlightedLineItem(item.id)}
                                      onBlur={() => setHighlightedLineItem(null)}
                                      className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                                      placeholder="Item description"
                                    />
                                  </td>
                                  <td className="px-3 py-2">
                                    <input
                                      type="text"
                                      value={item.quantity}
                                      onChange={(e) =>
                                        handleLineItemChange(
                                          item.id,
                                          'quantity',
                                          e.target.value
                                        )
                                      }
                                      onFocus={() => setHighlightedLineItem(item.id)}
                                      onBlur={() => setHighlightedLineItem(null)}
                                      className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm text-right"
                                      placeholder="0"
                                    />
                                  </td>
                                  <td className="px-3 py-2">
                                    <input
                                      type="text"
                                      value={item.unitPrice}
                                      onChange={(e) =>
                                        handleLineItemChange(
                                          item.id,
                                          'unitPrice',
                                          e.target.value
                                        )
                                      }
                                      onFocus={() => setHighlightedLineItem(item.id)}
                                      onBlur={() => setHighlightedLineItem(null)}
                                      className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm text-right"
                                      placeholder="0.00"
                                    />
                                  </td>
                                  <td className="px-3 py-2">
                                    <input
                                      type="text"
                                      value={item.amount}
                                      onChange={(e) =>
                                        handleLineItemChange(
                                          item.id,
                                          'amount',
                                          e.target.value
                                        )
                                      }
                                      onFocus={() => setHighlightedLineItem(item.id)}
                                      onBlur={() => setHighlightedLineItem(null)}
                                      className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm text-right font-semibold"
                                      placeholder="0.00"
                                    />
                                  </td>
                                  <td className="px-3 py-2 text-center">
                                    <motion.button
                                      type="button"
                                      onClick={() => handleDeleteLineItem(item.id)}
                                      className="text-red-600 hover:text-red-800"
                                      whileHover={{ scale: 1.1 }}
                                      whileTap={{ scale: 0.9 }}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </motion.button>
                                  </td>
                                </motion.tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        Click on any row to highlight it in the document
                      </div>
                    </motion.div>

                    {/* Totals Section */}
                    <div className="border-t-2 border-gray-200 pt-4 mt-6">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3">Totals</h3>
                      {renderField('Subtotal', 'subtotal', DollarSign, '0.00', true)}
                      {renderField('Tax', 'tax', DollarSign, '0.00', true)}
                      {renderField('Total Amount', 'totalAmount', DollarSign, '0.00', true)}
                    </div>
                  </>
                )}

                {document.type === 'Claim Form' && (
                  <>
                    {renderField('Claim Number', 'claimNumber', Hash, 'CLM-XXXX')}
                    {renderField('Claimant Name', 'claimantName', Building2, 'Full name')}
                    {renderField('Claim Date', 'claimDate', Calendar, 'YYYY-MM-DD')}
                    {renderField('Incident Date', 'incidentDate', Calendar, 'YYYY-MM-DD')}
                    {renderField('Claim Amount', 'claimAmount', DollarSign, '0.00')}
                  </>
                )}

                {document.type === 'Form' && (
                  <>
                    {renderField('Business Name', 'businessName', Building2, 'Company name')}
                    {renderField('Tax ID', 'taxId', Hash, 'XX-XXXXXXX')}
                    {renderField('Address', 'address', MapPin, 'Full address')}
                  </>
                )}
              </form>

              {/* Confidence Indicators */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="mt-8 p-4 bg-green-50 border border-green-200 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-green-900">
                    Extraction Confidence
                  </span>
                  <span className="text-sm font-bold text-green-700">98%</span>
                </div>
                <div className="w-full bg-green-200 rounded-full h-2">
                  <motion.div
                    className="bg-green-600 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: '98%' }}
                    transition={{ duration: 1, delay: 0.7 }}
                  ></motion.div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
