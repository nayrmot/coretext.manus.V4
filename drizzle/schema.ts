import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, tinyint, float } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// CoreText-specific tables

/**
 * Cases/Clients table - represents individual legal cases
 */
export const cases = mysqlTable("cases", {
  id: int("id").autoincrement().primaryKey(),
  /** Client name in format: 'Last Name, First Name' or 'Estate of First Name Last Name' */
  clientName: varchar("clientName", { length: 255 }).notNull(),
  /** First name of the client */
  firstName: varchar("firstName", { length: 128 }).notNull(),
  /** Last name of the client */
  lastName: varchar("lastName", { length: 128 }).notNull(),
  /** Whether this is an estate case (0 = false, 1 = true) */
  isEstate: int("isEstate").default(0).notNull(),
  /** Case/matter number or identifier */
  caseNumber: varchar("caseNumber", { length: 128 }),
  /** Bates numbering prefix for this case */
  batesPrefix: varchar("batesPrefix", { length: 32 }).notNull(),
  /** Current Bates number counter */
  currentBatesNumber: int("currentBatesNumber").default(1).notNull(),
  /** Path to case folder on Google Drive */
  driveFolderPath: text("driveFolderPath"),
  /** Google Drive folder ID */
  driveFolderId: varchar("driveFolderId", { length: 128 }),
  /** Base path for Z: drive file organization (e.g., Z:\Shared drives\Clients) */
  zDriveBasePath: text("zDriveBasePath"),
  /** Status of the case */
  status: mysqlEnum("status", ["active", "archived", "closed"]).default("active").notNull(),
  /** User who created this case */
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Case = typeof cases.$inferSelect;
export type InsertCase = typeof cases.$inferInsert;

/**
 * Case assignments - which users have access to which cases
 */
export const caseAssignments = mysqlTable("caseAssignments", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  userId: int("userId").notNull(),
  /** Role for this specific case assignment */
  role: mysqlEnum("role", ["lead_attorney", "attorney", "paralegal"]).notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
});

export type CaseAssignment = typeof caseAssignments.$inferSelect;
export type InsertCaseAssignment = typeof caseAssignments.$inferInsert;

/**
 * Document categories per case
 */
export const documentCategories = mysqlTable("documentCategories", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  /** Category number (01, 02, 03, etc.) */
  categoryNumber: varchar("categoryNumber", { length: 10 }).notNull(),
  /** Category name (e.g., 'Medical Records') */
  categoryName: varchar("categoryName", { length: 255 }).notNull(),
  /** Whether this is a default category or custom (0 = false, 1 = true) */
  isDefault: int("isDefault").default(0).notNull(),
  /** Whether this category was approved by user (0 = false, 1 = true) */
  isApproved: int("isApproved").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DocumentCategory = typeof documentCategories.$inferSelect;
export type InsertDocumentCategory = typeof documentCategories.$inferInsert;

/**
 * Documents table - tracks all processed documents
 */
export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  categoryId: int("categoryId").notNull(),
  /** Original filename */
  filename: varchar("filename", { length: 255 }).notNull(),
  /** Path to original file */
  originalPath: text("originalPath").notNull(),
  /** Path to Bates labeled file */
  batesLabeledPath: text("batesLabeledPath"),
  /** Google Drive file ID for original file */
  googleDriveOriginalId: varchar("googleDriveOriginalId", { length: 128 }),
  /** Google Drive file ID for Bates labeled file */
  googleDriveBatesId: varchar("googleDriveBatesId", { length: 128 }),
  /** Starting Bates number */
  batesStart: varchar("batesStart", { length: 64 }),
  /** Ending Bates number (for multi-page docs) */
  batesEnd: varchar("batesEnd", { length: 64 }),
  /** Number of pages */
  pageCount: int("pageCount").default(1).notNull(),
  /** MIME type */
  mimeType: varchar("mimeType", { length: 128 }),
  /** File size in bytes */
  fileSize: int("fileSize"),
  /** Source of document (email, upload, etc.) */
  source: mysqlEnum("source", ["email", "manual_upload", "drive_sync"]).notNull(),
  /** Gmail message ID if from email */
  gmailMessageId: varchar("gmailMessageId", { length: 128 }),
  /** Extracted text content (for search) */
  extractedText: text("extractedText"),
  /** User who processed/uploaded this document */
  processedBy: int("processedBy"),
  processedAt: timestamp("processedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  
  // Multi-version tracking fields
  /** Provider ID (hospital, insurance, etc.) */
  providerId: int("providerId"),
  /** Document group ID - links versions of the same logical document */
  documentGroupId: varchar("documentGroupId", { length: 100 }),
  /** Version number (1, 2, 3...) */
  versionNumber: int("versionNumber").default(1).notNull(),
  /** Who obtained this document */
  obtainedBy: mysqlEnum("obtainedBy", ["plaintiff", "defendant", "direct", "third_party"]),
  /** When the document was obtained */
  obtainedDate: timestamp("obtainedDate"),
  /** When the document was produced in discovery */
  producedDate: timestamp("producedDate"),
  /** Source label type (bates, mrn, claim, etc.) */
  sourceType: varchar("sourceType", { length: 50 }),
  /** Source label value (e.g., 'DEF-00001', 'MRN-123456') */
  sourceLabel: varchar("sourceLabel", { length: 200 }),
  /** Production set name */
  productionSet: varchar("productionSet", { length: 255 }),
  /** Whether this is a duplicate of another version */
  isDuplicate: int("isDuplicate").default(0).notNull(),
  /** ID of the primary version if this is a duplicate */
  primaryVersionId: int("primaryVersionId"),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

/**
 * System settings - stores API keys and configuration
 */
export const systemSettings = mysqlTable("systemSettings", {
  id: int("id").autoincrement().primaryKey(),
  /** Setting key */
  settingKey: varchar("settingKey", { length: 128 }).notNull().unique(),
  /** Setting value (encrypted for sensitive data) */
  settingValue: text("settingValue"),
  /** Whether this setting is encrypted (0 = false, 1 = true) */
  isEncrypted: int("isEncrypted").default(0).notNull(),
  updatedBy: int("updatedBy"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = typeof systemSettings.$inferInsert;

/**
 * Processing queue - tracks documents being processed
 */
export const processingQueue = mysqlTable("processingQueue", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  /** Original filename */
  filename: varchar("filename", { length: 255 }).notNull(),
  /** Temporary file path */
  tempPath: text("tempPath").notNull(),
  /** Source of document */
  source: mysqlEnum("source", ["email", "manual_upload", "drive_sync"]).notNull(),
  /** Gmail message ID if from email */
  gmailMessageId: varchar("gmailMessageId", { length: 128 }),
  /** Processing status */
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed", "awaiting_approval"]).default("pending").notNull(),
  /** Suggested category from AI */
  suggestedCategory: varchar("suggestedCategory", { length: 255 }),
  /** Error message if failed */
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProcessingQueueItem = typeof processingQueue.$inferSelect;
export type InsertProcessingQueue = typeof processingQueue.$inferInsert;

/**
 * System settings table for storing configuration
 */
export const settings = mysqlTable("settings", {
  id: int("id").autoincrement().primaryKey(),
  settingKey: varchar("setting_key", { length: 100 }).notNull().unique(),
  settingValue: text("setting_value"),
  isEncrypted: tinyint("is_encrypted").default(0).notNull(),
  updatedBy: int("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;

/**
 * Role change audit log - tracks all bulk role assignments
 */
export const roleChangeAudits = mysqlTable("roleChangeAudits", {
  id: int("id").autoincrement().primaryKey(),
  /** Administrator who performed the bulk role change */
  performedBy: int("performedBy").notNull(),
  /** Action type */
  actionType: varchar("actionType", { length: 64 }).default("bulk_role_change").notNull(),
  /** JSON array of affected user IDs */
  affectedUserIds: text("affectedUserIds").notNull(),
  /** JSON array of old roles (parallel to affectedUserIds) */
  oldRoles: text("oldRoles").notNull(),
  /** New role assigned to all users */
  newRole: mysqlEnum("newRole", ["user", "admin"]).notNull(),
  /** Number of users affected */
  userCount: int("userCount").notNull(),
  /** Timestamp when action was performed */
  performedAt: timestamp("performedAt").defaultNow().notNull(),
});

export type RoleChangeAudit = typeof roleChangeAudits.$inferSelect;
export type InsertRoleChangeAudit = typeof roleChangeAudits.$inferInsert;

/**
 * Providers table - tracks medical providers, insurance companies, employers, etc.
 */
export const providers = mysqlTable("providers", {
  id: int("id").autoincrement().primaryKey(),
  /** Provider name (e.g., 'Cleveland Clinic', 'Allstate Insurance') */
  name: varchar("name", { length: 200 }).notNull(),
  /** Type of provider */
  providerType: mysqlEnum("providerType", ["hospital", "insurance", "employer", "attorney", "other"]).notNull(),
  /** Full address */
  address: text("address"),
  /** Contact information (phone, email, etc.) */
  contactInfo: text("contactInfo"),
  /** Additional notes */
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Provider = typeof providers.$inferSelect;
export type InsertProvider = typeof providers.$inferInsert;

/**
 * Custom subfolders table - tracks user-created subfolders within case folders
 */
export const customSubfolders = mysqlTable("customSubfolders", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  /** Parent folder path (e.g., 'Trial', 'Communications') */
  parentFolder: varchar("parentFolder", { length: 255 }).notNull(),
  /** Subfolder name */
  folderName: varchar("folderName", { length: 255 }).notNull(),
  /** Full folder path relative to case root */
  folderPath: text("folderPath").notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CustomSubfolder = typeof customSubfolders.$inferSelect;
export type InsertCustomSubfolder = typeof customSubfolders.$inferInsert;

/**
 * Suggested providers table - AI-extracted provider mentions from documents
 * Users can review and accept/reject these suggestions
 */
export const suggestedProviders = mysqlTable("suggestedProviders", {
  id: int("id").autoincrement().primaryKey(),
  /** Case this suggestion belongs to */
  caseId: int("caseId").notNull(),
  /** Document where provider was mentioned */
  documentId: int("documentId").notNull(),
  /** Provider name extracted by AI (e.g., 'Dr. Michael Chen', 'Cleveland Clinic Imaging') */
  providerName: varchar("providerName", { length: 200 }).notNull(),
  /** Type of provider (AI-determined) */
  providerType: mysqlEnum("providerType", ["hospital", "insurance", "employer", "attorney", "other"]).notNull(),
  /** Medical specialty if applicable (e.g., 'Orthopedic Surgery', 'Physical Therapy') */
  specialty: varchar("specialty", { length: 200 }),
  /** National Provider Identifier if found */
  npiNumber: varchar("npiNumber", { length: 20 }),
  /** Contact information extracted from document */
  contactInfo: text("contactInfo"),
  /** AI confidence score (0.0 to 1.0) */
  confidence: float("confidence").notNull(),
  /** Status of this suggestion */
  status: mysqlEnum("status", ["pending", "accepted", "rejected"]).default("pending").notNull(),
  /** If accepted, the ID of the created provider */
  acceptedProviderId: int("acceptedProviderId"),
  /** User who accepted/rejected this suggestion */
  reviewedBy: int("reviewedBy"),
  /** When the suggestion was reviewed */
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SuggestedProvider = typeof suggestedProviders.$inferSelect;
export type InsertSuggestedProvider = typeof suggestedProviders.$inferInsert;
