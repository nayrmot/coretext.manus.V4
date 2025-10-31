import express from 'express';
import { processDocument, processQueue } from './documentProcessor';
import { getDb } from './db';
import { processingQueue } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

const router = express.Router();

/**
 * POST /api/processing/process/:id
 * Process a specific document from the queue
 */
router.post('/processing/process/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const queueItemId = parseInt(id);
    
    if (isNaN(queueItemId)) {
      return res.status(400).json({ error: 'Invalid queue item ID' });
    }
    
    const result = await processDocument(queueItemId);
    
    if (result.success) {
      res.json({
        success: true,
        documentId: result.documentId,
        batesNumber: result.batesNumber,
        category: result.suggestedCategory,
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Processing error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Processing failed',
    });
  }
});

/**
 * POST /api/processing/process-all
 * Process all pending documents in the queue
 */
router.post('/processing/process-all', async (req, res) => {
  try {
    // Start processing in background
    processQueue().catch(error => {
      console.error('Queue processing error:', error);
    });
    
    res.json({
      success: true,
      message: 'Processing started for all pending documents',
    });
  } catch (error) {
    console.error('Processing error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Processing failed',
    });
  }
});

/**
 * GET /api/processing/queue
 * Get all processing queue items
 */
router.get('/processing/queue', async (req, res) => {
  try {
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const items = await db
      .select()
      .from(processingQueue)
      .orderBy(processingQueue.createdAt);
    
    res.json({ items });
  } catch (error) {
    console.error('Error fetching queue:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch queue',
    });
  }
});

/**
 * GET /api/processing/queue/:caseId
 * Get processing queue items for a specific case
 */
router.get('/processing/queue/:caseId', async (req, res) => {
  try {
    const { caseId } = req.params;
    
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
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

/**
 * DELETE /api/processing/queue/:id
 * Delete a queue item (for failed items)
 */
router.delete('/processing/queue/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const queueItemId = parseInt(id);
    
    if (isNaN(queueItemId)) {
      return res.status(400).json({ error: 'Invalid queue item ID' });
    }
    
    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    await db
      .delete(processingQueue)
      .where(eq(processingQueue.id, queueItemId));
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting queue item:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete queue item',
    });
  }
});

export default router;
