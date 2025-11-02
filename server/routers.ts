import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    updateProfile: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        const input = val as { name?: string; email?: string };
        return input;
      })
      .mutation(async ({ ctx, input }) => {
        const { updateUserProfile } = await import("./db");
        await updateUserProfile(ctx.user.id, input);
        // Return updated user data
        const { getUserById } = await import("./db");
        const updatedUser = await getUserById(ctx.user.id);
        return updatedUser;
      }),
  }),

  // CoreText feature routers
  cases: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const { getAllCases, getCasesForUser } = await import("./db");
      // Admins see all cases, others see only assigned cases
      if (ctx.user.role === 'admin') {
        return await getAllCases();
      }
      return await getCasesForUser(ctx.user.id);
    }),
    
    getById: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as { id: number };
      })
      .query(async ({ input }) => {
        const { getCaseById } = await import("./db");
        return await getCaseById(input.id);
      }),
    
    create: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          firstName: string;
          lastName: string;
          isEstate?: boolean;
          caseNumber?: string;
          batesPrefix: string;
        };
      })
      .mutation(async ({ input, ctx }) => {
        const { createCase, initializeDefaultCategories } = await import("./db");
        
        // Format client name
        const clientName = input.isEstate
          ? `Estate of ${input.firstName} ${input.lastName}`
          : `${input.lastName}, ${input.firstName}`;
        
        // Create the case
        const result = await createCase({
          clientName,
          firstName: input.firstName,
          lastName: input.lastName,
          isEstate: input.isEstate ? 1 : 0,
          caseNumber: input.caseNumber,
          batesPrefix: input.batesPrefix,
          currentBatesNumber: 1,
          status: 'active',
          createdBy: ctx.user.id,
        });
        
        const caseId = Number((result as any).insertId || (result as any)[0]?.insertId || 1);
        
        // Initialize default document categories
        await initializeDefaultCategories(caseId);
        
        // Assign creator to case
        const { assignUserToCase } = await import("./db");
        await assignUserToCase({
          caseId,
          userId: ctx.user.id,
          role: 'lead_attorney',
        });
        
        // Create folder structure on file system
        const { createCaseFolder } = await import("./folderService");
        const { getAllSettings } = await import("./db");
        
        // Get base path from settings
        const settings = await getAllSettings();
        const settingsObj: any = {};
        for (const setting of settings) {
          settingsObj[setting.settingKey] = setting.settingValue;
        }
        const basePath = settingsObj.basePath;
        
        let folderWarning: string | undefined;
        let createdFolders: string[] = [];
        
        if (basePath) {
          try {
            const folderResult = await createCaseFolder({
              basePath,
              clientName,
            });
            
            createdFolders = folderResult.createdFolders;
            
            if (!folderResult.success) {
              folderWarning = `Some folders failed to create: ${folderResult.errors.join(', ')}`;
              console.error('Folder creation errors:', folderResult.errors);
            }
          } catch (error: any) {
            folderWarning = `Failed to create folders: ${error.message}`;
            console.error('Folder creation error:', error);
          }
        } else {
          folderWarning = 'Base path not configured. Folders not created.';
        }
        
        return { 
          success: true, 
          caseId,
          folderWarning,
          createdFolders: createdFolders.length > 0 ? createdFolders : undefined,
        };
      }),
    
    update: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as {
          id: number;
          firstName?: string;
          lastName?: string;
          isEstate?: number;
          caseNumber?: string;
          status?: 'active' | 'archived' | 'closed';
          batesPrefix?: string;
          zDriveBasePath?: string;
          driveFolderId?: string;
        };
      })
      .mutation(async ({ input }) => {
        const { updateCase } = await import("./db");
        
        // Build update object with only provided fields
        const updateData: any = {};
        
        if (input.firstName !== undefined) updateData.firstName = input.firstName;
        if (input.lastName !== undefined) updateData.lastName = input.lastName;
        if (input.isEstate !== undefined) updateData.isEstate = input.isEstate;
        if (input.caseNumber !== undefined) updateData.caseNumber = input.caseNumber;
        if (input.status !== undefined) updateData.status = input.status;
        if (input.batesPrefix !== undefined) updateData.batesPrefix = input.batesPrefix;
        if (input.zDriveBasePath !== undefined) updateData.zDriveBasePath = input.zDriveBasePath;
        if (input.driveFolderId !== undefined) updateData.driveFolderId = input.driveFolderId;
        
        // Update clientName if first/last name changed
        if (input.firstName !== undefined || input.lastName !== undefined || input.isEstate !== undefined) {
          const { getCaseById } = await import("./db");
          const currentCase = await getCaseById(input.id);
          if (currentCase) {
            const firstName = input.firstName ?? currentCase.firstName;
            const lastName = input.lastName ?? currentCase.lastName;
            const isEstate = input.isEstate ?? currentCase.isEstate;
            
            updateData.clientName = isEstate
              ? `Estate of ${firstName} ${lastName}`
              : `${lastName}, ${firstName}`;
          }
        }
        
        await updateCase(input.id, updateData);
        
        // Return updated case
        const { getCaseById } = await import("./db");
        return await getCaseById(input.id);
      }),
    
    createCustomSubfolder: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val) || !('folderPath' in val)) {
          throw new Error('Invalid input: expected object with caseId and folderPath');
        }
        const input = val as { caseId: number; folderPath: string };
        return input;
      })
      .mutation(async ({ input }) => {
        const { getCaseById } = await import("./db");
        const { createCustomSubfolder } = await import("./folderService");
        
        const caseData = await getCaseById(input.caseId);
        if (!caseData) {
          throw new Error('Case not found');
        }
        
        const basePath = caseData.zDriveBasePath || 'Z:\\Shared drives\\Clients';
        const clientName = `${caseData.lastName}, ${caseData.firstName}`;
        
        const result = await createCustomSubfolder(basePath, clientName, input.folderPath);
        
        if (!result.success) {
          throw new Error(result.errors[0] || 'Failed to create subfolder');
        }
        
        return {
          success: true,
          folderPath: input.folderPath,
          createdPath: result.createdFolders[0],
        };
      }),
    
    getCustomSubfolders: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val)) {
          throw new Error('Invalid input: expected object with caseId');
        }
        const input = val as { caseId: number };
        return input;
      })
      .query(async ({ input }) => {
        const { getCaseById } = await import("./db");
        const { getCustomSubfolders } = await import("./folderService");
        
        const caseData = await getCaseById(input.caseId);
        if (!caseData) {
          return [];
        }
        
        const basePath = caseData.zDriveBasePath || 'Z:\\Shared drives\\Clients';
        const clientName = `${caseData.lastName}, ${caseData.firstName}`;
        
        return getCustomSubfolders(basePath, clientName);
      }),
    
    deleteCustomSubfolder: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val) || !('folderPath' in val)) {
          throw new Error('Invalid input: expected object with caseId and folderPath');
        }
        const input = val as { caseId: number; folderPath: string };
        return input;
      })
      .mutation(async ({ input }) => {
        const { getCaseById } = await import("./db");
        const { deleteCustomSubfolder } = await import("./folderService");
        
        const caseData = await getCaseById(input.caseId);
        if (!caseData) {
          throw new Error('Case not found');
        }
        
        const basePath = caseData.zDriveBasePath || 'Z:\\Shared drives\\Clients';
        const clientName = `${caseData.lastName}, ${caseData.firstName}`;
        
        const result = await deleteCustomSubfolder(basePath, clientName, input.folderPath);
        
        if (!result.success) {
          throw new Error(result.error || 'Failed to delete subfolder');
        }
        
        return { success: true };
      }),
    
    renameCustomSubfolder: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val) || !('oldFolderPath' in val) || !('newFolderName' in val)) {
          throw new Error('Invalid input: expected object with caseId, oldFolderPath, and newFolderName');
        }
        const input = val as { caseId: number; oldFolderPath: string; newFolderName: string };
        return input;
      })
      .mutation(async ({ input }) => {
        const { getCaseById } = await import("./db");
        const { renameCustomSubfolder } = await import("./folderService");
        
        const caseData = await getCaseById(input.caseId);
        if (!caseData) {
          throw new Error('Case not found');
        }
        
        const basePath = caseData.zDriveBasePath || 'Z:\\Shared drives\\Clients';
        const clientName = `${caseData.lastName}, ${caseData.firstName}`;
        
        const result = await renameCustomSubfolder(
          basePath,
          clientName,
          input.oldFolderPath,
          input.newFolderName
        );
        
        if (!result.success) {
          throw new Error(result.error || 'Failed to rename subfolder');
        }
        
        return { success: true, newPath: result.newPath };
      }),
  }),
  
  settings: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const { getAllSettings } = await import("./db");
      const allSettings = await getAllSettings();
      // Convert array of settings to object
      const settingsObj: any = {};
      for (const setting of allSettings) {
        settingsObj[setting.settingKey] = setting.settingValue;
      }
      return settingsObj;
    }),
    update: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          googleClientId?: string;
          googleClientSecret?: string;
          openAIKey?: string;
          basePath?: string;
          firmName?: string;
          firmDomain?: string;
          storageMode?: string;
          googleDriveCredentials?: string;
        };
      })
      .mutation(async ({ ctx, input }) => {
        const { setSetting } = await import("./db");
        const userId = ctx.user.id;
        
        if (input.googleClientId) {
          await setSetting('googleClientId', input.googleClientId, false, userId);
        }
        if (input.googleClientSecret) {
          await setSetting('googleClientSecret', input.googleClientSecret, true, userId);
        }
        if (input.openAIKey) {
          await setSetting('openAIKey', input.openAIKey, true, userId);
        }
        if (input.basePath) {
          await setSetting('basePath', input.basePath, false, userId);
        }
        if (input.firmName) {
          await setSetting('firmName', input.firmName, false, userId);
        }
        if (input.firmDomain) {
          await setSetting('firmDomain', input.firmDomain, false, userId);
        }
        if (input.storageMode) {
          await setSetting('storage_mode', input.storageMode, false, userId);
        }
        if (input.googleDriveCredentials) {
          await setSetting('google_drive_credentials', input.googleDriveCredentials, true, userId);
        }
        
        return { success: true };
      }),
  }),
  
  documents: router({
    list: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val)) {
          throw new Error('Invalid input: expected object with caseId');
        }
        return val as { caseId: number };
      })
      .query(async ({ input }) => {
        const { getDocumentsForCase } = await import("./db");
        const docs = await getDocumentsForCase(input.caseId);
        console.log('[Documents List] Returning', docs.length, 'documents');
        if (docs.length > 0) {
          console.log('[Documents List] First document ID:', docs[0].document?.id, 'filename:', docs[0].document?.filename);
        }
        return docs;
      }),
    
    delete: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as { id: number };
      })
      .mutation(async ({ input }) => {
        const { deleteDocument } = await import("./db");
        await deleteDocument(input.id);
        return { success: true };
      }),
    
    download: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val) || !('type' in val)) {
          throw new Error('Invalid input: expected object with id and type');
        }
        return val as { id: number; type: 'original' | 'bates' };
      })
      .query(async ({ input }) => {
        const { getDocumentById } = await import("./db");
        const fs = await import('fs/promises');
        const path = await import('path');
        
        const document = await getDocumentById(input.id);
        if (!document) {
          throw new Error('Document not found');
        }
        
        // Determine which file path to use
        let filePath = input.type === 'original' 
          ? document.originalPath 
          : document.batesLabeledPath;
        
        if (!filePath) {
          throw new Error(`${input.type === 'original' ? 'Original' : 'Bates-labeled'} file path not found`);
        }
        
        // Check if file exists, if not try local Bates path
        try {
          await fs.access(filePath);
        } catch (error) {
          // If Bates-labeled file not found at organized path, try local uploads/bates/ directory
          if (input.type === 'bates' && document.batesStart) {
            const localBatesPath = path.join(
              process.cwd(), 
              'uploads', 
              'bates', 
              document.caseId.toString(),
              `${document.batesStart}_${document.filename}`
            );
            try {
              await fs.access(localBatesPath);
              filePath = localBatesPath;
            } catch {
              throw new Error('File not found on disk (tried both organized and local paths)');
            }
          } else {
            throw new Error('File not found on disk');
          }
        }
        
        // Read file and convert to base64
        const fileBuffer = await fs.readFile(filePath);
        const base64 = fileBuffer.toString('base64');
        
        return {
          filename: path.basename(filePath),
          mimeType: 'application/pdf',
          data: base64,
        };
      }),
    
    downloadBulk: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('ids' in val) || !('type' in val)) {
          throw new Error('Invalid input: expected object with ids array and type');
        }
        return val as { ids: number[]; type: 'original' | 'bates' | 'both' };
      })
      .query(async ({ input }) => {
        const { getDocumentById } = await import("./db");
        const fs = await import('fs/promises');
        const path = await import('path');
        const archiver = await import('archiver');
        const { Readable } = await import('stream');
        
        // Create a buffer to store the ZIP
        const chunks: Buffer[] = [];
        
        // Create ZIP archive
        const archive = archiver.default('zip', {
          zlib: { level: 9 } // Maximum compression
        });
        
        // Collect data chunks
        archive.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });
        
        // Wait for archive to finish
        const archivePromise = new Promise<Buffer>((resolve, reject) => {
          archive.on('end', () => {
            resolve(Buffer.concat(chunks));
          });
          archive.on('error', reject);
        });
        
        // Add files to archive
        for (const id of input.ids) {
          const document = await getDocumentById(id);
          if (!document) continue;
          
          // Add original file if requested
          if ((input.type === 'original' || input.type === 'both') && document.originalPath) {
            try {
              await fs.access(document.originalPath);
              const fileBuffer = await fs.readFile(document.originalPath);
              const filename = path.basename(document.originalPath);
              archive.append(fileBuffer, { name: `Original/${filename}` });
            } catch (error) {
              console.error(`Failed to add original file ${document.originalPath}:`, error);
            }
          }
          
          // Add Bates-labeled file if requested
          if ((input.type === 'bates' || input.type === 'both') && document.batesLabeledPath) {
            try {
              await fs.access(document.batesLabeledPath);
              const fileBuffer = await fs.readFile(document.batesLabeledPath);
              const filename = path.basename(document.batesLabeledPath);
              archive.append(fileBuffer, { name: `Bates_Labeled/${filename}` });
            } catch (error) {
              console.error(`Failed to add Bates file ${document.batesLabeledPath}:`, error);
            }
          }
        }
        
        // Finalize the archive
        await archive.finalize();
        
        // Wait for archive to complete
        const zipBuffer = await archivePromise;
        
        return {
          filename: `documents_${new Date().toISOString().split('T')[0]}.zip`,
          mimeType: 'application/zip',
          data: zipBuffer.toString('base64'),
        };
      }),
  }),
  
  categories: router({
    list: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val)) {
          throw new Error('Invalid input: expected object with caseId');
        }
        return val as { caseId: number };
      })
      .query(async ({ input }) => {
        const { getCategoriesForCase } = await import("./db");
        return await getCategoriesForCase(input.caseId);
      }),
    
    create: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          caseId: number;
          categoryNumber: string;
          categoryName: string;
        };
      })
      .mutation(async ({ input }) => {
        const { createDocumentCategory } = await import("./db");
        return await createDocumentCategory({
          caseId: input.caseId,
          categoryNumber: input.categoryNumber,
          categoryName: input.categoryName,
          isDefault: 0,
          isApproved: 1,
        });
      }),
  }),
  
  users: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      // Only admins can list users
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      const { getAllUsers } = await import("./db");
      return await getAllUsers();
    }),
    
    updateRole: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val) || !('role' in val)) {
          throw new Error('Invalid input: expected object with id and role');
        }
        return val as { id: number; role: 'admin' | 'user' };
      })
      .mutation(async ({ ctx, input }) => {
        // Only admins can update roles
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        // Prevent changing owner's role
        const { ENV } = await import('./_core/env');
        const { getUserById } = await import("./db");
        const targetUser = await getUserById(input.id);
        if (targetUser?.openId === ENV.ownerOpenId) {
          throw new Error('Cannot change owner role');
        }
        const { updateUserRole } = await import("./db");
        await updateUserRole(input.id, input.role);
        return { success: true };
      }),
    
    bulkUpdateRole: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('userIds' in val) || !('role' in val)) {
          throw new Error('Invalid input: expected object with userIds array and role');
        }
        return val as { userIds: number[]; role: 'admin' | 'user' };
      })
      .mutation(async ({ ctx, input }) => {
        // Only admins can update roles
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        
        const { ENV } = await import('./_core/env');
        const { getUserById, updateUserRole, createRoleChangeAudit } = await import("./db");
        
        // Collect old roles before updating
        const affectedUsers: { id: number; oldRole: string }[] = [];
        
        // Process each user and track results
        const results = [];
        
        for (const userId of input.userIds) {
          try {
            // Prevent changing current user's role
            if (userId === ctx.user.id) {
              results.push({ userId, success: false, error: 'Cannot change your own role' });
              continue;
            }
            
            // Prevent changing owner's role
            const targetUser = await getUserById(userId);
            if (targetUser?.openId === ENV.ownerOpenId) {
              results.push({ userId, success: false, error: 'Cannot change owner role' });
              continue;
            }
            
            // Store old role
            if (targetUser) {
              affectedUsers.push({ id: userId, oldRole: targetUser.role });
            }
            
            // Update the role
            await updateUserRole(userId, input.role);
            results.push({ userId, success: true });
          } catch (error: any) {
            results.push({ userId, success: false, error: error.message });
          }
        }
        
        // Create audit log entry for successful updates
        const successfulUpdates = affectedUsers.filter(u => 
          results.find(r => r.userId === u.id && r.success)
        );
        
        if (successfulUpdates.length > 0) {
          await createRoleChangeAudit({
            performedBy: ctx.user.id,
            actionType: 'bulk_role_change',
            affectedUserIds: JSON.stringify(successfulUpdates.map(u => u.id)),
            oldRoles: JSON.stringify(successfulUpdates.map(u => u.oldRole)),
            newRole: input.role,
            userCount: successfulUpdates.length,
          });
        }
        
        return results;
      }),
    
    delete: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as { id: number };
      })
      .mutation(async ({ ctx, input }) => {
        // Only admins can delete users
        if (ctx.user.role !== 'admin') {
          throw new Error('Unauthorized: Admin access required');
        }
        // Prevent deleting self
        if (input.id === ctx.user.id) {
          throw new Error('Cannot delete your own account');
        }
        // Prevent deleting owner
        const { ENV } = await import('./_core/env');
        const { getUserById } = await import("./db");
        const targetUser = await getUserById(input.id);
        
        if (!targetUser) {
          throw new Error('User not found');
        }
        
        // Check if target user is the owner by comparing openId
        if (targetUser.openId && ENV.ownerOpenId && targetUser.openId === ENV.ownerOpenId) {
          throw new Error('Cannot delete owner account');
        }
        const { deleteUser } = await import("./db");
        await deleteUser(input.id);
        return { success: true };
      }),
  }),
  
  providers: router({
    list: protectedProcedure.query(async () => {
      const { getAllProviders } = await import("./db");
      return await getAllProviders();
    }),
    
    getById: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as { id: number };
      })
      .query(async ({ input }) => {
        const { getProviderById } = await import("./db");
        return await getProviderById(input.id);
      }),
    
    create: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null) {
          throw new Error('Invalid input');
        }
        return val as {
          name: string;
          providerType: 'hospital' | 'insurance' | 'employer' | 'attorney' | 'other';
          address?: string;
          contactInfo?: string;
          notes?: string;
        };
      })
      .mutation(async ({ input }) => {
        const { createProvider } = await import("./db");
        return await createProvider(input);
      }),
    
    update: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as {
          id: number;
          name?: string;
          providerType?: 'hospital' | 'insurance' | 'employer' | 'attorney' | 'other';
          address?: string;
          contactInfo?: string;
          notes?: string;
        };
      })
      .mutation(async ({ input }) => {
        const { updateProvider } = await import("./db");
        const { id, ...updates } = input;
        return await updateProvider(id, updates);
      }),
    
    delete: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('id' in val)) {
          throw new Error('Invalid input: expected object with id');
        }
        return val as { id: number };
      })
      .mutation(async ({ input }) => {
        const { deleteProvider } = await import("./db");
        await deleteProvider(input.id);
        return { success: true };
      }),
    
    // AI-suggested providers endpoints
    getSuggestions: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('caseId' in val)) {
          throw new Error('Invalid input: expected object with caseId');
        }
        return val as { caseId: number };
      })
      .query(async ({ input }) => {
        const { getSuggestedProvidersByCase } = await import("./db");
        return await getSuggestedProvidersByCase(input.caseId);
      }),
    
    acceptSuggestion: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('suggestionId' in val)) {
          throw new Error('Invalid input: expected object with suggestionId');
        }
        return val as { suggestionId: number };
      })
      .mutation(async ({ input, ctx }) => {
        const { acceptSuggestedProvider } = await import("./db");
        return await acceptSuggestedProvider(input.suggestionId, ctx.user.id);
      }),
    
    rejectSuggestion: protectedProcedure
      .input((val: unknown) => {
        if (typeof val !== 'object' || val === null || !('suggestionId' in val)) {
          throw new Error('Invalid input: expected object with suggestionId');
        }
        return val as { suggestionId: number };
      })
      .mutation(async ({ input, ctx }) => {
        const { rejectSuggestedProvider } = await import("./db");
        return await rejectSuggestedProvider(input.suggestionId, ctx.user.id);
      }),
  }),
  
  auditLogs: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      // Only admins can view audit logs
      if (ctx.user.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }
      const { getAllRoleChangeAudits, getUserById } = await import("./db");
      const audits = await getAllRoleChangeAudits();
      
      // Enrich audit logs with administrator names
      const enrichedAudits = await Promise.all(
        audits.map(async (audit) => {
          const admin = await getUserById(audit.performedBy);
          return {
            ...audit,
            adminName: admin?.name || 'Unknown',
            adminEmail: admin?.email || '',
          };
        })
      );
      
      return enrichedAudits;
    }),
  }),
});

export type AppRouter = typeof appRouter;
