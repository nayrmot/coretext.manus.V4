import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserLastSignedIn(openId: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update user: database not available");
    return;
  }

  try {
    await db.update(users)
      .set({ lastSignedIn: new Date() })
      .where(eq(users.openId, openId));
  } catch (error) {
    console.error("[Database] Failed to update user lastSignedIn:", error);
    throw error;
  }
}

// CoreText Database Helpers

import { cases, caseAssignments, documentCategories, documents, systemSettings, processingQueue, settings, InsertCase, InsertCaseAssignment, InsertDocumentCategory, InsertDocument, InsertSystemSetting, InsertProcessingQueue, InsertSetting } from "../drizzle/schema";
import { and, desc } from "drizzle-orm";

/**
 * Case Management
 */
export async function createCase(caseData: InsertCase) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(cases).values(caseData);
  return result;
}

export async function getCaseById(caseId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(cases).where(eq(cases.id, caseId)).limit(1);
  return result[0] || null;
}

export async function getCasesForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Get cases where user is assigned
  const result = await db
    .select({
      case: cases,
      assignment: caseAssignments,
    })
    .from(cases)
    .leftJoin(caseAssignments, eq(cases.id, caseAssignments.caseId))
    .where(eq(caseAssignments.userId, userId))
    .orderBy(desc(cases.updatedAt));
  
  return result.map(r => ({ ...r.case, userRole: r.assignment?.role }));
}

export async function getAllCases() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(cases).orderBy(desc(cases.updatedAt));
}

export async function updateCase(caseId: number, updates: Partial<InsertCase>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(cases).set(updates).where(eq(cases.id, caseId));
}

/**
 * Case Assignments
 */
export async function assignUserToCase(assignment: InsertCaseAssignment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(caseAssignments).values(assignment);
}

export async function getUsersForCase(caseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select({
      user: users,
      assignment: caseAssignments,
    })
    .from(caseAssignments)
    .leftJoin(users, eq(caseAssignments.userId, users.id))
    .where(eq(caseAssignments.caseId, caseId));
  
  return result.map(r => ({ ...r.user, caseRole: r.assignment.role }));
}

/**
 * Document Categories
 */
export async function createDocumentCategory(category: InsertDocumentCategory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(documentCategories).values(category);
  return result;
}

export async function getCategoriesForCase(caseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(documentCategories)
    .where(eq(documentCategories.caseId, caseId))
    .orderBy(documentCategories.categoryNumber);
}

export async function initializeDefaultCategories(caseId: number) {
  const defaultCategories = [
    { categoryNumber: "01", categoryName: "Medical Records" },
    { categoryNumber: "02", categoryName: "Medical Bills" },
    { categoryNumber: "03", categoryName: "Legal Pleadings" },
    { categoryNumber: "04", categoryName: "Correspondence" },
    { categoryNumber: "05", categoryName: "Discovery Documents" },
    { categoryNumber: "06", categoryName: "Expert Reports" },
    { categoryNumber: "07", categoryName: "Photographs" },
  ];
  
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  for (const cat of defaultCategories) {
    await db.insert(documentCategories).values({
      caseId,
      ...cat,
      isDefault: 1,
      isApproved: 1,
    });
  }
}

/**
 * Documents
 */
export async function createDocument(doc: InsertDocument) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(documents).values(doc);
  return result;
}

export async function getDocumentsForCase(caseId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      document: documents,
      category: documentCategories,
    })
    .from(documents)
    .leftJoin(documentCategories, eq(documents.categoryId, documentCategories.id))
    .where(eq(documents.caseId, caseId))
    .orderBy(desc(documents.createdAt));
}

export async function searchDocuments(caseId: number, searchTerm: string) {
  const db = await getDb();
  if (!db) return [];
  
  // Simple text search - can be enhanced with full-text search later
  return await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.caseId, caseId),
        // Add text search condition here
      )
    );
}

/**
 * System Settings
 */
export async function getSystemSetting(key: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.settingKey, key))
    .limit(1);
  
  return result[0] || null;
}

export async function setSystemSetting(key: string, value: string, isEncrypted: boolean = false, userId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if setting exists
  const existing = await getSystemSetting(key);
  
  if (existing) {
    await db
      .update(systemSettings)
      .set({ settingValue: value, isEncrypted: isEncrypted ? 1 : 0, updatedBy: userId })
      .where(eq(systemSettings.settingKey, key));
  } else {
    await db.insert(systemSettings).values({
      settingKey: key,
      settingValue: value,
      isEncrypted: isEncrypted ? 1 : 0,
      updatedBy: userId,
    });
  }
}

/**
 * Processing Queue
 */
export async function addToProcessingQueue(item: InsertProcessingQueue) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(processingQueue).values(item);
  return result;
}

export async function getProcessingQueueItems(status?: string) {
  const db = await getDb();
  if (!db) return [];
  
  if (status) {
    return await db
      .select()
      .from(processingQueue)
      .where(eq(processingQueue.status, status as any))
      .orderBy(processingQueue.createdAt);
  }
  
  return await db
    .select()
    .from(processingQueue)
    .orderBy(processingQueue.createdAt);
}

export async function updateProcessingQueueItem(id: number, updates: Partial<InsertProcessingQueue>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(processingQueue).set(updates).where(eq(processingQueue.id, id));
}

/**
 * Settings Management
 */
export async function getSetting(key: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(settings).where(eq(settings.settingKey, key)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllSettings() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(settings);
}

export async function setSetting(key: string, value: string, isEncrypted: boolean = false, userId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await getSetting(key);
  
  if (existing) {
    await db.update(settings)
      .set({ 
        settingValue: value, 
        isEncrypted: isEncrypted ? 1 : 0,
        updatedBy: userId,
        updatedAt: new Date()
      })
      .where(eq(settings.settingKey, key));
  } else {
    await db.insert(settings).values({
      settingKey: key,
      settingValue: value,
      isEncrypted: isEncrypted ? 1 : 0,
      updatedBy: userId
    });
  }
}

/**
 * Get a document by ID
 */
export async function getDocumentById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const results = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);
  
  return results.length > 0 ? results[0] : null;
}

/**
 * Delete a document by ID
 */
export async function deleteDocument(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(documents).where(eq(documents.id, id));
}

/**
 * User Management
 */
export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(users).orderBy(desc(users.lastSignedIn));
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateUserRole(id: number, role: 'admin' | 'user') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, id));
}

export async function updateUserProfile(id: number, updates: { name?: string; email?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  
  if (updates.name !== undefined) {
    updateData.name = updates.name;
  }
  if (updates.email !== undefined) {
    updateData.email = updates.email;
  }
  
  await db.update(users).set(updateData).where(eq(users.id, id));
}

export async function deleteUser(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(users).where(eq(users.id, id));
}

/**
 * Audit Log Management
 */
import { roleChangeAudits, InsertRoleChangeAudit } from "../drizzle/schema";

export async function createRoleChangeAudit(audit: InsertRoleChangeAudit) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(roleChangeAudits).values(audit);
}

export async function getAllRoleChangeAudits() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(roleChangeAudits).orderBy(desc(roleChangeAudits.performedAt));
}

export async function getRoleChangeAuditsByAdmin(adminId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(roleChangeAudits)
    .where(eq(roleChangeAudits.performedBy, adminId))
    .orderBy(desc(roleChangeAudits.performedAt));
}


// Provider management functions
import { providers, InsertProvider, Provider } from "../drizzle/schema";

export async function getAllProviders(): Promise<Provider[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get providers: database not available");
    return [];
  }
  
  const result = await db.select().from(providers);
  return result;
}

export async function getProviderById(id: number): Promise<Provider | undefined> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get provider: database not available");
    return undefined;
  }
  
  const result = await db.select().from(providers).where(eq(providers.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createProvider(provider: InsertProvider): Promise<Provider> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  
  const result = await db.insert(providers).values(provider);
  const insertId = Number(result[0].insertId);
  
  const newProvider = await getProviderById(insertId);
  if (!newProvider) {
    throw new Error("Failed to retrieve created provider");
  }
  
  return newProvider;
}

export async function updateProvider(id: number, updates: Partial<InsertProvider>): Promise<Provider> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  
  await db.update(providers).set(updates).where(eq(providers.id, id));
  
  const updated = await getProviderById(id);
  if (!updated) {
    throw new Error("Provider not found after update");
  }
  
  return updated;
}

export async function deleteProvider(id: number): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  
  await db.delete(providers).where(eq(providers.id, id));
}

// Suggested providers management functions
import { suggestedProviders, SuggestedProvider, InsertSuggestedProvider } from "../drizzle/schema";

export async function getSuggestedProvidersByCase(caseId: number): Promise<SuggestedProvider[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get suggested providers: database not available");
    return [];
  }
  
  // Get pending suggestions for this case, ordered by confidence (highest first)
  const result = await db
    .select()
    .from(suggestedProviders)
    .where(eq(suggestedProviders.caseId, caseId))
    .orderBy(suggestedProviders.confidence);
  
  return result;
}

export async function acceptSuggestedProvider(suggestionId: number, userId: number): Promise<{ success: true; providerId: number }> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  
  // Get the suggestion
  const suggestions = await db
    .select()
    .from(suggestedProviders)
    .where(eq(suggestedProviders.id, suggestionId))
    .limit(1);
  
  if (suggestions.length === 0) {
    throw new Error("Suggestion not found");
  }
  
  const suggestion = suggestions[0];
  
  if (suggestion.status !== 'pending') {
    throw new Error("Suggestion has already been reviewed");
  }
  
  // Create provider from suggestion
  const providerResult = await db.insert(providers).values({
    name: suggestion.providerName,
    providerType: suggestion.providerType,
    address: suggestion.contactInfo || null,
    contactInfo: suggestion.contactInfo || null,
    notes: suggestion.specialty 
      ? `Specialty: ${suggestion.specialty}${suggestion.npiNumber ? ` | NPI: ${suggestion.npiNumber}` : ''}`
      : suggestion.npiNumber 
        ? `NPI: ${suggestion.npiNumber}`
        : null,
  });
  
  const providerId = Number(providerResult[0].insertId);
  
  // Update suggestion status
  await db
    .update(suggestedProviders)
    .set({
      status: 'accepted',
      acceptedProviderId: providerId,
      reviewedBy: userId,
      reviewedAt: new Date(),
    })
    .where(eq(suggestedProviders.id, suggestionId));
  
  return { success: true, providerId };
}

export async function rejectSuggestedProvider(suggestionId: number, userId: number): Promise<{ success: true }> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  
  // Update suggestion status
  await db
    .update(suggestedProviders)
    .set({
      status: 'rejected',
      reviewedBy: userId,
      reviewedAt: new Date(),
    })
    .where(eq(suggestedProviders.id, suggestionId));
  
  return { success: true };
}
