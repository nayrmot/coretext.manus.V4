import fs from 'fs/promises';
import path from 'path';
import { createWorker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { invokeLLM } from './_core/llm';
import { getDb } from './db';
import { processingQueue, documents, documentCategories, suggestedProviders } from '../drizzle/schema';
import { eq } from 'drizzle-orm';
import { getFileOrganizationService } from './fileOrganizationService';
import { extractProvidersFromText, deduplicateProviders } from './providerExtractionService';

interface ProcessingResult {
  success: boolean;
  documentId?: number;
  error?: string;
  extractedText?: string;
  suggestedCategory?: string;
  batesNumber?: string;
}

/**
 * Extract text from PDF files using pdf.js
 * Returns both text content and page count
 */
async function extractTextFromPDF(filePath: string): Promise<{ text: string; pageCount: number }> {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const uint8Array = new Uint8Array(dataBuffer);
    
    // Load PDF document
    const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
    const pdfDocument = await loadingTask.promise;
    
    let fullText = '';
    const pageCount = pdfDocument.numPages;
    
    // Extract text from each page
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }
    
    return { text: fullText.trim(), pageCount };
  } catch (error) {
    console.error('PDF text extraction error:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

/**
 * Extract text from images using Tesseract OCR
 */
async function extractTextFromImage(filePath: string): Promise<string> {
  const worker = await createWorker('eng');
  
  try {
    const { data: { text } } = await worker.recognize(filePath);
    await worker.terminate();
    return text;
  } catch (error) {
    await worker.terminate();
    console.error('OCR error:', error);
    throw new Error('Failed to extract text from image');
  }
}

/**
 * Extract text from document based on file type
 * Returns text content and metadata (page count)
 */
export async function extractText(filePath: string, mimeType: string): Promise<{ text: string; pageCount: number }> {
  if (mimeType === 'application/pdf') {
    return await extractTextFromPDF(filePath);
  } else if (mimeType.startsWith('image/')) {
    const text = await extractTextFromImage(filePath);
    return { text, pageCount: 1 }; // Images are always 1 page
  } else {
    throw new Error(`Unsupported file type: ${mimeType}`);
  }
}

/**
 * Classify document using AI based on extracted text
 */
export async function classifyDocument(
  extractedText: string,
  availableCategories: Array<{ categoryNumber: string; categoryName: string }>
): Promise<{ categoryNumber: string; categoryName: string; confidence: number }> {
  const categoriesList = availableCategories
    .map(cat => `${cat.categoryNumber}: ${cat.categoryName}`)
    .join('\n');

  const prompt = `You are a legal document classifier for a personal injury law firm. Based on the document text below, classify it into one of these categories:

${categoriesList}

Document text (first 2000 characters):
${extractedText.substring(0, 2000)}

Respond with ONLY a JSON object in this exact format:
{
  "categoryNumber": "XX",
  "categoryName": "Category Name",
  "confidence": 0.95
}

Choose the most appropriate category. If none fit well, suggest "00: Other Documents" with lower confidence.`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are a legal document classification assistant. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'document_classification',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              categoryNumber: { type: 'string', description: 'The category number (e.g., "01", "02")' },
              categoryName: { type: 'string', description: 'The category name' },
              confidence: { type: 'number', description: 'Confidence score between 0 and 1' }
            },
            required: ['categoryNumber', 'categoryName', 'confidence'],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('No response from AI');
    }

    const classification = JSON.parse(content);
    return classification;
  } catch (error) {
    console.error('AI classification error:', error);
    // Default to "Other Documents" if classification fails
    return {
      categoryNumber: '00',
      categoryName: 'Other Documents',
      confidence: 0.5
    };
  }
}

/**
 * Generate next Bates number for a case
 */
export async function getNextBatesNumber(caseId: number): Promise<{ batesNumber: string; nextNumber: number }> {
  const db = await getDb();
  if (!db) {
    throw new Error('Database not available');
  }

  const { cases } = await import('../drizzle/schema');
  const caseData = await db.select().from(cases).where(eq(cases.id, caseId)).limit(1);
  
  if (caseData.length === 0) {
    throw new Error('Case not found');
  }

  const caseInfo = caseData[0];
  const currentNumber = caseInfo.currentBatesNumber;
  const batesPrefix = caseInfo.batesPrefix;
  
  // Format: PREFIX-00001
  const batesNumber = `${batesPrefix}${String(currentNumber).padStart(5, '0')}`;
  
  // Update the case's current Bates number
  await db.update(cases).set({ currentBatesNumber: currentNumber + 1 }).where(eq(cases.id, caseId));
  
  return {
    batesNumber,
    nextNumber: currentNumber + 1
  };
}

/**
 * Apply Bates label to PDF
 */
export async function applyBatesLabel(
  inputPath: string,
  outputPath: string,
  batesNumber: string
): Promise<void> {
  try {
    const existingPdfBytes = await fs.readFile(inputPath);
    const pdfDoc = await PDFDocument.load(existingPdfBytes);
    const pages = pdfDoc.getPages();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Apply Bates number to each page
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const { width, height } = page.getSize();
      
      // Calculate page-specific Bates number
      const pageBatesNumber = batesNumber.replace(/(\d+)$/, (match) => {
        const num = parseInt(match) + i;
        return String(num).padStart(match.length, '0');
      });
      
      // Add Bates label to bottom right corner
      page.drawText(pageBatesNumber, {
        x: width - 150,
        y: 20,
        size: 10,
        font,
        color: rgb(0, 0, 0),
      });
    }

    const pdfBytes = await pdfDoc.save();
    await fs.writeFile(outputPath, pdfBytes);
  } catch (error) {
    console.error('Bates labeling error:', error);
    throw new Error('Failed to apply Bates label');
  }
}

/**
 * Process a single document from the queue
 */
export async function processDocument(queueItemId: number): Promise<ProcessingResult> {
  const db = await getDb();
  if (!db) {
    return { success: false, error: 'Database not available' };
  }

  try {
    // Get queue item
    const queueItems = await db
      .select()
      .from(processingQueue)
      .where(eq(processingQueue.id, queueItemId))
      .limit(1);
    
    if (queueItems.length === 0) {
      return { success: false, error: 'Queue item not found' };
    }

    const queueItem = queueItems[0];
    
    // Update status to processing
    await db
      .update(processingQueue)
      .set({ status: 'processing' })
      .where(eq(processingQueue.id, queueItemId));

    // Determine file type
    const ext = path.extname(queueItem.filename).toLowerCase();
    let mimeType = 'application/octet-stream';
    
    if (ext === '.pdf') mimeType = 'application/pdf';
    else if (['.jpg', '.jpeg'].includes(ext)) mimeType = 'image/jpeg';
    else if (ext === '.png') mimeType = 'image/png';
    else if (ext === '.tiff' || ext === '.tif') mimeType = 'image/tiff';

    // Extract text and get page count
    let extractedText = '';
    let pageCount = 1;
    try {
      const extractionResult = await extractText(queueItem.tempPath, mimeType);
      extractedText = extractionResult.text;
      pageCount = extractionResult.pageCount;
    } catch (error) {
      console.error('Text extraction failed:', error);
      await db
        .update(processingQueue)
        .set({ 
          status: 'failed',
          errorMessage: 'Text extraction failed'
        })
        .where(eq(processingQueue.id, queueItemId));
      return { success: false, error: 'Text extraction failed' };
    }

    // Get available categories for this case
    const categories = await db
      .select()
      .from(documentCategories)
      .where(eq(documentCategories.caseId, queueItem.caseId));

    // Classify document
    const classification = await classifyDocument(extractedText, categories);

    // Find matching category
    const matchedCategory = categories.find(
      cat => cat.categoryNumber === classification.categoryNumber
    );

    if (!matchedCategory) {
      // If no match found, mark as awaiting approval
      await db
        .update(processingQueue)
        .set({ 
          status: 'awaiting_approval',
          suggestedCategory: classification.categoryName
        })
        .where(eq(processingQueue.id, queueItemId));
      
      return {
        success: false,
        error: 'Category not found - awaiting approval',
        suggestedCategory: classification.categoryName
      };
    }

    // Generate Bates number range based on page count
    const { batesNumber: batesStart, nextNumber: startNumber } = await getNextBatesNumber(queueItem.caseId);
    
    // Calculate ending Bates number for multi-page documents
    let batesEnd = batesStart;
    if (pageCount > 1) {
      // Update case counter to reserve all numbers for this document
      const { cases } = await import('../drizzle/schema');
      await db.update(cases)
        .set({ currentBatesNumber: startNumber + pageCount - 1 })
        .where(eq(cases.id, queueItem.caseId));
      
      // Calculate the ending Bates number
      const endNumber = startNumber + pageCount - 2; // -2 because we already incremented by 1
      batesEnd = batesStart.replace(/(\d+)$/, (match) => {
        const num = parseInt(match) + pageCount - 1;
        return String(num).padStart(match.length, '0');
      });
    }

    // For PDFs, apply Bates label
    let batesLabeledPath: string | null = null;
    if (mimeType === 'application/pdf') {
      const batesDir = path.join(process.cwd(), 'uploads', 'bates', queueItem.caseId.toString());
      await fs.mkdir(batesDir, { recursive: true });
      
      batesLabeledPath = path.join(batesDir, `${batesStart}_${queueItem.filename}`);
      await applyBatesLabel(queueItem.tempPath, batesLabeledPath, batesStart);
    }

    // Organize files to Z: drive or Google Drive
    let organizedOriginalPath: string | null = null;
    let organizedBatesPath: string | null = null;
    let googleDriveOriginalId: string | null = null;
    let googleDriveBatesId: string | null = null;

    try {
      // Get case name for folder organization
      const { cases } = await import('../drizzle/schema');
      const caseRecords = await db
        .select()
        .from(cases)
        .where(eq(cases.id, queueItem.caseId))
        .limit(1);
      
      if (caseRecords.length > 0) {
        const caseName = caseRecords[0].caseName;
        
        // Get file organization service
        const fileOrgService = await getFileOrganizationService(db);
        
        // Organize files to storage (copies both original and Bates-labeled)
        const orgResult = await fileOrgService.organizeFile({
          originalFilePath: queueItem.tempPath,
          batesLabeledFilePath: batesLabeledPath || queueItem.tempPath,
          caseName: caseName,
          category: matchedCategory.categoryName,
          filename: queueItem.filename,
          batesNumber: batesStart,
          caseId: queueItem.caseId,
        });
        
        organizedOriginalPath = orgResult.originalPath;
        organizedBatesPath = orgResult.batesLabeledPath;
        googleDriveOriginalId = orgResult.googleDriveOriginalId || null;
        googleDriveBatesId = orgResult.googleDriveBatesId || null;
        
        console.log(`Files organized successfully:`);
        console.log(`  Original: ${organizedOriginalPath}`);
        console.log(`  Bates Labeled: ${organizedBatesPath}`);
      }
    } catch (error) {
      console.error('File organization failed:', error);
      // Don't fail the entire processing if file organization fails
      // Just log the error and continue
    }

    // Get file stats
    const stats = await fs.stat(queueItem.tempPath);

    // Create document record
    const result = await db.insert(documents).values({
      caseId: queueItem.caseId,
      categoryId: matchedCategory.id,
      filename: queueItem.filename,
      originalPath: organizedOriginalPath || queueItem.tempPath,
      batesLabeledPath: organizedBatesPath || batesLabeledPath,
      batesStart: batesStart,
      batesEnd: batesEnd,
      pageCount: pageCount,
      mimeType,
      fileSize: stats.size,
      source: queueItem.source,
      gmailMessageId: queueItem.gmailMessageId,
      extractedText,
      processedBy: null, // TODO: Get user ID from context
      googleDriveOriginalId: googleDriveOriginalId,
      googleDriveBatesId: googleDriveBatesId,
    });

    const documentId = Number((result as any).insertId || (result as any)[0]?.insertId);

    // Extract providers from document text using AI
    try {
      console.log(`[Provider Extraction] Starting extraction for document ${documentId}...`);
      const extractedProviders = await extractProvidersFromText(extractedText, queueItem.filename);
      const uniqueProviders = deduplicateProviders(extractedProviders);
      
      // Save suggested providers to database
      for (const provider of uniqueProviders) {
        await db.insert(suggestedProviders).values({
          caseId: queueItem.caseId,
          documentId: documentId,
          providerName: provider.providerName,
          providerType: provider.providerType,
          specialty: provider.specialty || null,
          npiNumber: provider.npiNumber || null,
          contactInfo: provider.contactInfo || null,
          confidence: provider.confidence,
          status: 'pending',
        });
      }
      
      console.log(`[Provider Extraction] Saved ${uniqueProviders.length} suggested providers`);
    } catch (error) {
      console.error('[Provider Extraction] Failed to extract providers:', error);
      // Don't fail the entire processing if provider extraction fails
    }

    // Delete queue item after successful processing
    await db
      .delete(processingQueue)
      .where(eq(processingQueue.id, queueItemId));

    return {
      success: true,
      documentId,
      extractedText,
      suggestedCategory: classification.categoryName,
      batesNumber: batesStart
    };

  } catch (error) {
    console.error('Document processing error:', error);
    
    // Mark as failed
    await db
      .update(processingQueue)
      .set({ 
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      })
      .where(eq(processingQueue.id, queueItemId));

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Process all pending documents in the queue
 */
export async function processQueue(): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.error('Database not available');
    return;
  }

  const pendingItems = await db
    .select()
    .from(processingQueue)
    .where(eq(processingQueue.status, 'pending'));

  console.log(`Processing ${pendingItems.length} pending documents...`);

  for (const item of pendingItems) {
    console.log(`Processing document: ${item.filename} (ID: ${item.id})`);
    const result = await processDocument(item.id);
    
    if (result.success) {
      console.log(`✓ Successfully processed: ${item.filename}`);
    } else {
      console.log(`✗ Failed to process: ${item.filename} - ${result.error}`);
    }
  }
}
