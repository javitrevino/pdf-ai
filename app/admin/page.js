'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rnd } from 'react-rnd';
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  FileText,
  Layers,
  CheckCircle2,
  Clock,
  Square,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getTemplates, getTemplate, saveTemplateWithFields, deleteTemplate } from '@/lib/db';

const fieldTypes = [
  { id: 'text', label: 'Text', color: 'bg-blue-500' },
  { id: 'number', label: 'Number', color: 'bg-green-500' },
  { id: 'date', label: 'Date', color: 'bg-purple-500' },
  { id: 'currency', label: 'Currency', color: 'bg-yellow-500' },
];

export default function AdminTemplateManager() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedFieldType, setSelectedFieldType] = useState('text');
  const [drawnBoxes, setDrawnBoxes] = useState([]);
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  const [editingFieldId, setEditingFieldId] = useState(null);
  const [editingFieldName, setEditingFieldName] = useState('');
  const containerRef = useRef(null);

  // Load templates from database on mount
  useEffect(() => {
    loadTemplates();
  }, []);

  async function loadTemplates() {
    try {
      setLoading(true);
      const data = await getTemplates();
      setTemplates(data);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  }

  const handleCreateTemplate = () => {
    setIsCreating(true);
    setSelectedTemplate({
      id: Date.now(),
      name: 'New Template',
      docClass: 'Invoice',
      version: '1.0',
      status: 'Draft',
      fields: 0,
    });
  };

  const handleEditTemplate = async (templateId) => {
    try {
      // Load template with fields from database
      const { template, fields } = await getTemplate(templateId);

      setSelectedTemplate(template);
      setDrawnBoxes(fields);
      setIsCreating(false);
    } catch (error) {
      console.error('Error loading template:', error);
      toast.error('Failed to load template');
    }
  };

  const handleSaveTemplate = async () => {
    try {
      // Save template with fields to database
      await saveTemplateWithFields(selectedTemplate, drawnBoxes);

      // Check if creating or updating
      const isNew = !selectedTemplate.id || typeof selectedTemplate.id === 'number';

      toast.success(isNew ? 'Template created successfully!' : 'Template updated successfully!');

      // Refresh template list
      await loadTemplates();

      // Close editor
      setIsCreating(false);
      setSelectedTemplate(null);
      setDrawnBoxes([]);
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template');
    }
  };

  const handleDeleteTemplate = async (id) => {
    try {
      await deleteTemplate(id);
      toast.success('Template deleted successfully!');

      // Refresh template list
      await loadTemplates();
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    }
  };

  const handleDrawBox = () => {
    // Create box with pixel-based positioning
    const newBox = {
      id: Date.now(),
      x: 50 + Math.random() * 200,
      y: 80 + Math.random() * 100,
      width: 150,
      height: 40,
      fieldName: `Field_${drawnBoxes.length + 1}`,
      fieldType: selectedFieldType,
      required: true,
      validationPattern: '',
    };
    setDrawnBoxes((prev) => [...prev, newBox]);
    setSelectedFieldId(newBox.id);
    toast.success('Field box created! Click label to rename, drag to position', {
      duration: 4000,
    });
  };

  const handleFieldNameChange = (id, newName) => {
    setDrawnBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, fieldName: newName } : box
      )
    );
  };

  const handleFieldTypeChange = (id, newType) => {
    setDrawnBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, fieldType: newType } : box
      )
    );
  };

  const handleRequiredChange = (id, isRequired) => {
    setDrawnBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, required: isRequired } : box
      )
    );
  };

  const handleValidationPatternChange = (id, pattern) => {
    setDrawnBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, validationPattern: pattern } : box
      )
    );
  };

  const handleDeleteField = (id) => {
    setDrawnBoxes((prev) => prev.filter((box) => box.id !== id));
    if (selectedFieldId === id) {
      setSelectedFieldId(null);
    }
    toast.success('Field deleted');
  };

  const handleSelectField = (id) => {
    setSelectedFieldId(id);
  };

  const handleBoxUpdate = (id, newPosition) => {
    setDrawnBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, ...newPosition } : box
      )
    );
  };

  const handleStartEditingLabel = (id, currentName, e) => {
    e.stopPropagation();
    setEditingFieldId(id);
    setEditingFieldName(currentName);
  };

  const handleFinishEditingLabel = (id) => {
    if (editingFieldName.trim()) {
      handleFieldNameChange(id, editingFieldName.trim());
    }
    setEditingFieldId(null);
    setEditingFieldName('');
  };

  const handleLabelKeyDown = (id, e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleFinishEditingLabel(id);
    } else if (e.key === 'Escape') {
      setEditingFieldId(null);
      setEditingFieldName('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Template Manager
            </h1>
            <p className="text-gray-600 mt-2">
              Configure document extraction templates
            </p>
          </div>
          <motion.button
            onClick={handleCreateTemplate}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transition-all"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Plus className="h-5 w-5" />
            Create New Template
          </motion.button>
        </div>

        {/* Template List */}
        {!isCreating && !selectedTemplate && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                <span className="ml-3 text-gray-600">Loading templates...</span>
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-20">
                <Layers className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600 text-lg">No templates yet</p>
                <p className="text-gray-500 text-sm mt-2">
                  Click &quot;Create New Template&quot; to get started
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <AnimatePresence>
                  {templates.map((template, index) => (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
                  whileHover={{ y: -5 }}
                >
                  <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Layers className="h-6 w-6 text-white" />
                        <div>
                          <h3 className="text-lg font-semibold text-white">
                            {template.name}
                          </h3>
                          <p className="text-indigo-100 text-sm">
                            v{template.version}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          template.status === 'Active'
                            ? 'bg-green-400 text-green-900'
                            : 'bg-yellow-400 text-yellow-900'
                        }`}
                      >
                        {template.status}
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500">Document Class</p>
                        <p className="font-semibold text-gray-900">
                          {template.docClass}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Fields Defined</p>
                        <p className="font-semibold text-gray-900">
                          {template.fields}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Last Modified</p>
                        <p className="font-semibold text-gray-900">
                          {template.lastModified}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Accuracy</p>
                        <p className="font-semibold text-green-600">
                          {template.accuracy}%
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <motion.button
                        onClick={() => handleEditTemplate(template.id)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Edit2 className="h-4 w-4" />
                        Edit
                      </motion.button>
                      <motion.button
                        onClick={() => handleDeleteTemplate(template.id)}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </>
    )}

        {/* Template Builder/Editor */}
        {(isCreating || selectedTemplate) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg shadow-xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">
                {isCreating ? 'Create New Template' : 'Edit Template'}
              </h2>
              <motion.button
                onClick={() => {
                  setIsCreating(false);
                  setSelectedTemplate(null);
                  setDrawnBoxes([]);
                }}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left: Training Canvas */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Document Training Canvas
                  </h3>

                  {/* Field Type Selector */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">Select Field Type:</p>
                    <div className="flex gap-2">
                      {fieldTypes.map((type) => (
                        <motion.button
                          key={type.id}
                          onClick={() => setSelectedFieldType(type.id)}
                          className={`px-4 py-2 rounded-lg text-white text-sm font-medium transition-all ${
                            type.color
                          } ${
                            selectedFieldType === type.id
                              ? 'ring-4 ring-offset-2 ring-indigo-300'
                              : 'opacity-70'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {type.label}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Mock Document Canvas */}
                  <div className="border-2 border-gray-300 rounded-lg p-4 bg-gray-50 min-h-[500px] relative">
                    <div
                      ref={containerRef}
                      className="bg-white shadow-lg rounded p-6 relative min-h-[450px] overflow-hidden"
                    >
                      <h4 className="text-center font-bold text-gray-900 mb-2">
                        SAMPLE INVOICE
                      </h4>
                      <p className="text-center text-xs text-gray-500 mb-4">
                        Drag boxes to position • Resize with corners/edges • Click label to rename
                      </p>

                      {/* Drawn boxes overlay with react-rnd */}
                      {drawnBoxes.map((box) => {
                        const typeColor =
                          fieldTypes.find((t) => t.id === box.fieldType)?.color ||
                          'bg-blue-500';
                        const isSelected = selectedFieldId === box.id;

                        return (
                          <Rnd
                            key={box.id}
                            size={{ width: box.width, height: box.height }}
                            position={{ x: box.x, y: box.y }}
                            onDragStop={(e, d) => {
                              handleBoxUpdate(box.id, { x: d.x, y: d.y });
                            }}
                            onResizeStop={(e, direction, ref, delta, position) => {
                              handleBoxUpdate(box.id, {
                                width: ref.offsetWidth,
                                height: ref.offsetHeight,
                                ...position,
                              });
                            }}
                            bounds="parent"
                            minWidth={80}
                            minHeight={30}
                            className={`${typeColor} border-2 border-current rounded transition-all ${
                              isSelected
                                ? 'opacity-70 ring-4 ring-indigo-400'
                                : 'opacity-50 hover:opacity-65'
                            }`}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: isSelected ? 10 : 1,
                            }}
                            onClick={() => handleSelectField(box.id)}
                            enableResizing={{
                              top: true,
                              right: true,
                              bottom: true,
                              left: true,
                              topRight: true,
                              bottomRight: true,
                              bottomLeft: true,
                              topLeft: true,
                            }}
                            resizeHandleStyles={{
                              top: { cursor: 'ns-resize' },
                              right: { cursor: 'ew-resize' },
                              bottom: { cursor: 'ns-resize' },
                              left: { cursor: 'ew-resize' },
                              topRight: { cursor: 'nesw-resize' },
                              bottomRight: { cursor: 'nwse-resize' },
                              bottomLeft: { cursor: 'nesw-resize' },
                              topLeft: { cursor: 'nwse-resize' },
                            }}
                          >
                            <div
                              className={`absolute -top-7 left-0 text-xs font-medium rounded shadow whitespace-nowrap ${
                                isSelected ? 'bg-indigo-600 text-white' : 'bg-white text-gray-900'
                              }`}
                            >
                              {editingFieldId === box.id ? (
                                <input
                                  type="text"
                                  value={editingFieldName}
                                  onChange={(e) => setEditingFieldName(e.target.value)}
                                  onBlur={() => handleFinishEditingLabel(box.id)}
                                  onKeyDown={(e) => handleLabelKeyDown(box.id, e)}
                                  onClick={(e) => e.stopPropagation()}
                                  onMouseDown={(e) => e.stopPropagation()}
                                  className="px-2 py-1 bg-white text-gray-900 border-2 border-indigo-500 rounded outline-none w-32"
                                  autoFocus
                                />
                              ) : (
                                <div
                                  onClick={(e) => handleStartEditingLabel(box.id, box.fieldName, e)}
                                  onMouseDown={(e) => e.stopPropagation()}
                                  className="px-2 py-1 cursor-text hover:bg-opacity-80"
                                  title="Click to edit field name"
                                >
                                  {box.fieldName}
                                </div>
                              )}
                            </div>
                          </Rnd>
                        );
                      })}

                      <div className="space-y-3 text-sm text-gray-600">
                        <p>Invoice #: INV-2024-001</p>
                        <p>Date: 2024-12-08</p>
                        <p>Vendor: Sample Corp</p>
                        <p className="mt-4">Item: Professional Services</p>
                        <p>Amount: $5,000.00</p>
                        <p className="font-bold mt-4">Total: $5,000.00</p>
                      </div>
                    </div>

                    <motion.button
                      onClick={handleDrawBox}
                      className="absolute bottom-6 right-6 flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg shadow-lg font-medium"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Square className="h-5 w-5" />
                      Draw Field Box
                    </motion.button>
                  </div>
                </div>

                {/* Right: Field Configuration */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Template Configuration
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Template Name
                      </label>
                      <input
                        type="text"
                        value={selectedTemplate?.name || ''}
                        onChange={(e) =>
                          setSelectedTemplate({
                            ...selectedTemplate,
                            name: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Document Class
                      </label>
                      <select
                        value={selectedTemplate?.docClass || 'Invoice'}
                        onChange={(e) =>
                          setSelectedTemplate({
                            ...selectedTemplate,
                            docClass: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option>Invoice</option>
                        <option>Claim Form</option>
                        <option>Form</option>
                        <option>Purchase Order</option>
                        <option>Receipt</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Version
                      </label>
                      <input
                        type="text"
                        value={selectedTemplate?.version || '1.0'}
                        onChange={(e) =>
                          setSelectedTemplate({
                            ...selectedTemplate,
                            version: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>

                    {/* Field Configuration List - Inline Editing */}
                    <div className="mt-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        Field Configuration ({drawnBoxes.length})
                      </h4>

                      {drawnBoxes.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                          <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                          <p className="text-sm">No fields defined yet</p>
                          <p className="text-xs mt-1">
                            Click &quot;Draw Field Box&quot; on the left to start
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                          {drawnBoxes.map((box, index) => {
                            const typeColor =
                              fieldTypes.find((t) => t.id === box.fieldType)?.color ||
                              'bg-blue-500';
                            const isSelected = selectedFieldId === box.id;

                            return (
                              <motion.div
                                key={box.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => handleSelectField(box.id)}
                                className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                  isSelected
                                    ? 'border-indigo-500 bg-indigo-50 shadow-lg'
                                    : 'border-gray-200 bg-white hover:border-gray-300'
                                }`}
                              >
                                {/* Field Header */}
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-2">
                                    <div
                                      className={`w-3 h-3 rounded-full ${typeColor}`}
                                    ></div>
                                    <span className="text-xs font-medium text-gray-500">
                                      Field {index + 1}
                                    </span>
                                  </div>
                                  <motion.button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteField(box.id);
                                    }}
                                    className="text-red-600 hover:text-red-800 transition-colors"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Delete field"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </motion.button>
                                </div>

                                {/* Inline Field Name Editor */}
                                <div className="mb-3">
                                  <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Field Name
                                  </label>
                                  <input
                                    type="text"
                                    value={box.fieldName}
                                    onChange={(e) =>
                                      handleFieldNameChange(box.id, e.target.value)
                                    }
                                    onClick={(e) => e.stopPropagation()}
                                    placeholder="e.g., Invoice_Number"
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                  />
                                </div>

                                {/* Inline Field Type Selector */}
                                <div className="mb-3">
                                  <label className="block text-xs font-medium text-gray-700 mb-2">
                                    Field Type
                                  </label>
                                  <div className="grid grid-cols-2 gap-2">
                                    {fieldTypes.map((type) => (
                                      <motion.button
                                        key={type.id}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleFieldTypeChange(box.id, type.id);
                                        }}
                                        className={`px-3 py-2 rounded-lg text-white text-xs font-medium transition-all ${
                                          type.color
                                        } ${
                                          box.fieldType === type.id
                                            ? 'ring-2 ring-offset-2 ring-indigo-400 opacity-100'
                                            : 'opacity-50 hover:opacity-75'
                                        }`}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                      >
                                        {type.label}
                                      </motion.button>
                                    ))}
                                  </div>
                                </div>

                                {/* Required Toggle */}
                                <div className="mb-3">
                                  <label className="flex items-center justify-between text-xs font-medium text-gray-700 mb-2">
                                    <span>Required Field</span>
                                    <motion.button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleRequiredChange(box.id, !box.required);
                                      }}
                                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                        box.required ? 'bg-indigo-600' : 'bg-gray-300'
                                      }`}
                                      whileTap={{ scale: 0.95 }}
                                    >
                                      <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                          box.required ? 'translate-x-6' : 'translate-x-1'
                                        }`}
                                      />
                                    </motion.button>
                                  </label>
                                  <p className="text-xs text-gray-500">
                                    {box.required
                                      ? 'This field must have a value'
                                      : 'This field is optional'}
                                  </p>
                                </div>

                                {/* Validation Pattern */}
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Validation Pattern
                                    <span className="text-gray-400 font-normal ml-1">(optional)</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={box.validationPattern || ''}
                                    onChange={(e) =>
                                      handleValidationPatternChange(box.id, e.target.value)
                                    }
                                    onClick={(e) => e.stopPropagation()}
                                    placeholder="e.g., INV-YYYY-NNN or ^[A-Z]{3}-\d{4}$"
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                  />
                                  <p className="text-xs text-gray-500 mt-1">
                                    Pattern or format expected for this field
                                  </p>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Save Button */}
                    <motion.button
                      onClick={handleSaveTemplate}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-medium shadow-lg mt-6"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Save className="h-5 w-5" />
                      Save Template
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
