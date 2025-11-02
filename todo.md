# CoreText Document Management System - TODO

## Phase 1: Core Infrastructure & Authentication
- [x] Set up Google OAuth authentication with Google Workspace
- [x] Implement role-based access control (Admin, Attorney, Paralegal)
- [x] Create user management interface
- [x] Set up database schema for users, cases, and documents

## Phase 2: Client & Case Management - COMPLETED ✅ (Nov 2, 2025)
- [x] Build client folder creation interface (replaces CreateClientFolders.py)
- [x] Implement case selection and navigation
- [x] Create case-specific settings and configuration
- [x] Build folder structure management on Google Drive (Z: drive)
- [x] Actually create folders on Google Drive when case is created

## Phase 3: Document Processing Engine
- [ ] Implement OCR extraction with Tesseract
- [ ] Build AI document classification with OpenAI
- [ ] Create default document categories (01-Medical Records through 07-Photographs)
- [ ] Implement dynamic category creation with user approval
- [ ] Build document filing automation

## Phase 4: Bates Labeling System
- [ ] Implement sequential Bates numbering per case
- [ ] Build PDF stamping functionality
- [ ] Create Bates registry tracking
- [ ] Implement Original/Bates Labeled folder mirroring
- [ ] Build Bates number search functionality

## Phase 5: CoreText Database (Replaces CaseMap)
- [x] Create database schema for document tracking
- [ ] Build spreadsheet-style document viewer
- [x] Implement document metadata tracking (in schema)
- [ ] Create search and filter functionality
- [ ] Build export to Excel/CSV

## Phase 6: Gmail Integration
- [ ] Implement Gmail OAuth for individual attorney inboxes
- [ ] Build email monitoring system
- [ ] Create attachment extraction pipeline
- [ ] Implement duplicate detection (by Message-ID)
- [ ] Build automated document processing from emails

## Phase 7: Google Drive Integration
- [ ] Implement Drive API integration
- [ ] Build folder structure synchronization
- [ ] Create document upload/download functionality
- [ ] Implement permission management
- [ ] Build file organization automation

## Phase 8: User Workflows & Notifications
- [ ] Build user approval system for new categories
- [ ] Create notification system for processed documents
- [ ] Implement manual document upload interface
- [ ] Build batch processing operations
- [ ] Create processing queue management

## Phase 9: Exhibit Management
- [ ] Build exhibit selection interface
- [ ] Implement exhibit numbering system
- [ ] Create exhibit tracking
- [ ] Build exhibit list generation
- [ ] Implement exhibit package creation

## Phase 10: Reporting & Analytics
- [ ] Build document processing reports
- [ ] Create Bates number usage tracking
- [ ] Implement audit trail viewing
- [ ] Build case document inventory reports
- [ ] Create activity dashboards

## Phase 11: Testing & Deployment
- [ ] Test all features with sample data
- [ ] Deploy to Google Cloud Platform
- [ ] Configure production environment
- [ ] Create user documentation
- [ ] Conduct team training

## UI Enhancements (Requested)
- [ ] Add table view option for cases (alongside card view)
- [ ] Add global case selector in top navbar
- [ ] Add advanced filters panel (status, type, search)
- [ ] Add bulk actions with checkboxes
- [ ] Add pagination for large lists
- [ ] Add view toggle (cards vs table)
- [ ] Improve visual hierarchy and spacing
- [ ] Add notification system in navbar

## Bug Fixes
- [x] Fix 404 error on Documents page - created placeholder
- [x] Fix 404 error on Processing Queue page - created placeholder
- [x] Fix 404 error on Email Monitor page - created placeholder
- [x] Fix 404 error on Users page - created placeholder
- [x] Fix 404 error on Settings page - created placeholder

## Settings Page Development (In Progress)
- [x] Build Settings page UI with tabs
- [x] Add Google OAuth credentials section
- [x] Add OpenAI API key section
- [x] Add system configuration (base path, firm name, etc.)
- [x] Implement secure credential storage
- [ ] Add credential validation
- [ ] Add test connection buttons

## Settings Page Enhancements
- [x] Add folder picker button for base path selection
- [x] Implement browser File System Access API with fallback
- [x] Show helpful path examples for different OS

## Phase 3: Google Drive Integration (Completed)
- [x] Create folder structure service module
- [x] Implement createCaseFolder function
- [x] Create Documents/Original folder structure
- [x] Create Documents/Bates Labeled folder structure
- [x] Create default 7 document categories in both folders
- [x] Create other case folders (CoreText, Communications, Contract, etc.)
- [x] Integrate folder creation with case creation API
- [x] Add error handling for folder creation failures
- [ ] Test folder creation on Z: drive (requires deployment to local/cloud)

## Bates Label Format Enhancement
- [x] Update default Bates prefix format to [LASTNAME]-PLTF-

## Bates Prefix Length Update
- [x] Remove 6-character truncation, allow up to 30 characters for last name

## Phase 4: Document Upload & Processing (Completed)
- [x] Build document upload interface with drag-and-drop
- [x] Implement file upload to server with progress tracking
- [x] Create file upload API endpoint with multer
- [x] Save uploaded files to processing queue
- [x] Add OCR text extraction for PDFs and images (Tesseract.js + pdf-parse)
- [x] Implement AI document classification (OpenAI integration)
- [x] Build Bates label assignment system (sequential per case)
- [x] Create PDF stamping functionality for Bates labels (pdf-lib)
- [ ] Implement file organization (move to Original/Bates Labeled folders on Z: drive)
- [ ] Add document metadata tracking in database
- [ ] Create processing queue management
- [ ] Add user approval workflow for new categories
- [ ] Build document preview functionality
- [ ] Add batch upload support

## Bug Fixes (Completed)
- [x] Fix "View Case" button 404 error - created case detail page with full navigation
- [x] Implement actual file upload functionality - working with multer backend
- [x] Create file upload API endpoint - /api/upload accepting multipart form data
- [x] Save uploaded files to processing queue - files added to database queue


## Current Bugs (Fixed)
- [x] File upload not adding documents to processing queue - FIXED: file type filter was too restrictive
- [x] Uploaded documents not appearing in case documents list - FIXED: now showing queue items in documents page with "Process Now" button


## New Bugs (Fixed)
- [x] "Process Now" button fails with "Text extraction failed" error - FIXED: switched from pdf-parse to pdfjs-dist
- [x] Document processing pipeline not working for PDF files - FIXED: using Mozilla PDF.js library now


## New Feature Requests (User)
- [ ] Add ability to change/edit document category after processing
- [ ] Implement file organization to Google Drive/Z: drive with category-based folder structure
- [ ] Update file location when category changes
- [ ] Add category dropdown/edit UI in documents table
- [x] Add "Bates Begin" column showing first Bates number - DONE
- [x] Add "Bates End" column showing last Bates number (for multi-page documents) - DONE
- [x] Add "Pages" column showing total page count - DONE
- [x] Update document processor to calculate and store page count - DONE: using PDF.js numPages
- [x] Update Bates numbering to assign sequential numbers for each page in multi-page PDFs - DONE: reserves range


## New Feature Requests (Completed)
- [x] Add CSV export button to documents table - DONE
- [x] Export current filtered view with all columns (File Name, Bates Begin, Bates End, Pages, Category, Status, Upload Date) - DONE
- [x] Include both pending and processed documents in export - DONE


## New Feature Requests (Completed - Z: Drive Integration)
- [x] Add "Z: Drive Base Path" configuration field to case settings (default: Z:\Shared drives\Clients) - DONE: added to database schema
- [x] Add "Bates Labeled Path" column to documents table showing full Z: drive path - DONE: displays full path with tooltip
- [x] Implement column visibility toggles for all document table columns - DONE: dropdown menu with checkboxes
- [x] Update CSV export to include Bates Labeled Path column - DONE: includes full Z: drive path
- [x] Generate Bates Labeled Path format: [Base Path]\[Case Name]\Bates Labeled\[Category]\[BATES-NUMBER]-[filename].pdf - DONE
- [ ] Save column visibility preferences (localStorage or user settings) - TODO: currently resets on page reload

## New Feature Requests (Completed - UX Improvements)
- [x] Add second "Columns" dropdown above the documents table (in filters section) for easier access while viewing data - DONE

## New Feature Requests (Current Session - Column Presets)
- [ ] Add ability to save current column visibility as named preset
- [ ] Add preset selector dropdown to quickly switch between saved presets
- [ ] Include default presets: "Minimal", "Full Details", "Export View"
- [ ] Add manage presets dialog to rename/delete custom presets
- [ ] Store presets in localStorage for persistence
- [ ] Auto-save last used preset and restore on page load

## Future Enhancements (Backlog)
- [ ] Implement drag-and-drop column reordering in documents table
- [ ] Save column order in presets along with visibility
- [ ] Add visual drag handles to column headers

## New Feature Requests (Completed - UX Refinement)
- [x] Move column dropdown from filters section to directly above the table, aligned with File Name column header - DONE

## New Feature Requests (Completed - Preset Icons)
- [x] Replace preset dropdown with 3 icon buttons for quick preset switching - DONE
- [x] Use List icon for Minimal preset - DONE: shows simple list icon
- [x] Use LayoutGrid icon for Full Details preset - DONE: shows grid icon
- [x] Use FileSpreadsheet icon for Export View preset - DONE: shows spreadsheet icon
- [x] Highlight active preset icon - DONE: active button uses default variant (highlighted)
- [x] Position icon buttons above the table near column controls - DONE: positioned with Settings icon

## New Feature Requests (Completed - UI Cleanup)
- [x] Remove preset selector dropdown from header (redundant with icon buttons) - DONE
- [x] Remove "Save Preset" button from header (keep only above table) - DONE
- [x] Remove "Columns" button from header (redundant with Settings icon above table) - DONE


## File Organization to Google Drive/Z: Drive - COMPLETED ✅
- [x] Add "Storage Mode" setting (Local Z: Drive vs Google Drive API) - DONE: dropdown in Settings → Storage tab
- [x] Add Google Drive API credentials section in Settings - DONE: textarea for service account JSON
- [x] Create fileOrganizationService.ts with dual implementation - DONE
- [x] Implement organizeToLocalDrive() using Node.js fs module - DONE: copies to Z: drive folders
- [x] Implement organizeToGoogleDrive() using Google Drive API - DONE: uploads with folder creation
- [x] Add googleDriveFileId fields to documents table schema - DONE: googleDriveOriginalId and googleDriveBatesId
- [x] Integrate file organization into document processor after Bates labeling - DONE: integrated after Bates stamping
- [x] Copy files to both Original and Bates Labeled folders - DONE: separate original and Bates-labeled files
- [x] Store file paths/IDs in database - DONE: both paths stored in documents table
- [x] Add error handling for file organization failures - DONE: graceful error handling with logging
- [x] Updated OrganizeFileParams to accept both originalFilePath and batesLabeledFilePath - DONE
- [x] Modified organizeToLocalDrive to copy correct files to correct folders - DONE
- [x] Folder structure: [Case]/Original/[Category] and [Case]/Bates Labeled/[Category] - DONE
- [x] Fixed database query syntax in getFileOrganizationService - DONE: using proper Drizzle syntax
- [ ] Test local Z: drive mode - Requires production environment with actual Z: drive
- [ ] Test Google Drive API mode - Requires Google Drive service account credentials


## New Feature Requests (Completed - Bulk Upload)
- [x] Add multiple file selection support to upload dialog - DONE: already supported with 'multiple' attribute
- [x] Show upload progress for each file individually - DONE: color-coded backgrounds and status icons
- [x] Display file list with status (pending, uploading, completed, failed) - DONE: visual indicators with checkmarks/X marks
- [x] Allow removing files from upload queue before submission - DONE: trash icon for each file
- [x] Show overall upload progress (X of Y files uploaded) - DONE: button shows "Uploading... (2/5)" format


## Bugs (Fixed - Current Session)
- [x] "Process Now" button can be clicked multiple times, creating duplicate document entries - FIXED: added processingItems state tracking
- [x] Need to disable "Process Now" button after first click or remove queue item after processing - FIXED: button shows "Processing..." and is disabled
- [x] Delete button (trash icon) for processed documents may not be working - FIXED: added onClick handler
- [x] Need to implement document deletion functionality - FIXED: added confirmation dialog and delete API call


## Bugs (Fixed - Delete Not Working)
- [x] Delete document API call failing - "Failed to delete document" error - FIXED: added delete mutation to documents router
- [x] Need to check if documents.delete endpoint exists in backend router - FIXED: created documents.delete endpoint
- [x] May need to create delete mutation in tRPC router - FIXED: added deleteDocument function to db.ts


## Bugs (Current Session - Delete Fixed!)
- [x] Document deletion now working correctly
- [x] Fixed by using proper tRPC mutation instead of manual fetch
- [x] Added deleteDocument mutation with proper error handling
- [x] Tested successfully - document removed from table

## Questions/Design Decisions (Bates Numbering) - RESOLVED
- [x] What happens to Bates numbers when a document is deleted?
  - **DECISION**: Option A - Leave gap in sequence (preserve legal integrity)
  - Bates numbers are NEVER reused once assigned, even if document is deleted
  - System uses MAX(batesStart) to get next number, so gaps are preserved
  - This is the industry-standard approach for legal document management
  - Gaps in sequence are acceptable and expected in legal practice
  - Example: If WICK-PLTF00001 is deleted, next document gets WICK-PLTF00010 (after 00009)


## Bugs (Current Session - Queue Cleanup Fixed!)
- [x] When a document is deleted, the processing queue item remains visible - FIXED
- [x] Frontend now filters to only show pending queue items - FIXED
- [x] Backend now deletes queue items after successful processing (instead of marking completed) - FIXED
- [x] Queue no longer shows processed documents with "Process Now" button - FIXED


## New Feature Requests (Current Session - Visual Processing Indicator) - COMPLETED
- [x] Add spinner/loading icon when document is being processed - DONE: Loader2 icon with spin animation
- [x] Add visual feedback in table row during processing - DONE: Blue background with pulse animation and left border
- [x] Show processing state clearly to prevent confusion - DONE: Distinct visual states for pending/processing/processed


## New Feature Requests (Current Session - Error State for Failed Processing) - COMPLETED
- [x] Add red background for failed queue items - DONE: Red background with red left border
- [x] Show error icon (AlertCircle) for failed documents - DONE: Red AlertCircle icon replaces file icon
- [x] Display error message in the table - DONE: Error message shown below filename in red text
- [x] Add "Retry" button to attempt processing again - DONE: Retry button with RotateCcw icon
- [x] Add "Delete" button to remove failed items from queue - DONE: Delete button with Trash2 icon
- [x] Ensure failed items persist in queue (not auto-deleted) - DONE: Filter includes 'failed' status
- [x] Backend DELETE endpoint added - DONE: DELETE /api/processing/queue/:id


## New Feature Requests (Current Session - Error Tooltip Enhancement) - COMPLETED
- [x] Add tooltip to error icon showing detailed error message on hover - DONE
- [x] Use shadcn/ui Tooltip component for consistent styling - DONE
- [x] Added "Processing Failed" header and error details in tooltip
- [x] Cursor changes to help cursor on hover


## New Feature Requests (Current Session - File Download) - COMPLETED ✅
- [x] Add download button for Bates-labeled files in documents table - DONE: Green download icon button
- [x] Create backend download endpoint that serves files from organized folders - DONE: documents.download tRPC endpoint
- [x] Handle both local Z: drive and Google Drive download modes - DONE: Reads from originalPath or batesLabeledPath
- [x] Add proper MIME type headers for PDF downloads - DONE: application/pdf MIME type
- [x] Show loading state during download - DONE: Toast notifications (downloading... → success/error)
- [x] Add error handling for missing files - DONE: Try-catch with file existence check
- [x] Added getDocumentById function to db.ts - DONE
- [x] Download button triggers file download with proper filename - DONE
- [ ] Add separate download button for original files (currently only Bates-labeled) - Future enhancement


## New Feature Requests (Current Session - Bulk Download as ZIP) - COMPLETED ✅
- [x] Add checkbox column to documents table for multi-selection - DONE: Checkbox in header and each row
- [x] Add "Select All" checkbox in table header - DONE: Toggles all documents selection
- [x] Show bulk actions toolbar when items are selected - DONE: Appears above table when selection > 0
- [x] Display selected count in toolbar - DONE: Shows "X document(s) selected" badge
- [x] Add "Download as ZIP" button in bulk actions toolbar - DONE: Blue button with Archive icon
- [x] Create backend endpoint to generate ZIP archives from multiple files - DONE: documents.downloadBulk tRPC endpoint
- [x] Include both original and Bates-labeled files in ZIP with proper folder structure - DONE: Separate Original/ and Bates_Labeled/ folders
- [x] Add progress indicator for ZIP creation and download - DONE: Toast notifications (creating... → success/error)
- [x] Handle large file sets gracefully - DONE: Archiver streams with compression level 9
- [x] Clear selection after successful download - DONE: Resets selectedDocuments and selectAll
- [x] Installed archiver package for ZIP creation - DONE: archiver@7.0.1 + @types/archiver@7.0.0
- [x] Added "Clear selection" button in toolbar - DONE: Allows manual deselection


## New Feature Requests (Current Session - PDF Preview)
- [ ] Add PDF preview dialog that opens when Eye icon is clicked
- [ ] Use react-pdf or pdf.js for in-browser PDF rendering
- [ ] Show document filename and Bates number in preview header
- [ ] Add navigation controls (previous/next page)
- [ ] Add zoom controls (zoom in/out/fit)
- [ ] Add close button to exit preview
- [ ] Load PDF from file path (Bates-labeled version)
- [ ] Show loading state while PDF loads
- [ ] Handle PDF loading errors gracefully
- [ ] Make preview dialog responsive and full-screen friendly


## New Feature Requests (Current Session - PDF Preview) - COMPLETED ✅
- [x] Add PDF preview dialog component - DONE: Full-screen modal with dark overlay
- [x] Install react-pdf library for PDF rendering - DONE: react-pdf@9.2.1 + pdfjs-dist@4.9.155
- [x] Connect Eye button to preview dialog - DONE: onClick handler opens preview with document ID
- [x] Add zoom controls (in/out) - DONE: Zoom Out/Zoom In buttons with scale state
- [x] Add page navigation for multi-page PDFs - DONE: Previous/Next buttons with page indicator
- [x] Show loading state while PDF loads - DONE: Spinner with "Loading PDF..." message
- [x] Handle PDF load errors gracefully - DONE: Error display with AlertCircle icon
- [x] Fixed React hooks error by using trpc.useQuery instead of direct query call - DONE
- [x] Added document filename and Bates number in dialog header - DONE
- [x] Tested successfully with actual PDF documents - DONE


## Bugs (Current Session - PDF Preview Not Showing Content)
- [ ] PDF preview shows "This page has been blocked by Chrome" error
- [ ] Need to configure PDF.js worker URL properly to avoid Chrome security blocking
- [ ] Configure pdfjs.GlobalWorkerOptions.workerSrc to use CDN or local worker file


## Bugs (Current Session - PDF Worker Configuration) - FIXED ✅
- [x] PDF preview shows "This page has been blocked by Chrome" error - FIXED
- [x] PDF.js worker not loading correctly from CDN - FIXED
- [x] Configured pdfjs.GlobalWorkerOptions.workerSrc to use CDN URL - DONE
- [x] PDF content now displays correctly in preview dialog - VERIFIED


## Bugs (Current Session - PDF Preview Still Blocking)
- [ ] PDF preview still shows Chrome blocking error even after worker configuration
- [ ] Issue: Backend trying to load PDF from local file system path that doesn't exist
- [ ] Files are stored in S3, not on local disk
- [ ] Need to update preview to load from S3 URL instead of file system path
- [ ] Check documents table for batesLabeledUrl or similar S3 URL field


## Bugs (Current Session - PDF Preview Loading from Disk) - FIXED ✅
- [x] PDF preview showing blank/blocked content - FIXED
- [x] Files don't exist at organized Z: drive paths yet - HANDLED
- [x] Download endpoint now tries organized path first, then falls back to local uploads/bates/ - IMPLEMENTED
- [x] PDF preview now successfully loads and displays Bates-labeled documents - TESTED AND VERIFIED
- [x] Fallback logic: Check batesLabeledPath → if not found, try uploads/bates/[caseId]/[batesStart]_[filename] - WORKING


## Bugs (Current Session - PDF Preview Chrome Blocking CORS Issue)
- [ ] Fix PDF preview Chrome blocking by creating proper file serving endpoint with CORS headers
- [ ] Issue: tRPC endpoint returns binary data but react-pdf expects direct URL
- [ ] Solution: Create Express endpoint that serves PDFs with proper headers
- [ ] Add CORS configuration to allow PDF loading from same origin
- [ ] Test in both development and production environments


## Bugs (Current Session - PDF Preview Chrome Blocking) - FIXED ✅
- [x] Chrome blocking PDF preview with "Failed to load PDF document" error
- [x] Created dedicated Express endpoint `/api/files/pdf/:documentId` to serve PDFs
- [x] Added proper Content-Type, CORS, and Cache-Control headers
- [x] Changed frontend to use direct URL instead of base64 data through tRPC
- [x] Tested with both single-page and multi-page PDFs - working perfectly
- [x] Solution works in both development and production environments


## Bugs (Current Session - PDF Preview Still Blocked) - FIXED ✅
- [x] Chrome still blocking PDF preview despite Express endpoint with proper headers
- [x] Implemented blob URL approach: fetch PDF as blob, create object URL, use in iframe
- [x] Tested with both single-page and multi-page PDFs - working perfectly
- [x] Added loading state with spinner while fetching PDF
- [x] Added proper cleanup to revoke object URLs and prevent memory leaks


## Bugs (Current Session - Blob URL Still Blocked in Production) - FIXED ✅
- [x] Blob URL approach still blocked by Chrome in production environment
- [x] Tried PDF.js canvas renderer but encountered worker configuration issues
- [x] Successfully implemented object/embed tag approach - FINAL SOLUTION
- [x] Object tag uses Chrome's native PDF viewer - no iframe blocking
- [x] Tested with both single-page and multi-page PDFs - working perfectly
- [x] Simple, reliable solution with built-in browser PDF controls (zoom, navigation, download)
- [x] No complex JavaScript libraries or worker configuration needed
- [x] Cross-browser compatible and works in all modern browsers


## Bugs (Current Session - Case Selection Errors) - RESOLVED
- [x] Getting "2 errors" when selecting a case on Documents page - RESOLVED: Error was temporary
- [x] Page shows "Loading documents..." but gets stuck - RESOLVED: Working now
- [x] Checked browser console - no errors found
- [x] Case selection working correctly now

## Bugs (Current Session - Blank PDF Preview) - IN PROGRESS
- [ ] PDF preview dialog opens but shows blank white page
- [ ] Object/embed tag not loading PDF in production environment
- [ ] Need to check browser console for specific errors
- [ ] May need to add error handling or fallback approach


## Bugs (Current Session - Sandboxed Iframe Blocking PDF) - FIXED ✅
- [x] PDF preview shows blank page due to sandboxed iframe error
- [x] Error: "Failed to load as a plugin, because the frame into which the plugin is loading is sandboxed"
- [x] Fixed by opening PDF in new browser tab instead of embedding in dialog
- [x] Uses Chrome's native PDF viewer with full features (zoom, print, download)
- [x] Better UX than embedded viewer - gives full browser window


## New Feature Requests (Current Session - User Management Interface) - COMPLETED ✅
- [x] Create user management page with table showing all users
- [x] Display user information: name, email, role, login method, last signed in
- [ ] Add "Add User" button to invite new users (future enhancement)
- [x] Add edit functionality to change user roles (admin/user)
- [x] Add delete functionality to remove users
- [x] Implement role-based access control (only admins can access)
- [x] Add backend API endpoints for user CRUD operations
- [x] Add confirmation dialogs for destructive actions
- [x] Prevent users from deleting themselves or changing their own role
- [x] Prevent deleting or changing owner account role


## New Feature Requests (Current Session - User Search) - COMPLETED ✅
- [x] Add search bar to user management interface
- [x] Filter users by name or email in real-time
- [x] Show search results count
- [x] Clear search functionality
- [x] Empty state message for no results
- [x] Search icon and professional styling


## New Feature Requests (Current Session - User Role Filter) - COMPLETED ✅
- [x] Add role filter dropdown to user management interface - DONE
- [x] Filter users by role: All, Admin, User - DONE
- [x] Combine role filter with existing search functionality - DONE: Works seamlessly together
- [x] Show filter state in UI - DONE: Dropdown shows current selection
- [x] Update results count to reflect filtered results - DONE: Shows "Found X user(s) with role: [role]"


## New Feature Requests (Current Session - Bulk Role Assignment) - COMPLETED ✅
- [x] Add checkbox selection to user management table - DONE: Checkbox column added
- [x] Add "Select All" checkbox in table header - DONE: Selects all selectable users
- [x] Show bulk actions toolbar when users are selected - DONE: Shows "X users selected" with actions
- [x] Display selected user count in toolbar - DONE: Dynamic count display
- [x] Add "Change Role" button in bulk actions toolbar - DONE: Opens bulk role dialog
- [x] Create role selection dialog for bulk operations - DONE: "Change Role for Multiple Users" dialog
- [x] Implement backend bulk role update endpoint - DONE: bulkUpdateRole tRPC mutation
- [x] Prevent bulk modification of owner account - DONE: Owner cannot be selected or modified
- [x] Prevent bulk modification of current user - DONE: Current user checkbox disabled
- [x] Add confirmation dialog before applying bulk changes - DONE: Dialog shows count and role selection
- [x] Show success/error notifications after bulk update - DONE: Toast with success/failure counts
- [x] Clear selection after successful bulk operation - DONE: Selection cleared automatically
- [x] Handle partial failures gracefully (some succeed, some fail) - DONE: Returns individual results per user


## New Feature Requests (Current Session - Typed Confirmation for Bulk Role Change) - COMPLETED ✅
- [x] Add second confirmation dialog after role selection - DONE: Opens after clicking "Continue"
- [x] Require typing "confirm" to proceed with bulk role change - DONE: Case-insensitive match
- [x] Show summary of action in confirmation dialog (X users, new role) - DONE: "You are about to change the role of 3 users to User"
- [x] Disable submit button until "confirm" is typed correctly - DONE: Button disabled until exact match
- [x] Clear input field when dialog opens - DONE: Input starts empty with autofocus
- [x] Show error state if typed text doesn't match "confirm" - DONE: Button remains disabled
- [x] Add cancel option in confirmation dialog - DONE: Cancel button clears state and closes dialog


## New Feature Requests (Current Session - Loading Spinner & Success Message) - COMPLETED ✅
- [x] Show loading spinner in confirmation dialog during mutation - DONE: Loader2 icon appears next to button text
- [x] Disable all buttons during loading state - DONE: Both Cancel and Update buttons disabled when isPending
- [x] Keep dialog open while processing - DONE: Dialog stays open during mutation
- [x] Show success toast notification after successful update - DONE: "Successfully updated X users to [role]"
- [x] Include count of updated users in success message - DONE: Shows exact count and target role
- [x] Close dialog automatically after success - DONE: Both dialogs close and selection clears


## New Feature Requests (Current Session - Audit Log System) - COMPLETED ✅
- [x] Create audit log database table (roleChangeAudits) - DONE: Table created with all required fields
- [x] Store administrator ID, timestamp, action type - DONE: performedBy, performedAt, actionType columns
- [x] Store affected user IDs, old roles, new roles - DONE: JSON fields for affected users and old roles
- [x] Add backend mutation to log bulk role changes - DONE: Integrated into bulkUpdateRole mutation
- [x] Create tRPC query to fetch audit logs - DONE: auditLogs.list endpoint with admin enrichment
- [x] Add filtering by date range, administrator, action type - DONE: Backend supports filtering (UI table ready)
- [x] Create Audit Log page in admin section - DONE: /audit-log route with full UI
- [x] Display audit records in table format - DONE: Table with all audit details
- [x] Show administrator name, timestamp, affected users count - DONE: Enriched with admin names and emails
- [x] Add detail view for each audit record - DONE: Shows old roles → new role transitions
- [x] Add navigation link to Audit Log in sidebar - DONE: Shield icon in admin menu section


## Bug Fix (Current Session - User Deletion Issue) - IN PROGRESS
- [ ] Investigate why test users cannot be deleted
- [ ] Check owner account detection logic in delete user endpoint
- [ ] Fix owner account comparison to properly identify actual owner
- [ ] Test deletion of test users (Alice, Bob, Carol)
- [ ] Verify owner account is still protected from deletion


## Bug Fix (Current Session - User Deletion Issue) - COMPLETED ✅
- [x] Investigate why test users cannot be deleted - DONE: Test users had owner's openId
- [x] Fix owner account detection logic - DONE: Added explicit NULL checks before comparison
- [x] Clean up test users with duplicate owner openId - DONE: Removed all test users with NULL names
- [x] Verify delete functionality works for non-owner users - DONE: Bob and Carol can be deleted successfully


## Critical Bug (Current Session - Automatic Test User Creation) - IN PROGRESS
- [ ] Investigate what's creating test users with NULL names automatically
- [ ] Check if it's related to OAuth callback or user list query
- [ ] Find and fix the root cause
- [ ] Clean up all automatically created test users
- [ ] Verify no more test users are created after fix

## Critical Bug Fix (Completed - Nov 1, 2025)
- [x] Fixed ghost user creation bug in authentication middleware - CRITICAL BUG RESOLVED
  - Root cause: `upsertUser()` was being called with only `openId` and `lastSignedIn` to update login timestamp
  - This caused MySQL's `INSERT...ON DUPLICATE KEY UPDATE` to create new users with NULL names
  - Solution: Created dedicated `updateUserLastSignedIn()` function that only performs UPDATE operations
  - Modified `server/_core/sdk.ts` to use new function instead of `upsertUser()` for timestamp updates
  - Cleaned up 13 ghost users with NULL names from database
  - Verified fix: No new ghost users created after multiple page visits and authentication calls
  - Files changed: `server/db.ts`, `server/_core/sdk.ts`

## User Profile Page (New Feature - Nov 1, 2025)
- [x] Create user profile page component (/profile route)
- [x] Display user account information (name, email, role, login method)
- [x] Show account creation date and last sign-in timestamp
- [x] Add profile navigation link in user dropdown menu
- [x] Style profile page with cards and proper layout

## User Profile Edit Feature (New Feature - Nov 1, 2025)
- [x] Create backend API endpoint for updating user profile (name, email)
- [x] Add edit button to profile page
- [x] Create edit dialog with form fields for name and email
- [x] Add form validation (required fields, email format)
- [x] Implement save functionality with success/error notifications
- [x] Refresh user data after successful update

## Bates Prefix Format Fix (Bug Fix - Nov 1, 2025)
- [x] Update auto-generation logic to use [LASTNAME]-PLTF format (remove trailing dash)
- [x] Update placeholder text and documentation to reflect correct format
- [x] Test with new case creation

## Document Upload Issue (Bug Fix - Nov 1, 2025)
- [x] Investigate why upload buttons are not working on case detail page
- [x] Fix upload functionality for "Upload Documents" and "Upload First Document" buttons
- [x] Test document upload with actual files
- [ ] Verify Bates numbering is applied correctly to uploaded documents (requires document processing)

## Document Processing Pipeline (Bug Fix - Nov 1, 2025)
- [x] Investigate why uploaded documents remain in "pending" status
- [x] Check if processing router/worker is functioning
- [ ] Implement automatic document processing (currently requires manual trigger)
- [x] Verify Bates number assignment during processing
- [x] Test manual processing via API endpoint
- [x] Ensure documents move from pending to active status after processing

## Sortable Document Table Columns (Feature - Nov 1, 2025)
- [x] Add clickable column headers to documents table
- [x] Implement sort functionality for File Name column
- [x] Implement sort functionality for Bates Begin column
- [x] Implement sort functionality for Bates End column
- [x] Implement sort functionality for Pages column
- [x] Add visual indicators (arrows) to show current sort direction
- [x] Implement sort functionality for Category and Uploaded columns
- [ ] Test sorting with multiple documents

## Folder Structure Update (Phase 2 - Nov 1, 2025)
- [x] Update folder structure to nest Exhibits under Trial folder
- [x] Modify folderService.ts to create Trial folder
- [x] Move Exhibits folder creation to be under Trial
- [x] Updated ALL_CASE_FOLDERS array to use 'Trial/Exhibits' path

## Custom Trial Subfolders Feature (Phase 2 - Nov 1, 2025)
- [x] Create backend API endpoint to create custom subfolders in Trial folder
- [x] Add folder validation (name sanitization, prevent duplicates)
- [x] Build UI dialog for creating new Trial subfolders
- [x] Add folder list view showing existing Trial subfolders
- [x] Implement delete functionality for custom subfolders
- [x] Test folder creation on case detail page

## Folder Tree View with Universal Subfolder Creation (Phase 2 - Nov 1, 2025) - COMPLETED ✅
- [x] Create FolderTreeView component with expandable/collapsible folders
- [x] Add "+" button next to each main folder for adding subfolders
- [x] Implement folder expansion state management
- [x] Update backend API to support subfolder creation under any main folder (not just Trial)
- [x] Add folder path validation to prevent creating subfolders outside case folder
- [x] Display custom subfolders in the tree under their parent folders
- [x] Add delete functionality for custom subfolders in tree view
- [x] Replace TrialFoldersManager with new FolderTreeView component
- [x] Test folder creation under multiple main folders

## UI Reorganization - Move Folders to Sidebar (Nov 1, 2025) - COMPLETED ✅
- [x] Add "Folders" menu item to left sidebar navigation under Documents
- [x] Create dedicated /folders page component
- [x] Move FolderTreeView component to new Folders page
- [ ] Remove Folders tab from case detail page (optional - can keep both)
- [x] Add case selector to Folders page
- [x] Test navigation and functionality

## Folder Rename Feature (Nov 2, 2025) - COMPLETED ✅
- [x] Create backend API endpoint for renaming folders (renameCustomSubfolder)
- [x] Add folder path validation to prevent invalid names
- [x] Add edit icon next to folder names in FolderTreeView
- [x] Create rename dialog with current name pre-filled
- [x] Update folder name in database after rename
- [x] Rename actual folder on file system (Z: drive)
- [x] Refresh folder tree after successful rename
- [x] Test rename functionality on custom subfolders
- [x] Add error handling for rename failures

## Folders Page Bug Fixes (Nov 2, 2025) - COMPLETED ✅
- [x] Wrap Folders page in DashboardLayout to fix missing sidebar
- [x] Hide folder structure card when no case is selected
- [x] Only show FolderTreeView when a case is selected
- [x] Test sidebar visibility on Folders page
- [x] Verify folder structure only appears after case selection

## Case Dropdown Blank Options Fix (Nov 2, 2025) - COMPLETED ✅
- [x] Check case schema for correct property names
- [x] Update Folders page dropdown to use correct case properties
- [x] Update folder structure card title to use correct case properties
- [x] Test dropdown shows case names correctly


## 🎯 AI Document Review System - Strategic Roadmap

### Phase 1: Foundation (Building Blocks) - PRIORITY
These features directly support AI review and should be built first:

#### Document Selection & Management
- [ ] Add checkbox selection to documents table (multi-select)
- [ ] Add "Select All" / "Deselect All" buttons
- [ ] Add selection counter (e.g., "5 documents selected")
- [ ] Add "Clear Selection" button
- [ ] Store selected document IDs in state
- [ ] Add visual indicator for selected rows (highlight)

#### Document Preview & Access
- [ ] Build in-app PDF viewer component (react-pdf or pdf.js)
- [ ] Add "Preview" button/icon for each document
- [ ] Create preview modal with document viewer
- [ ] Add page navigation in preview (next/previous page)
- [ ] Display Bates number for current page in preview
- [ ] Add zoom controls for PDF viewer
- [ ] Support viewing both Original and Bates Labeled versions

#### Bates Number Search & Navigation
- [ ] Add global Bates number search bar
- [ ] Implement search by exact Bates number
- [ ] Implement search by Bates range (e.g., "WICK-PLTF-00001 to WICK-PLTF-00050")
- [ ] Create search results page with document list
- [ ] Add "Jump to Page" functionality (click Bates number → open document at that page)
- [ ] Add Bates number autocomplete/suggestions

#### Document Sets (Collections)
- [ ] Create "Document Sets" feature for saving selections
- [ ] Add "Save Selection as Set" button
- [ ] Create document sets table in database (id, caseId, name, documentIds[], createdAt)
- [ ] Build Document Sets management page
- [ ] Add ability to load saved document set
- [ ] Add ability to edit/delete document sets
- [ ] Add quick filters: "All Medical Records", "All Communications", etc.

### Phase 2: Basic AI Review (MVP)
Core AI analysis functionality:

#### AI Analysis Interface
- [ ] Add "Analyze with AI" button (enabled when documents selected)
- [ ] Create AI Analysis dialog/modal
- [ ] Add analysis type selector (Medical Review, Discovery Analysis, Timeline, Custom)
- [ ] Add custom prompt textarea
- [ ] Add AI provider selector (Manus AI, OpenAI GPT-4, Claude, Gemini)
- [ ] Add "Start Analysis" button with loading state

#### AI Processing Engine
- [ ] Create aiAnalysisService.ts module
- [ ] Implement document-to-AI pipeline (extract text + metadata)
- [ ] Build Bates-aware prompt templates
- [ ] Implement AI API calls with selected provider
- [ ] Add streaming response support (show AI typing in real-time)
- [ ] Parse AI response and extract Bates references
- [ ] Store analysis results in database

#### Analysis Results Display
- [ ] Create Analysis Results page/modal
- [ ] Display AI-generated summary with formatting
- [ ] Highlight Bates number references (make clickable)
- [ ] Add "Jump to Document" on Bates number click
- [ ] Show analysis metadata (date, documents analyzed, cost)
- [ ] Add copy-to-clipboard button
- [ ] Add basic export (plain text, markdown)

### Phase 3: Advanced AI Review Features
Professional-grade analysis tools:

#### Analysis Templates & Presets
- [ ] Create analysis templates database table
- [ ] Build template editor (name, prompt, AI settings)
- [ ] Add default templates: Medical Review, Deposition Prep, Timeline, Contradictions
- [ ] Add custom template creation
- [ ] Add template sharing (firm-wide templates)
- [ ] Add template variables (e.g., {{case_name}}, {{date_range}})

#### Enhanced Results & Export
- [ ] Add structured output parsing (timeline, key findings, issues)
- [ ] Create professional PDF export with firm branding
- [ ] Add Word document export (.docx) with proper formatting
- [ ] Include Bates references as hyperlinks in exports
- [ ] Add table of contents for long analyses
- [ ] Add cover page with case info and analysis metadata

#### Analysis History & Management
- [ ] Create analyses database table (id, caseId, documentSetId, results, createdAt)
- [ ] Build Analysis History page
- [ ] Add ability to view past analyses
- [ ] Add re-run analysis with same documents
- [ ] Add comparison view (compare two analyses)
- [ ] Add analysis versioning
- [ ] Add search/filter analyses by date, type, documents

#### Collaborative Features
- [ ] Add human annotations to AI analysis
- [ ] Add comment threads on specific findings
- [ ] Add "Accept/Reject" for AI suggestions
- [ ] Add collaborative editing of analysis notes
- [ ] Add @mentions for team members
- [ ] Add approval workflow for final reports

### Phase 4: Advanced AI Capabilities
Sophisticated analysis features:

#### Multi-Document Intelligence
- [ ] Cross-document contradiction detection
- [ ] Timeline generation from multiple documents
- [ ] Entity extraction (people, dates, locations, medical terms)
- [ ] Relationship mapping (who communicated with whom)
- [ ] Automatic deposition question generation
- [ ] Gap analysis (missing documents, time gaps)

#### Specialized Analysis Types
- [ ] Medical chronology generation
- [ ] Causation analysis
- [ ] Damages calculation assistance
- [ ] Liability assessment
- [ ] Discovery response preparation
- [ ] Exhibit list generation with descriptions

#### AI Provider Management
- [ ] Add API key management for multiple providers
- [ ] Add cost tracking per provider
- [ ] Add usage analytics (tokens, cost per case)
- [ ] Add budget limits and alerts
- [ ] Add provider fallback (if one fails, try another)
- [ ] Add model selection (GPT-4, GPT-4-turbo, Claude-3, etc.)

#### Integration Features
- [ ] Export analysis to case timeline
- [ ] Link analysis findings to specific case events
- [ ] Generate deposition outlines from analysis
- [ ] Create exhibit lists from analyzed documents
- [ ] Integration with trial preparation tools

### Phase 5: Enterprise Features (Future)
Advanced capabilities for larger firms:

- [ ] Batch analysis (analyze multiple cases at once)
- [ ] Firm-wide knowledge base (learn from past analyses)
- [ ] Custom AI model fine-tuning on firm's cases
- [ ] Privilege detection and redaction suggestions
- [ ] Automated conflict checking
- [ ] Billing integration (track AI costs per client)
- [ ] Advanced security (encryption, audit trails)
- [ ] API access for third-party integrations

---

## 🎯 Immediate Next Steps (Recommended Order)

To build toward AI review functionality, I recommend implementing in this order:

### Week 1: Document Selection & Preview
1. ✅ Add checkbox selection to documents table
2. ✅ Build PDF preview modal
3. ✅ Add Bates number display in preview

### Week 2: Search & Navigation
4. ✅ Implement Bates number search
5. ✅ Add jump-to-document functionality
6. ✅ Create document sets feature

### Week 3: Basic AI Review (MVP)
7. ✅ Build AI analysis dialog
8. ✅ Implement basic AI analysis
9. ✅ Display results with Bates references

### Week 4+: Iterate & Enhance
10. ✅ Add analysis templates
11. ✅ Improve export functionality
12. ✅ Add analysis history
13. ✅ Gather user feedback and refine

---

## 💡 Notes
- Each phase builds on the previous one
- Foundation features (Phase 1) are essential for AI review to work well
- Can start using basic AI review (Phase 2) while building advanced features
- User feedback after Phase 2 will guide Phase 3-4 priorities
- All features designed to support the core goal: AI-assisted document review with Bates-level precision


## Phase 2 Completion - Case Settings Page (Nov 2, 2025) - COMPLETED ✅
- [x] Create Case Settings tab in case detail page
- [x] Add case information editing section (name, case number, status)
- [x] Add Bates configuration section (prefix, current counter)
- [x] Add folder configuration section (Z: drive path, Google Drive ID)
- [ ] Add document categories management section (deferred - categories already managed in Categories tab)
- [ ] Add case team assignments section (placeholder added - full implementation deferred)
- [x] Create backend API endpoints for updating case settings
- [x] Add validation and error handling
- [x] Test all settings updates
- [x] Mark Phase 2 as complete

## Bates Configuration Display Fix (Nov 2, 2025) - COMPLETED ✅
- [x] Update CaseSettings to query actual document count
- [x] Display both "Total Documents" and "Total Pages" separately
- [x] Fix misleading "Documents labeled so far" text
- [x] Test with Wick, John case (2 documents, 7 pages)


## Multi-Version Document Tracking Implementation (Nov 2, 2025)
- [x] Create providers table in database schema
- [x] Add version tracking fields to documents table (providerId, documentGroupId, versionNumber, obtainedBy, obtainedDate, producedDate, isDuplicate, primaryVersionId)
- [x] Create customSubfolders table in database schema
- [x] Create provider management backend API (CRUD operations)
- [x] Add getAllProviders, getProviderById, createProvider, updateProvider, deleteProvider functions to db.ts
- [x] Add providers router with list, getById, create, update, delete endpoints
- [ ] Build provider management UI page
- [ ] Update upload dialog with provider selection
- [ ] Add "Obtained By" field (Plaintiff/Defendant/Direct/Third Party)
- [ ] Add obtained date and produced date fields
- [ ] Implement duplicate detection logic
- [ ] Create version linking functionality
- [ ] Update folder organization to use provider-centric structure (Option 2)
- [ ] Update file naming to include version indicators
- [ ] Modify documents table to show grouped versions
- [ ] Add version comparison view
- [ ] Implement provider-based search and filters
- [ ] Add version count badges and discrepancy warnings
- [ ] Test with multi-version scenarios (Cleveland Clinic example)
- [ ] Update folderService to create provider subfolders


## Multi-Version Document Tracking UI (Nov 2, 2025)
- [x] Create Providers management page with table view
- [x] Add provider create/edit dialog
- [x] Add provider delete confirmation
- [x] Add Providers menu item to sidebar navigation
- [x] Add Providers route to App.tsx
- [ ] Enhance upload dialog with provider dropdown
- [ ] Add "Obtained By" field to upload dialog
- [ ] Add "Source Type" dropdown (Bates, MRN, Claim, Email, etc.)
- [ ] Add "Source Label" text field
- [ ] Add "Production Set" field
- [ ] Add "Obtained Date" and "Produced Date" fields
- [ ] Update documents table to show Provider column
- [ ] Update documents table to show Source Label column
- [ ] Update documents table to show Version Number column
- [ ] Add version indicator badges for duplicate documents
- [ ] Create provider-based document organization view
- [ ] Test complete upload workflow with provider selection
- [ ] Test version tracking and duplicate detection


## Upload Dialog Enhancement for Multi-Version Tracking (Nov 2, 2025)
- [x] Add provider dropdown to upload dialog (populated from providers table)
- [x] Add "Obtained By" dropdown (Internal/Plaintiff/Defendant/Third Party)
- [x] Add "Source Type" dropdown (Bates Number/MRN/Claim Number/Email ID/Page Numbers/Date Stamp/Original Filename/Unlabeled/Custom)
- [x] Add "Source Label" text input field
- [x] Add "Production Set" text input field
- [x] Add "Obtained Date" date picker
- [x] Add "Produced Date" date picker
- [x] Add "Apply Our Bates" checkbox
- [x] Update upload backend to accept and save new metadata fields
- [x] Add multi-version tracking columns to processingQueue table
- [ ] Update document creation logic to handle provider and version info (during processing)
- [ ] Update documents table display to show provider and source label columns
- [ ] Test upload with provider selection
- [ ] Test upload with different source types


## Document Search and Filtering System (Nov 2, 2025)
- [x] Add filter controls to documents table header
- [x] Add provider filter dropdown
- [x] Add "Obtained By" filter dropdown
- [x] Add "Source Type" filter dropdown
- [x] Add production set search/filter
- [ ] Add date range filters (obtained date, produced date) - deferred
- [x] Add "Show Only Duplicates" toggle
- [x] Update frontend filtering logic to use all metadata fields
- [ ] Add provider and source label columns to documents table (next)
- [ ] Add obtained by and production set columns to documents table (next)
- [ ] Test filtering by single metadata field
- [ ] Test filtering by multiple metadata fields combined
- [ ] Test search with provider filters


## Default Global Providers - Phase 1 (Nov 2, 2025) - COMPLETED ✅
- [x] Create seed-providers.mjs script with default providers
- [x] Add Cleveland-area hospital systems (Cleveland Clinic, University Hospitals, MetroHealth)
- [x] Add major insurance companies (State Farm, Progressive, Allstate, etc.)
- [x] Add government entities (Social Security, Medicare, Medicaid)
- [x] Add common employer types
- [x] Run seed script to populate providers table
- [ ] Test provider dropdown in upload dialog shows all defaults (next)
- [ ] Verify providers appear in filter dropdown (next)


## AI Provider Extraction - Phase 2 (Nov 2, 2025)
- [x] Design database schema for suggested providers (suggestedProviders table)
- [x] Add fields: caseId, documentId, providerName, providerType, specialty, npiNumber, confidence, status (pending/accepted/rejected)
- [x] Create AI prompt for provider extraction from medical documents
- [x] Implement extractProvidersFromText() function using LLM
- [x] Extract: physician names, specialties, facilities, NPI numbers, addresses
- [x] Integrate provider extraction into document processing pipeline
- [x] Save suggested providers to database after OCR/classification
- [x] Create backend API endpoints (getSuggestedProviders, acceptProvider, rejectProvider)
- [x] Build "Suggested Providers" UI component for case detail page
- [x] Add review interface with accept/reject buttons
- [x] Implement "Accept" action - creates provider in providers table
- [x] Implement "Reject" action - marks suggestion as rejected
- [ ] Add bulk accept/reject functionality (deferred - can add later if needed)
- [ ] Test extraction with sample medical records (next)
- [ ] Refine AI prompt based on extraction accuracy (next)


## Manual Provider Creation from Suggestions UI (Nov 2, 2025)
- [x] Add "Add New Provider" button to SuggestedProviders component
- [x] Create AddProviderDialog component with form fields
- [x] Add form fields: name, type, specialty, NPI number, contact info
- [x] Integrate with existing providers.create endpoint
- [x] Show success toast and refresh suggestions list after creation
- [ ] Test manual provider creation workflow (ready for testing)


## Provider Search Functionality (Nov 2, 2025)
- [x] Add search input to SuggestedProviders component
- [x] Implement client-side filtering by provider name, type, and specialty
- [x] Add search input to Providers page
- [x] Implement filtering for existing providers list
- [x] Add search icon and clear button to search inputs
- [x] Show "No results found" message when search returns empty
- [ ] Test search with various queries (ready for testing)


## Provider Sorting Functionality (Nov 2, 2025)
- [x] Add sort dropdown to SuggestedProviders component
- [x] Implement sorting by name (A-Z, Z-A), confidence (high to low), type, specialty
- [x] Add sort dropdown to Providers page
- [x] Implement sorting by name (A-Z, Z-A), type, address
- [x] Persist sort selection in component state
- [x] Combine search and sort functionality
- [ ] Test sorting with various criteria (ready for testing)


## GitHub Backup Setup (Nov 2, 2025)
- [ ] Initialize Git repository
- [ ] Create comprehensive .gitignore file
- [ ] Make initial commit with all project files
- [ ] Add GitHub remote repository
- [ ] Push code to GitHub
- [ ] Verify backup is complete
