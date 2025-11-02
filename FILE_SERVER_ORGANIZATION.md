# File Server Organization Strategy for Multi-Source Documents

## Design Goals

1. **Clear Separation** - Easy to distinguish internal vs. opposing party documents
2. **Preserve Originals** - Never modify source documents
3. **Dual Storage** - Store both original and Bates-labeled versions when needed
4. **Scalability** - Handle multiple opposing parties and production sets
5. **Intuitive Navigation** - Legal staff can find documents easily
6. **Audit Compliance** - Track document provenance and chain of custody

---

## Recommended Folder Structure

### Option 1: **Source-First Organization** (RECOMMENDED)

Organize by producing party first, then by category. This makes it clear who produced what.

```
Z:\Shared drives\Clients\Wick, John\
│
├── 01-Internal Documents\
│   ├── Original\
│   │   ├── 01-Medical Records\
│   │   │   └── Our_Medical_Summary.pdf
│   │   ├── 02-Medical Bills\
│   │   ├── 03-Legal Pleadings\
│   │   ├── 04-Correspondence\
│   │   ├── 05-Discovery Documents\
│   │   ├── 06-Expert Reports\
│   │   └── 07-Photographs\
│   │
│   └── Bates Labeled\
│       ├── 01-Medical Records\
│       │   └── Our_Medical_Summary_WICK-00001.pdf
│       ├── 02-Medical Bills\
│       ├── 03-Legal Pleadings\
│       ├── 04-Correspondence\
│       ├── 05-Discovery Documents\
│       ├── 06-Expert Reports\
│       └── 07-Photographs\
│
├── 02-Opposing Party - Defendant Smith\
│   ├── Production 01 - Initial (Received 2024-10-15)\
│   │   ├── Original (DEF-00001 to DEF-00050)\
│   │   │   ├── Medical Records\
│   │   │   │   └── Defense_Medical_Records_DEF-00001.pdf
│   │   │   ├── Correspondence\
│   │   │   │   └── Defense_Emails_DEF-00025.pdf
│   │   │   └── Expert Reports\
│   │   │       └── Defense_Expert_DEF-00040.pdf
│   │   │
│   │   └── Bates Labeled (Optional - if we apply our Bates)\
│   │       ├── Medical Records\
│   │       │   └── Defense_Medical_Records_WICK-00100.pdf
│   │       └── Correspondence\
│   │
│   └── Production 02 - Supplemental (Received 2024-11-01)\
│       └── Original (DEF-00051 to DEF-00075)\
│           └── Additional Documents\
│
├── 03-Third Party - St Marys Hospital\
│   ├── Production 01 - Medical Records (Received 2024-10-20)\
│   │   ├── Original (MRN-123456789)\
│   │   │   └── Hospital_Records_MRN-123456789.pdf
│   │   │
│   │   └── Bates Labeled\
│   │       └── Hospital_Records_WICK-00200.pdf
│   │
│   └── Production 02 - Billing Records (Received 2024-10-25)\
│       └── Original (Invoice Numbers)\
│           └── Hospital_Bills_INV-2024-001.pdf
│
├── 04-Third Party - Allstate Insurance\
│   └── Production 01 - Claim File (Received 2024-10-18)\
│       ├── Original (CLM-2024-5678)\
│       │   ├── Claim_File_CLM-2024-5678.pdf
│       │   ├── Adjuster_Notes_CLM-2024-5678-A.pdf
│       │   └── Policy_Documents_POL-ABC-123456.pdf
│       │
│       └── Bates Labeled\
│           ├── Claim_File_WICK-00150.pdf
│           ├── Adjuster_Notes_WICK-00165.pdf
│           └── Policy_Documents_WICK-00175.pdf
│
├── 05-Third Party - Employer XYZ Corp\
│   └── Production 01 - Employment Records (Received 2024-11-02)\
│       └── Original (Date Stamped)\
│           ├── Personnel_File_2024-01-15-001.pdf
│           └── Payroll_Records_2024-01-15-002.pdf
│
└── CoreText\
    └── (System files, indexes, etc.)\
```

### Naming Convention

**Format:** `[Description]_[SourceLabel]_[OurBates].pdf`

**Examples:**
- Internal: `Medical_Summary_WICK-00001.pdf`
- Opposing Party: `Defense_Records_DEF-00001_WICK-00100.pdf` (if we Bates it)
- Hospital: `Hospital_Records_MRN-123456_WICK-00200.pdf`
- Insurance: `Claim_File_CLM-2024-5678_WICK-00150.pdf`
- Unlabeled: `Email_Thread_WICK-00300.pdf`

---

## Alternative: Option 2 - Category-First Organization

Organize by document category first, then by source. Better for finding all medical records regardless of source.

```
Z:\Shared drives\Clients\Wick, John\
│
├── Documents\
│   ├── Original\
│   │   ├── 01-Medical Records\
│   │   │   ├── Internal\
│   │   │   │   └── Our_Medical_Summary.pdf
│   │   │   ├── Defendant_Smith\
│   │   │   │   └── Defense_Medical_DEF-00001.pdf
│   │   │   ├── St_Marys_Hospital\
│   │   │   │   └── Hospital_Records_MRN-123456.pdf
│   │   │   └── Other_Providers\
│   │   │
│   │   ├── 02-Medical Bills\
│   │   │   ├── Internal\
│   │   │   ├── Allstate_Insurance\
│   │   │   │   └── Claim_File_CLM-2024-5678.pdf
│   │   │   └── Providers\
│   │   │
│   │   ├── 04-Correspondence\
│   │   │   ├── Internal\
│   │   │   ├── Defendant_Smith\
│   │   │   │   └── Defense_Emails_DEF-00025.pdf
│   │   │   └── Third_Parties\
│   │   │
│   │   └── (Other categories...)\
│   │
│   └── Bates Labeled\
│       ├── 01-Medical Records\
│       │   ├── Our_Medical_Summary_WICK-00001.pdf
│       │   ├── Hospital_Records_WICK-00200.pdf
│       │   └── Claim_File_WICK-00150.pdf
│       │
│       └── (Other categories...)\
│
└── Opposing Productions\
    ├── Defendant_Smith\
    │   ├── Production_01_2024-10-15\
    │   └── Production_02_2024-11-01\
    │
    ├── St_Marys_Hospital\
    │   └── Production_01_2024-10-20\
    │
    └── Allstate_Insurance\
        └── Production_01_2024-10-18\
```

---

## Comparison: Source-First vs. Category-First

| Aspect | Source-First (Option 1) | Category-First (Option 2) |
|--------|------------------------|---------------------------|
| **Find all docs from one party** | ✅ Easy | ❌ Scattered across categories |
| **Find all medical records** | ❌ Scattered across sources | ✅ Easy |
| **Track productions** | ✅ Clear production sets | ⚠️ Need separate tracking |
| **Preserve originals** | ✅ Clear separation | ✅ Clear separation |
| **Legal review** | ✅ Review by production | ⚠️ Review by category |
| **Complexity** | ⚠️ More folders | ✅ Simpler structure |

**Recommendation:** **Source-First (Option 1)** because:
- Legal staff typically review documents by production set
- Easier to track what came from whom
- Simpler to manage production deadlines
- Database/search handles category-based queries

---

## Database-Driven Organization

The folder structure is **supplemented by database tracking**, so users can find documents either way:

### Database Fields Track:
```sql
- producingParty: "Defendant Smith", "St. Mary's Hospital", "Internal"
- sourceType: "bates", "mrn", "claim", "email", etc.
- sourceLabel: "DEF-00001", "MRN-123456", "CLM-2024-5678"
- productionSet: "Production 01 - Initial"
- receivedDate: "2024-10-15"
- categoryId: Link to document category
- originalPath: "Z:\...\02-Opposing Party - Defendant Smith\..."
- batesPath: "Z:\...\Bates Labeled\..." (if we applied Bates)
- ourBatesBegin: "WICK-00100"
- ourBatesEnd: "WICK-00125"
```

### Users Can Search/Filter By:
- **Category**: "Show all medical records" → Database query across all sources
- **Source**: "Show all Defendant Smith documents" → Navigate to folder
- **Source Label**: "Find MRN-123456" → Database lookup
- **Our Bates**: "Find WICK-00200" → Database lookup
- **Date Received**: "Show documents received this week"
- **Production Set**: "Show Initial Production from Defendant"

---

## File Naming Standards

### Internal Documents
```
Format: [Category]_[Description]_WICK-[Number].pdf

Examples:
- Medical_Summary_WICK-00001.pdf
- Legal_Complaint_WICK-00050.pdf
- Expert_Report_Dr_Smith_WICK-00100.pdf
```

### Opposing Party Documents (Original)
```
Format: [Party]_[Description]_[SourceLabel].pdf

Examples:
- DEF_Medical_Records_DEF-00001.pdf
- HOSP_Records_MRN-123456789.pdf
- INS_Claim_File_CLM-2024-5678.pdf
- DEF_Email_Thread_EMAIL-001.pdf
```

### Opposing Party Documents (Bates Labeled)
```
Format: [Party]_[Description]_[SourceLabel]_WICK-[Number].pdf

Examples:
- DEF_Medical_Records_DEF-00001_WICK-00100.pdf
- HOSP_Records_MRN-123456_WICK-00200.pdf
- INS_Claim_File_CLM-2024-5678_WICK-00150.pdf
```

---

## Workflow Examples

### Scenario 1: Receiving Hospital Records

**Input:**
- Source: St. Mary's Hospital
- Label Type: MRN
- Label: MRN-123456789
- Pages: 45
- Apply Our Bates: Yes

**File Organization:**
1. **Original stored at:**
   ```
   Z:\Wick, John\03-Third Party - St Marys Hospital\
     Production 01 - Medical Records (Received 2024-10-20)\
       Original (MRN-123456789)\
         Hospital_Records_MRN-123456789.pdf
   ```

2. **Bates-labeled copy created at:**
   ```
   Z:\Wick, John\03-Third Party - St Marys Hospital\
     Production 01 - Medical Records (Received 2024-10-20)\
       Bates Labeled\
         Hospital_Records_MRN-123456_WICK-00200.pdf
   ```

3. **Database record:**
   ```json
   {
     "filename": "Hospital_Records_MRN-123456789.pdf",
     "producingParty": "St. Mary's Hospital",
     "sourceType": "mrn",
     "sourceLabel": "MRN-123456789",
     "productionSet": "Production 01 - Medical Records",
     "receivedDate": "2024-10-20",
     "categoryId": 1,  // Medical Records
     "originalPath": "Z:\\...\\Original (MRN-123456789)\\...",
     "batesPath": "Z:\\...\\Bates Labeled\\...",
     "ourBatesBegin": "WICK-00200",
     "ourBatesEnd": "WICK-00244",  // 45 pages
     "pageCount": 45
   }
   ```

### Scenario 2: Receiving Defense Production

**Input:**
- Source: Defendant Smith
- Label Type: Bates
- Label Range: DEF-00001 to DEF-00050
- Apply Our Bates: No (keep as-is)

**File Organization:**
1. **Original stored at:**
   ```
   Z:\Wick, John\02-Opposing Party - Defendant Smith\
     Production 01 - Initial (Received 2024-10-15)\
       Original (DEF-00001 to DEF-00050)\
         Medical Records\
           Defense_Medical_DEF-00001.pdf
         Correspondence\
           Defense_Emails_DEF-00025.pdf
   ```

2. **No Bates-labeled copy** (user chose not to apply our Bates)

3. **Database records:**
   ```json
   [
     {
       "filename": "Defense_Medical_DEF-00001.pdf",
       "producingParty": "Defendant Smith",
       "sourceType": "bates",
       "sourceLabel": "DEF-00001",
       "sourceLabelBegin": "DEF-00001",
       "sourceLabelEnd": "DEF-00015",
       "productionSet": "Production 01 - Initial",
       "receivedDate": "2024-10-15",
       "categoryId": 1,
       "originalPath": "Z:\\...\\Medical Records\\...",
       "batesPath": null,
       "ourBatesBegin": null,
       "ourBatesEnd": null,
       "pageCount": 15
     },
     {
       "filename": "Defense_Emails_DEF-00025.pdf",
       "producingParty": "Defendant Smith",
       "sourceType": "bates",
       "sourceLabel": "DEF-00025",
       "sourceLabelBegin": "DEF-00025",
       "sourceLabelEnd": "DEF-00030",
       "productionSet": "Production 01 - Initial",
       "receivedDate": "2024-10-15",
       "categoryId": 4,  // Correspondence
       "originalPath": "Z:\\...\\Correspondence\\...",
       "batesPath": null,
       "pageCount": 6
     }
   ]
   ```

---

## Implementation Plan

### Phase 1: Folder Creation Logic
```javascript
function getDocumentPath(document) {
  const basePath = `Z:\\Shared drives\\Clients\\${caseName}`;
  
  if (document.producingParty === 'Internal') {
    // Internal documents
    if (document.applyOurBates && document.isBatesLabeled) {
      return `${basePath}\\01-Internal Documents\\Bates Labeled\\${categoryFolder}\\${filename}`;
    } else {
      return `${basePath}\\01-Internal Documents\\Original\\${categoryFolder}\\${filename}`;
    }
  } else {
    // Opposing party / third party documents
    const partyFolder = sanitizeFolderName(document.producingParty);
    const productionFolder = document.productionSet || 'Production 01';
    const receivedDate = formatDate(document.receivedDate);
    
    const sourceInfo = document.sourceLabel ? 
      `(${document.sourceLabel})` : 
      `(${document.sourceType})`;
    
    if (document.applyOurBates && document.isBatesLabeled) {
      return `${basePath}\\${partyFolder}\\${productionFolder} (Received ${receivedDate})\\Bates Labeled\\${filename}`;
    } else {
      return `${basePath}\\${partyFolder}\\${productionFolder} (Received ${receivedDate})\\Original ${sourceInfo}\\${categoryFolder}\\${filename}`;
    }
  }
}
```

### Phase 2: File Naming Logic
```javascript
function generateFilename(document) {
  const baseName = sanitizeFilename(document.originalFilename);
  const ext = path.extname(baseName);
  const nameWithoutExt = path.basename(baseName, ext);
  
  let parts = [nameWithoutExt];
  
  // Add source label if exists
  if (document.sourceLabel) {
    parts.push(document.sourceLabel);
  }
  
  // Add our Bates if this is the Bates-labeled version
  if (document.isBatesLabeled && document.ourBatesBegin) {
    parts.push(document.ourBatesBegin);
  }
  
  return parts.join('_') + ext;
}
```

---

## Benefits of This Approach

✅ **Clear Provenance** - Always know who produced what  
✅ **Production Tracking** - Easy to manage multiple production sets  
✅ **Preserve Originals** - Source documents never modified  
✅ **Dual Numbering** - Both source labels and our Bates tracked  
✅ **Flexible Search** - Database enables any query pattern  
✅ **Audit Ready** - Complete chain of custody  
✅ **Scalable** - Handles unlimited parties and productions  
✅ **Intuitive** - Legal staff can navigate folders easily  

---

## Next Steps

1. ✅ Get user approval on folder structure
2. Implement folder creation logic in folderService.ts
3. Update file upload to use new paths
4. Add production set management
5. Test with sample documents from multiple sources
6. Document the folder structure for users

