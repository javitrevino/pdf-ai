import { NextResponse } from 'next/server';
import { downloadDocument } from '@/lib/db/storage';

/**
 * OCR API Route using OpenRouter
 * Extracts text from uploaded documents (images and PDFs)
 */
export async function POST(request) {
  try {
    const { filePath, mimeType } = await request.json();

    if (!filePath) {
      return NextResponse.json(
        { error: 'filePath is required' },
        { status: 400 }
      );
    }

    // Download file from Supabase Storage
    const fileBlob = await downloadDocument(filePath);
    const arrayBuffer = await fileBlob.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    // Prepare content based on file type
    const content = [
      {
        type: 'text',
        text: 'Extract all text from this document. Return the raw text content only, preserving the structure and layout as much as possible. Do not add any explanations or commentary.',
      },
      {
        type: 'image_url',
        image_url: {
          url: `data:${mimeType};base64,${base64}`,
        },
      },
    ];

    // Call OpenRouter API
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': 'IDP Demo App',
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini', // Cheap and effective for OCR
        messages: [
          {
            role: 'user',
            content: content,
          },
        ],
        max_tokens: 4000, // Adjust based on expected document length
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenRouter API error:', errorData);
      return NextResponse.json(
        { error: 'OCR processing failed', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    const extractedText = data.choices[0]?.message?.content || '';

    return NextResponse.json({
      success: true,
      text: extractedText,
      model: data.model,
      usage: data.usage, // Token usage for cost tracking
    });
  } catch (error) {
    console.error('OCR route error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
