import fs from 'fs/promises';
import path from 'path';
import { google } from 'googleapis';
import type { drive_v3 } from 'googleapis';

export interface FileOrganizationConfig {
  mode: 'local' | 'google_drive';
  zDriveBasePath?: string;
  googleDriveCredentials?: any;
}

export interface OrganizeFileParams {
  originalFilePath: string;
  batesLabeledFilePath: string;
  caseName: string;
  category: string;
  filename: string;
  batesNumber: string;
  caseId: number;
}

export interface OrganizeFileResult {
  originalPath: string;
  batesLabeledPath: string;
  googleDriveOriginalId?: string;
  googleDriveBatesId?: string;
}

/**
 * File Organization Service
 * Handles copying files to both local Z: drive and Google Drive
 * based on configuration mode
 */
export class FileOrganizationService {
  private config: FileOrganizationConfig;
  private driveClient?: drive_v3.Drive;

  constructor(config: FileOrganizationConfig) {
    this.config = config;
    
    if (config.mode === 'google_drive' && config.googleDriveCredentials) {
      this.initializeGoogleDrive();
    }
  }

  private async initializeGoogleDrive() {
    try {
      const auth = new google.auth.GoogleAuth({
        credentials: this.config.googleDriveCredentials,
        scopes: ['https://www.googleapis.com/auth/drive.file'],
      });

      this.driveClient = google.drive({ version: 'v3', auth });
    } catch (error) {
      console.error('Failed to initialize Google Drive client:', error);
      throw new Error('Google Drive initialization failed');
    }
  }

  /**
   * Organize file to appropriate storage location
   */
  async organizeFile(params: OrganizeFileParams): Promise<OrganizeFileResult> {
    if (this.config.mode === 'local') {
      return await this.organizeToLocalDrive(params);
    } else {
      return await this.organizeToGoogleDrive(params);
    }
  }

  /**
   * Organize file to local Z: drive
   */
  private async organizeToLocalDrive(params: OrganizeFileParams): Promise<OrganizeFileResult> {
    const { originalFilePath, batesLabeledFilePath, caseName, category, filename, batesNumber } = params;
    
    if (!this.config.zDriveBasePath) {
      throw new Error('Z: drive base path not configured');
    }

    // Build folder paths
    const caseFolder = path.join(this.config.zDriveBasePath, caseName);
    const originalFolder = path.join(caseFolder, 'Original', category);
    const batesFolder = path.join(caseFolder, 'Bates Labeled', category);

    // Create folders if they don't exist
    await fs.mkdir(originalFolder, { recursive: true });
    await fs.mkdir(batesFolder, { recursive: true });

    // Build destination file paths
    const originalPath = path.join(originalFolder, filename);
    const batesFilename = `${batesNumber}-${filename}`;
    const batesLabeledPath = path.join(batesFolder, batesFilename);

    // Copy files
    try {
      // Copy original file to Original folder
      await fs.access(originalFilePath);
      await fs.copyFile(originalFilePath, originalPath);
      console.log(`[File Organization] Copied original to: ${originalPath}`);

      // Copy Bates-labeled file to Bates Labeled folder
      await fs.access(batesLabeledFilePath);
      await fs.copyFile(batesLabeledFilePath, batesLabeledPath);
      console.log(`[File Organization] Copied Bates-labeled to: ${batesLabeledPath}`);

      return {
        originalPath,
        batesLabeledPath,
      };
    } catch (error) {
      console.error('[File Organization] Error organizing file to local drive:', error);
      throw new Error(`Failed to organize file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Organize file to Google Drive
   */
  private async organizeToGoogleDrive(params: OrganizeFileParams): Promise<OrganizeFileResult> {
    const { sourceFilePath, caseName, category, filename, batesNumber, caseId } = params;

    if (!this.driveClient) {
      throw new Error('Google Drive client not initialized');
    }

    try {
      // Get or create case folder
      const caseFolderId = await this.getOrCreateFolder(caseName, 'root');
      
      // Get or create Documents folder
      const documentsFolderId = await this.getOrCreateFolder('Documents', caseFolderId);
      
      // Get or create Original and Bates Labeled folders
      const originalFolderId = await this.getOrCreateFolder('Original', documentsFolderId);
      const batesFolderId = await this.getOrCreateFolder('Bates Labeled', documentsFolderId);
      
      // Get or create category folders
      const originalCategoryFolderId = await this.getOrCreateFolder(category, originalFolderId);
      const batesCategoryFolderId = await this.getOrCreateFolder(category, batesFolderId);

      // Upload files
      const fileBuffer = await fs.readFile(sourceFilePath);
      
      // Upload to Original folder
      const originalFileId = await this.uploadFile(
        filename,
        fileBuffer,
        originalCategoryFolderId
      );

      // Upload to Bates Labeled folder
      const batesFilename = `${batesNumber}-${filename}`;
      const batesFileId = await this.uploadFile(
        batesFilename,
        fileBuffer,
        batesCategoryFolderId
      );

      // Build Google Drive paths (for display purposes)
      const originalPath = `Google Drive/${caseName}/Documents/Original/${category}/${filename}`;
      const batesLabeledPath = `Google Drive/${caseName}/Documents/Bates Labeled/${category}/${batesFilename}`;

      return {
        originalPath,
        batesLabeledPath,
        googleDriveOriginalId: originalFileId,
        googleDriveBatesId: batesFileId,
      };
    } catch (error) {
      console.error('Error organizing file to Google Drive:', error);
      throw new Error(`Failed to organize file to Google Drive: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get or create a folder in Google Drive
   */
  private async getOrCreateFolder(folderName: string, parentId: string): Promise<string> {
    if (!this.driveClient) {
      throw new Error('Google Drive client not initialized');
    }

    // Search for existing folder
    const response = await this.driveClient.files.list({
      q: `name='${folderName}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    if (response.data.files && response.data.files.length > 0) {
      return response.data.files[0].id!;
    }

    // Create new folder
    const fileMetadata = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    };

    const folder = await this.driveClient.files.create({
      requestBody: fileMetadata,
      fields: 'id',
    });

    return folder.data.id!;
  }

  /**
   * Upload a file to Google Drive
   */
  private async uploadFile(
    filename: string,
    fileBuffer: Buffer,
    parentFolderId: string
  ): Promise<string> {
    if (!this.driveClient) {
      throw new Error('Google Drive client not initialized');
    }

    const fileMetadata = {
      name: filename,
      parents: [parentFolderId],
    };

    const media = {
      mimeType: 'application/octet-stream',
      body: Buffer.from(fileBuffer),
    };

    const file = await this.driveClient.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: 'id',
    });

    return file.data.id!;
  }
}

/**
 * Get file organization service instance based on system settings
 */
export async function getFileOrganizationService(db: any): Promise<FileOrganizationService> {
  const { systemSettings } = await import('../drizzle/schema');
  const { eq } = await import('drizzle-orm');
  
  // Get storage mode from settings
  const storageModeResults = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.settingKey, 'storage_mode'))
    .limit(1);
  
  const storageModeSetting = storageModeResults.length > 0 ? storageModeResults[0] : null;
  const mode = (storageModeSetting?.settingValue as 'local' | 'google_drive') || 'local';

  if (mode === 'local') {
    // Get Z: drive base path from settings
    const basePathResults = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.settingKey, 'z_drive_base_path'))
      .limit(1);
    
    const basePathSetting = basePathResults.length > 0 ? basePathResults[0] : null;
    const zDriveBasePath = basePathSetting?.settingValue || '/home/ubuntu/test-zdrive/Clients';

    return new FileOrganizationService({
      mode: 'local',
      zDriveBasePath,
    });
  } else {
    // Get Google Drive credentials from settings
    const credentialsResults = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.settingKey, 'google_drive_credentials'))
      .limit(1);
    
    const credentialsSetting = credentialsResults.length > 0 ? credentialsResults[0] : null;

    if (!credentialsSetting?.settingValue) {
      throw new Error('Google Drive credentials not configured');
    }

    const googleDriveCredentials = JSON.parse(credentialsSetting.settingValue);

    return new FileOrganizationService({
      mode: 'google_drive',
      googleDriveCredentials,
    });
  }
}
