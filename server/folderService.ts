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
 * Create a custom subfolder within the Trial folder
 */
export async function createTrialSubfolder(
  basePath: string,
  clientName: string,
  subfolderName: string
): Promise<FolderCreationResult> {
  const createdFolders: string[] = [];
  const errors: string[] = [];

  // Sanitize the subfolder name
  const sanitizedName = sanitizeFolderName(subfolderName);
  
  if (!sanitizedName) {
    return {
      success: false,
      createdFolders: [],
      errors: ['Invalid folder name'],
    };
  }

  const clientFolderPath = path.join(basePath, clientName);
  const trialSubfolderPath = path.join(clientFolderPath, 'Trial', sanitizedName);

  // Check if folder already exists
  if (fs.existsSync(trialSubfolderPath)) {
    return {
      success: false,
      createdFolders: [],
      errors: [`Folder "${sanitizedName}" already exists in Trial folder`],
    };
  }

  // Create the subfolder
  const result = createDirectorySafe(trialSubfolderPath);
  
  if (result.success) {
    createdFolders.push(trialSubfolderPath);
  } else {
    errors.push(`Failed to create Trial subfolder: ${result.error}`);
  }

  return {
    success: errors.length === 0,
    createdFolders,
    errors,
  };
}

/**
 * Get list of all subfolders in the Trial folder
 */
export function getTrialSubfolders(basePath: string, clientName: string): string[] {
  const trialPath = path.join(basePath, clientName, 'Trial');
  
  try {
    if (!fs.existsSync(trialPath)) {
      return [];
    }
    
    const entries = fs.readdirSync(trialPath, { withFileTypes: true });
    return entries
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort();
  } catch (error) {
    return [];
  }
}

/**
 * Delete a custom subfolder from the Trial folder
 */
export async function deleteTrialSubfolder(
  basePath: string,
  clientName: string,
  subfolderName: string
): Promise<{ success: boolean; error?: string }> {
  const trialSubfolderPath = path.join(basePath, clientName, 'Trial', subfolderName);

  // Prevent deletion of the default Exhibits folder
  if (subfolderName === 'Exhibits') {
    return {
      success: false,
      error: 'Cannot delete the default Exhibits folder',
    };
  }

  try {
    if (!fs.existsSync(trialSubfolderPath)) {
      return {
        success: false,
        error: 'Folder does not exist',
      };
    }

    // Check if folder is empty
    const entries = fs.readdirSync(trialSubfolderPath);
    if (entries.length > 0) {
      return {
        success: false,
        error: 'Cannot delete non-empty folder',
      };
    }

    fs.rmdirSync(trialSubfolderPath);
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}
