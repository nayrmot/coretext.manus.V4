import { Router } from "express";
import { promises as fs } from "fs";
import path from "path";
import { getDocumentById } from "./db";

const router = Router();

/**
 * Serve PDF files with proper headers for react-pdf
 * This endpoint serves Bates-labeled PDFs from the local file system
 * with CORS headers to allow loading in react-pdf
 */
router.get("/files/pdf/:documentId", async (req, res) => {
  try {
    const documentId = parseInt(req.params.documentId);
    console.log('[PDF Server] Request for document ID:', documentId);
    
    if (isNaN(documentId)) {
      console.log('[PDF Server] Invalid document ID');
      return res.status(400).json({ error: "Invalid document ID" });
    }

    // Get document from database
    const document = await getDocumentById(documentId);
    console.log('[PDF Server] Document from DB:', document ? 'Found' : 'Not found', document ? `(${document.originalFilename})` : '');
    
    if (!document) {
      console.log('[PDF Server] Document not found in database');
      return res.status(404).json({ error: "Document not found" });
    }

    // Try to find the file - first try organized path, then fallback to local uploads
    let filePath: string | null = null;
    
    // Try organized Bates labeled path first
    if (document.batesLabeledPath) {
      try {
        await fs.access(document.batesLabeledPath);
        filePath = document.batesLabeledPath;
      } catch {
        // File doesn't exist at organized path, try fallback
      }
    }

    // Fallback to local uploads/bates directory
    if (!filePath && document.batesStart && document.originalFilename) {
      const fallbackPath = path.join(
        process.cwd(),
        "uploads",
        "bates",
        document.caseId.toString(),
        `${document.batesStart}_${document.originalFilename}`
      );
      
      try {
        await fs.access(fallbackPath);
        filePath = fallbackPath;
      } catch {
        // File doesn't exist at fallback path either
      }
    }

    if (!filePath) {
      console.log('[PDF Server] File not found at any path');
      console.log('[PDF Server] Tried batesLabeledPath:', document.batesLabeledPath);
      console.log('[PDF Server] Tried fallback path:', path.join(process.cwd(), "uploads", "bates", document.caseId.toString(), `${document.batesStart}_${document.originalFilename}`));
      return res.status(404).json({ 
        error: "File not found",
        details: "File does not exist at organized path or local uploads directory"
      });
    }

    // Read the file
    console.log('[PDF Server] Reading file from:', filePath);
    const fileBuffer = await fs.readFile(filePath);
    console.log('[PDF Server] File read successfully, size:', fileBuffer.length, 'bytes');

    // Set proper headers for PDF serving
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", fileBuffer.length);
    res.setHeader("Content-Disposition", `inline; filename="${document.originalFilename}"`);
    
    // CORS headers to allow loading from same origin
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    
    // Cache control
    res.setHeader("Cache-Control", "public, max-age=3600");

    // Send the file
    res.send(fileBuffer);
    
  } catch (error) {
    console.error("Error serving PDF file:", error);
    res.status(500).json({ 
      error: "Failed to serve file",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export default router;
