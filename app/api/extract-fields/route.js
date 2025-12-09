import { NextResponse } from 'next/server';

/**
 * Structured Field Extraction API
 * Takes raw OCR text and extracts structured fields using OpenRouter LLM
 */
export async function POST(request) {
  try {
    const { extractedText, docType } = await request.json();

    if (!extractedText) {
      return NextResponse.json(
        { error: 'extractedText is required' },
        { status: 400 }
      );
    }

    // Build a prompt based on document type
    const prompt = buildExtractionPrompt(extractedText, docType);

    // Call OpenRouter API for structured extraction
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': 'IDP Demo App',
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini', // Cheap and effective
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' }, // Get JSON response
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenRouter API error:', errorData);
      return NextResponse.json(
        { error: 'Field extraction failed', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    const extractedFields = JSON.parse(data.choices[0]?.message?.content || '{}');

    return NextResponse.json({
      success: true,
      fields: extractedFields.fields || {},
      lineItems: extractedFields.lineItems || [],
      totals: extractedFields.totals || {},
      usage: data.usage, // Token usage for cost tracking
    });
  } catch (error) {
    console.error('Field extraction error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * Build extraction prompt based on document type
 */
function buildExtractionPrompt(text, docType) {
  const basePrompt = `You are a document data extraction expert. Extract structured data from the following OCR text.

OCR Text:
${text}

`;

  if (docType === 'Invoice') {
    return basePrompt + `Extract the following fields from this invoice. Return a valid JSON object with this exact structure:

{
  "fields": {
    "vendorName": "company or vendor name",
    "invoiceNumber": "invoice number",
    "invoiceDate": "invoice date in YYYY-MM-DD format",
    "dueDate": "due date in YYYY-MM-DD format",
    "address": "vendor or billing address"
  },
  "lineItems": [
    {
      "description": "item description",
      "quantity": "quantity as string",
      "unitPrice": "unit price as string (numbers only, no $ symbol)",
      "amount": "line total as string (numbers only, no $ symbol)"
    }
  ],
  "totals": {
    "subtotal": "subtotal amount (numbers only, no $ symbol)",
    "tax": "tax amount (numbers only, no $ symbol)",
    "totalAmount": "total amount (numbers only, no $ symbol)"
  }
}

Important:
- Extract ALL line items found in the invoice
- Use empty string "" for any field you cannot find
- Do not include currency symbols in amounts
- Return ONLY valid JSON, no other text`;
  }

  if (docType === 'Claim Form') {
    return basePrompt + `Extract the following fields from this claim form. Return a valid JSON object with this exact structure:

{
  "fields": {
    "claimNumber": "claim number",
    "claimantName": "claimant full name",
    "claimDate": "claim date in YYYY-MM-DD format",
    "incidentDate": "incident date in YYYY-MM-DD format",
    "claimAmount": "claim amount (numbers only, no $ symbol)"
  },
  "lineItems": [],
  "totals": {}
}

Important:
- Use empty string "" for any field you cannot find
- Do not include currency symbols in amounts
- Return ONLY valid JSON, no other text`;
  }

  if (docType === 'Form') {
    return basePrompt + `Extract the following fields from this form. Return a valid JSON object with this exact structure:

{
  "fields": {
    "businessName": "business name",
    "taxId": "tax ID or EIN",
    "address": "business address"
  },
  "lineItems": [],
  "totals": {}
}

Important:
- Use empty string "" for any field you cannot find
- Return ONLY valid JSON, no other text`;
  }

  // Generic extraction for unknown document types
  return basePrompt + `Extract key information from this document. Identify common fields like names, dates, amounts, addresses, and reference numbers. Return a valid JSON object with this structure:

{
  "fields": {
    "field1": "value1",
    "field2": "value2"
  },
  "lineItems": [],
  "totals": {}
}

Important:
- Use descriptive field names in camelCase
- Use empty string "" for any field you cannot find
- Return ONLY valid JSON, no other text`;
}
