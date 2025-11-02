import * as fs from 'fs';
import * as path from 'path';

/**
 * Service for creating and managing case folder structures
 * This service creates the folder structure on the local file system (Z: drive)
 */

export interface FolderCreationResult {
  success: boolean;
  createdFolders: string[];
  errors: string[];
}

export interface CaseFolderOptions {
  basePath: string;
  clientName: string; // Format: "Last Name, First Name"
  selectedFolders?: string[]; // Optional: specific folders to create
}

// Default document categories
const DEFAULT_DOCUMENT_CATEGORIES = [
  '01-Medical Records',
  '02-Medical Bills',
  '03-Legal Pleadings',
  '04-Correspondence',
  '05-Discovery Documents',
  '06-Expert Reports',
  '07-Photographs',
];

// All possible case folders (matching your CreateClientFolders.py script)
const ALL_CASE_FOLDERS = [
  'CoreText',
  'Communications/Client',
  'Contract',
  'Costs',
  'Discovery',
  'Documents/Original',
  'Documents/Bates Labeled',
  'Experts/Plaintiffs',
  'Experts/Defendants',
  'Motions',
  'Notices',
  'Pleadings',
  'Research',
  'Settlement',
  'Subrogation/Medicaid',
  'Trial/Exhibits',
];

/**
 * Create a single directory, handling errors gracefully
 */
function createDirectorySafe(dirPath: string): { success: boolean; error?: string } {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      return { success: true };
    }
    return { success: true }; // Already exists
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Create the complete folder structure for a new case
 */
export async function createCaseFolder(options: CaseFolderOptions): Promise<FolderCreationResult> {
  const { basePath, clientName, selectedFolders } = options;
  const createdFolders: string[] = [];
  const errors: string[] = [];

  // Validate base path
  if (!basePath) {
    return {
      success: false,
      createdFolders: [],
      errors: ['Base path is not configured'],
    };
  }

  // Create the main client folder
  const clientFolderPath = path.join(basePath, clientName);
  const clientResult = createDirectorySafe(clientFolderPath);
  
  if (!clientResult.success) {
    return {
      success: false,
      createdFolders: [],
      errors: [`Failed to create client folder: ${clientResult.error}`],
    };
  }
  
  createdFolders.push(clientFolderPath);

  // Determine which folders to create
  const foldersToCreate = selectedFolders && selectedFolders.length > 0 
    ? selectedFolders 
    : ALL_CASE_FOLDERS;

  // Create each selected folder
  for (const folder of foldersToCreate) {
    const folderPath = path.join(clientFolderPath, folder);
    const result = createDirectorySafe(folderPath);
    
    if (result.success) {
      createdFolders.push(folderPath);
    } else {
      errors.push(`Failed to create ${folder}: ${result.error}`);
    }
  }

  // Create document categories in both Original and Bates Labeled folders
  if (foldersToCreate.includes('Documents/Original') || !selectedFolders) {
    for (const category of DEFAULT_DOCUMENT_CATEGORIES) {
      const originalPath = path.join(clientFolderPath, 'Documents', 'Original', category);
      const result = createDirectorySafe(originalPath);
      
      if (result.success) {
        createdFolders.push(originalPath);
      } else {
        errors.push(`Failed to create category ${category} in Original: ${result.error}`);
      }
    }
  }

  if (foldersToCreate.includes('Documents/Bates Labeled') || !selectedFolders) {
    for (const category of DEFAULT_DOCUMENT_CATEGORIES) {
      const batesPath = path.join(clientFolderPath, 'Documents', 'Bates Labeled', category);
      const result = createDirectorySafe(batesPath);
      
      if (result.success) {
        createdFolders.push(batesPath);
      } else {
        errors.push(`Failed to create category ${category} in Bates Labeled: ${result.error}`);
      }
    }
  }

  return {
    success: errors.length === 0,
    createdFolders,
    errors,
  };
}

/**
 * Create a new document category folder in an existing case
 */
export async function createDocumentCategory(
  basePath: string,
  clientName: string,
  categoryName: string
): Promise<FolderCreationResult> {
  const createdFolders: string[] = [];
  const errors: string[] = [];

  const clientFolderPath = path.join(basePath, clientName);

  // Create in Original folder
  const originalPath = path.join(clientFolderPath, 'Documents', 'Original', categoryName);
  const originalResult = createDirectorySafe(originalPath);
  
  if (originalResult.success) {
    createdFolders.push(originalPath);
  } else {
    errors.push(`Failed to create in Original: ${originalResult.error}`);
  }

  // Create in Bates Labeled folder
  const batesPath = path.join(clientFolderPath, 'Documents', 'Bates Labeled', categoryName);
  const batesResult = createDirectorySafe(batesPath);
  
  if (batesResult.success) {
    createdFolders.push(batesPath);
  } else {
    errors.push(`Failed to create in Bates Labeled: ${batesResult.error}`);
  }

  return {
    success: errors.length === 0,
    createdFolders,
    errors,
  };
}

/**
 * Check if a case folder exists
 */
export function caseFolderExists(basePath: string, clientName: string): boolean {
  const clientFolderPath = path.join(basePath, clientName);
  return fs.existsSync(clientFolderPath);
}

/**
 * Get list of all document categories in a case
 */
export function getDocumentCategories(basePath: string, clientName: string): string[] {
  const originalPath = path.join(basePath, clientName, 'Documents', 'Original');
  
  try {
    if (!fs.existsSync(originalPath)) {
      return [];
    }
    
    const entries = fs.readdirSync(originalPath, { withFileTypes: true });
    return entries
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort();
  } catch (error) {
    return [];
  }
}

/**
 * Sanitize folder name to prevent invalid characters
 */
function sanitizeFolderName(name: string): string {
  // Remove invalid characters for file systems
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Create a custom subfolder at the specified path within a case folder
 */
export async function createCustomSubfolder(
  basePath: string,
  clientName: string,
  folderPath: string
): Promise<FolderCreationResult> {
  const createdFolders: string[] = [];
  const errors: string[] = [];

  // Sanitize each part of the folder path
  const pathParts = folderPath.split('/').map(part => sanitizeFolderName(part));
  
  if (pathParts.some(part => !part)) {
    return {
      success: false,
      createdFolders: [],
      errors: ['Invalid folder path'],
    };
  }

  const clientFolderPath = path.join(basePath, clientName);
  const fullFolderPath = path.join(clientFolderPath, ...pathParts);

  // Check if folder already exists
  if (fs.existsSync(fullFolderPath)) {
    return {
      success: false,
      createdFolders: [],
      errors: [`Folder "${folderPath}" already exists`],
    };
  }

  // Create the subfolder
  const result = createDirectorySafe(fullFolderPath);
  
  if (result.success) {
    createdFolders.push(fullFolderPath);
  } else {
    errors.push(`Failed to create subfolder: ${result.error}`);
  }

  return {
    success: errors.length === 0,
    createdFolders,
    errors,
  };
}

/**
 * Get list of all custom subfolders in the case folder
 * Returns array of folder paths relative to client folder
 */
export function getCustomSubfolders(basePath: string, clientName: string): Array<{ folderPath: string }> {
  const clientPath = path.join(basePath, clientName);
  const customFolders: Array<{ folderPath: string }> = [];
  
  // List of standard folders that should not be considered "custom"
  const standardFolders = new Set(ALL_CASE_FOLDERS);
  
  function scanDirectory(dirPath: string, relativePath: string = '') {
    try {
      if (!fs.existsSync(dirPath)) {
        return;
      }
      
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const entryRelativePath = relativePath ? `${relativePath}/${entry.name}` : entry.name;
          
          // If this folder is not in the standard list, it's custom
          if (!standardFolders.has(entryRelativePath)) {
            customFolders.push({ folderPath: entryRelativePath });
          }
          
          // Recursively scan subdirectories
          scanDirectory(path.join(dirPath, entry.name), entryRelativePath);
        }
      }
    } catch (error) {
      // Ignore errors for individual directories
    }
  }
  
  scanDirectory(clientPath);
  return customFolders.sort((a, b) => a.folderPath.localeCompare(b.folderPath));
}

/**
 * Delete a custom subfolder from the case folder
 */
export async function deleteCustomSubfolder(
  basePath: string,
  clientName: string,
  folderPath: string
): Promise<{ success: boolean; error?: string }> {
  const pathParts = folderPath.split('/');
  const clientFolderPath = path.join(basePath, clientName);
  const fullFolderPath = path.join(clientFolderPath, ...pathParts);

  // Prevent deletion of standard folders
  const standardFolders = new Set(ALL_CASE_FOLDERS);
  if (standardFolders.has(folderPath)) {
    return {
      success: false,
      error: 'Cannot delete standard case folders',
    };
  }

  try {
    if (!fs.existsSync(fullFolderPath)) {
      return {
        success: false,
        error: 'Folder does not exist',
      };
    }

    // Check if folder is empty
    const entries = fs.readdirSync(fullFolderPath);
    if (entries.length > 0) {
      return {
        success: false,
        error: 'Cannot delete non-empty folder',
      };
    }

    fs.rmdirSync(fullFolderPath);
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Rename a custom subfolder in the case folder
 */
export async function renameCustomSubfolder(
  basePath: string,
  clientName: string,
  oldFolderPath: string,
  newFolderName: string
): Promise<{ success: boolean; error?: string; newPath?: string }> {
  const pathParts = oldFolderPath.split('/');
  const clientFolderPath = path.join(basePath, clientName);
  const oldFullPath = path.join(clientFolderPath, ...pathParts);

  // Prevent renaming of standard folders
  const standardFolders = new Set(ALL_CASE_FOLDERS);
  if (standardFolders.has(oldFolderPath)) {
    return {
      success: false,
      error: 'Cannot rename standard case folders',
    };
  }

  // Sanitize new folder name
  const sanitizedName = sanitizeFolderName(newFolderName);
  if (!sanitizedName) {
    return {
      success: false,
      error: 'Invalid folder name',
    };
  }

  // Build new path (same parent directory, new name)
  const parentParts = pathParts.slice(0, -1);
  const newPathParts = [...parentParts, sanitizedName];
  const newFullPath = path.join(clientFolderPath, ...newPathParts);
  const newRelativePath = newPathParts.join('/');

  try {
    // Check if old folder exists
    if (!fs.existsSync(oldFullPath)) {
      return {
        success: false,
        error: 'Folder does not exist',
      };
    }

    // Check if new folder name already exists
    if (fs.existsSync(newFullPath)) {
      return {
        success: false,
        error: 'A folder with this name already exists',
      };
    }

    // Rename the folder
    fs.renameSync(oldFullPath, newFullPath);
    
    return { 
      success: true,
      newPath: newRelativePath
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}
