import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { getDb } from './db';
import { processingQueue } from '../drizzle/schema';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'temp');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error as Error, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const basename = path.basename(file.originalname, ext);
    cb(null, `${basename}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept common document types
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/tiff',
      'image/tif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain', // Allow text files for testing
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      console.warn(`File type ${file.mimetype} rejected for file: ${file.originalname}`);
      cb(new Error(`File type ${file.mimetype} not supported. Allowed types: PDF, images (JPEG, PNG, TIFF), Word, Excel, and text files.`));
    }
  }
});

/**
 * POST /api/upload
 * Upload documents for a case
 */
router.post('/upload', upload.array('files', 50), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    const { caseId, providerId, obtainedBy, sourceType, sourceLabel, productionSet, obtainedDate, producedDate, applyOurBates } = req.body;
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }
    
    if (!caseId) {
      return res.status(400).json({ error: 'Case ID is required' });
    }
    
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    // Add each file to the processing queue
    const queuedFiles = [];
    
    for (const file of files) {
      try {
        await db.insert(processingQueue).values({
          caseId: parseInt(caseId),
          filename: file.originalname,
          tempPath: file.path,
          source: 'manual_upload',
          status: 'pending',
          // Multi-version tracking metadata
          providerId: providerId && providerId !== 'none' ? parseInt(providerId) : null,
          obtainedBy: obtainedBy || 'internal',
          sourceType: sourceType || 'unlabeled',
          sourceLabel: sourceLabel || null,
          productionSet: productionSet || null,
          obtainedDate: obtainedDate ? new Date(obtainedDate) : null,
          producedDate: producedDate ? new Date(producedDate) : null,
          applyOurBates: applyOurBates === 'true' || applyOurBates === true,
        });
        
        queuedFiles.push({
          filename: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
        });
      } catch (error) {
        console.error('Error adding file to queue:', error);
        // Continue with other files even if one fails
      }
    }
    
    res.json({
      success: true,
      filesUploaded: queuedFiles.length,
      files: queuedFiles,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Upload failed',
    });
  }
});

/**
 * GET /api/upload/queue/:caseId
 * Get processing queue for a case
 */
router.get('/queue/:caseId', async (req, res) => {
  try {
    const { caseId } = req.params;
    
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const { eq } = await import('drizzle-orm');
    const items = await db
      .select()
      .from(processingQueue)
      .where(eq(processingQueue.caseId, parseInt(caseId)))
      .orderBy(processingQueue.createdAt);
    
    res.json({ items });
  } catch (error) {
    console.error('Error fetching queue:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch queue',
    });
  }
});

export default router;
