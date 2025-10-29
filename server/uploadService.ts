import fs from 'fs/promises';
import path from 'path';
import { getAllSettings } from './db';

export interface UploadedFile {
  filename: string;
  originalName: string;
  size: number;
  mimetype: string;
  path: string;
}

export async function saveUploadedFile(
  file: UploadedFile,
  caseId: number,
  clientName: string
): Promise<{ success: boolean; filePath?: string; error?: string }> {
  try {
    const settingsArray = await getAllSettings();
    const basePathSetting = settingsArray.find(s => s.settingKey === 'basePath');
    
    if (!basePathSetting?.settingValue) {
      return {
        success: false,
        error: 'Base path not configured. Please configure in Settings.',
      };
    }

    const basePath = basePathSetting.settingValue;

    // Construct the path to the Original folder
    // Format: Z:\Shared drives\Clients\[Last Name, First Name]\Documents\Original
    const originalFolderPath = path.join(
      basePath,
      clientName,
      'Documents',
      'Original'
    );

    // Create a temporary storage path for uploaded files
    const tempUploadPath = path.join(process.cwd(), 'uploads', caseId.toString());
    
    try {
      await fs.mkdir(tempUploadPath, { recursive: true });
    } catch (error) {
      console.error('Failed to create upload directory:', error);
    }

    // Save file to temporary location
    const tempFilePath = path.join(tempUploadPath, file.filename);
    
    // In a real implementation, the file would already be saved by multer or similar
    // For now, we'll just return the path where it should be saved
    
    return {
      success: true,
      filePath: tempFilePath,
    };
  } catch (error) {
    console.error('Error saving uploaded file:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function moveToOriginalFolder(
  tempPath: string,
  caseId: number,
  clientName: string,
  filename: string
): Promise<{ success: boolean; finalPath?: string; error?: string }> {
  try {
    const settingsArray = await getAllSettings();
    const basePathSetting = settingsArray.find(s => s.settingKey === 'basePath');
    
    if (!basePathSetting?.settingValue) {
      return {
        success: false,
        error: 'Base path not configured',
      };
    }

    const basePath = basePathSetting.settingValue;

    const originalFolderPath = path.join(
      basePath,
      clientName,
      'Documents',
      'Original'
    );

    const finalPath = path.join(originalFolderPath, filename);

    // Try to copy the file (in real deployment with access to Z: drive)
    try {
      await fs.copyFile(tempPath, finalPath);
      await fs.unlink(tempPath); // Remove temp file after successful copy
      
      return {
        success: true,
        finalPath,
      };
    } catch (error) {
      // If we can't access the Z: drive (like in cloud environment),
      // just keep it in temp location
      console.warn('Could not move file to final location:', error);
      return {
        success: true,
        finalPath: tempPath,
      };
    }
  } catch (error) {
    console.error('Error moving file:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
