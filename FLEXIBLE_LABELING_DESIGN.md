# Flexible Document Labeling System - Design Document

## Real-World Document Labeling Scenarios

In litigation, documents come with various labeling systems:

### Traditional Bates Labels
- **Defense**: DEF-00001, DEF-00002, etc.
- **Plaintiff**: PLT-00001, PLT-RESP-00050, etc.
- **Third Party**: TPD-00001, ACME-00100, etc.

### Hospital/Medical Record Numbers
- **MRN (Medical Record Number)**: MRN-123456789
- **Page Numbers**: Page 1 of 250, Page 2 of 250
- **Date-based**: 2024-01-15-001, 2024-01-15-002
- **Accession Numbers**: ACC-2024-0001
- **Facility Codes**: HOSP-A-001, CLINIC-B-050

### Insurance/Business Documents
- **Claim Numbers**: CLM-2024-12345
- **Policy Numbers**: POL-ABC-123456
- **Invoice Numbers**: INV-2024-001
- **Date Stamps**: 20240115-001

### Email/Electronic Documents
- **Email IDs**: MSG-001, EMAIL-2024-01-15-001
- **Production Numbers**: PROD-001, PRODUCTION-SET-A-001
- **Native File Names**: Document1.pdf, Attachment_001.pdf

### Court Documents
- **Docket Numbers**: Doc-45, Exhibit-A, Pleading-001
- **Filing Dates**: Filed-2024-01-15

### No Labeling
- Unlabeled documents that need our Bates labels

---

## Proposed Solution: **Flexible Source Labeling System**

Instead of assuming "Bates numbers," we track **source document identifiers** in a flexible way.

### Database Schema

```sql
-- Enhanced documents table
ALTER TABLE documents ADD COLUMNS:

-- Source tracking
producingParty VARCHAR(100)           -- "Defendant", "St. Mary's Hospital", "Allstate Insurance", etc.
sourceType VARCHAR(50)                -- "bates", "mrn", "claim", "email", "invoice", "unlabeled"
sourceLabel VARCHAR(200)              -- The actual identifier (flexible text field)
sourceLabelBegin VARCHAR(100)         -- First identifier in range (if multi-page)
sourceLabelEnd VARCHAR(100)           -- Last identifier in range (if multi-page)
sourceDescription TEXT                -- Free-form notes about the source labeling

-- Our internal tracking
applyOurBates BOOLEAN DEFAULT true    -- Whether to apply our Bates
ourBatesBegin VARCHAR(50)             -- Our Bates range (if applied)
ourBatesEnd VARCHAR(50)

-- Metadata
receivedDate DATE                     -- When we received these documents
productionSet VARCHAR(100)            -- "Initial Production", "Supplemental Production 1", etc.
```

### Source Type Categories

```javascript
const SOURCE_TYPES = {
  // Traditional legal
  bates: "Bates Number",
  exhibit: "Exhibit Number",
  
  // Medical
  mrn: "Medical Record Number",
  accession: "Accession Number",
  page_number: "Page Number",
  
  // Business
  claim: "Claim Number",
  policy: "Policy Number",
  invoice: "Invoice Number",
  
  // Electronic
  email_id: "Email ID",
  production: "Production Number",
  filename: "Original Filename",
  
  // Court
  docket: "Docket Number",
  filing: "Filing Number",
  
  // Other
  date_stamp: "Date Stamp",
  custom: "Custom Label",
  unlabeled: "Unlabeled (Apply Our Bates)"
};
```

---

## User Interface Design

### Upload Dialog - Enhanced Version

```
┌──────────────────────────────────────────────────────────┐
│  Upload Documents                                        │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Producing Party:                                        │
│  ○ Internal (Our Documents)                             │
│  ○ Opposing Party / Third Party                         │
│                                                          │
│  ┌────────────────────────────────────────────────────┐ │
│  │ If Opposing Party / Third Party:                   │ │
│  │                                                    │ │
│  │ Party Name: [Defendant Smith          ▼]          │ │
│  │             [St. Mary's Hospital      ▼]          │ │
│  │             [Allstate Insurance       ▼]          │ │
│  │             [Custom...                  ]          │ │
│  │                                                    │ │
│  │ Source Label Type: [Medical Record Number ▼]      │ │
│  │   Options:                                         │ │
│  │   - Bates Number                                   │ │
│  │   - Medical Record Number (MRN)                    │ │
│  │   - Claim/Policy Number                            │ │
│  │   - Email/Production ID                            │ │
│  │   - Page Numbers                                   │ │
│  │   - Date Stamp                                     │ │
│  │   - Original Filename                              │ │
│  │   - Unlabeled                                      │ │
│  │   - Custom Label                                   │ │
│  │                                                    │ │
│  │ Source Label/ID (Optional):                        │ │
│  │ ┌──────────────┐  to  ┌──────────────┐            │ │
│  │ │ MRN-123456   │      │ MRN-123456   │            │ │
│  │ └──────────────┘      └──────────────┘            │ │
│  │                                                    │ │
│  │ Production Set: [Initial Production    ▼]         │ │
│  │                                                    │ │
│  │ Received Date: [11/02/2025            📅]         │ │
│  │                                                    │ │
│  │ Notes: ┌────────────────────────────────────────┐ │ │
│  │        │ Hospital records from St. Mary's       │ │ │
│  │        │ Pages labeled with MRN numbers         │ │ │
│  │        └────────────────────────────────────────┘ │ │
│  │                                                    │ │
│  │ ☑ Apply our Bates labels to these documents       │ │
│  │   (Creates Bates-labeled copy in addition to      │ │
│  │    preserving original)                           │ │
│  └────────────────────────────────────────────────────┘ │
│                                                          │
│  Category: [Medical Records            ▼]               │
│                                                          │
│  [Select Files]  [Upload]  [Cancel]                     │
└──────────────────────────────────────────────────────────┘
```

### Documents Table - Enhanced Display

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ Filename              │ Source      │ Source Label  │ Our Bates  │ Received   │
├────────────────────────────────────────────────────────────────────────────────┤
│ Medical Records.pdf   │ Internal    │ -             │ WICK-00001 │ 11/01/2025 │
│                       │             │               │            │            │
│ Hospital Records.pdf  │ St. Mary's  │ MRN-123456    │ WICK-00010 │ 11/02/2025 │
│                       │ 🏥 Hospital │ (MRN)         │            │            │
│                       │             │               │            │            │
│ Defense Docs.pdf      │ Defendant   │ DEF-00001     │ -          │ 10/15/2025 │
│                       │ ⚖️ Legal    │ (Bates)       │            │            │
│                       │             │               │            │            │
│ Insurance Claim.pdf   │ Allstate    │ CLM-2024-5678 │ WICK-00050 │ 10/20/2025 │
│                       │ 💼 Insurance│ (Claim #)     │            │            │
│                       │             │               │            │            │
│ Email Thread.pdf      │ Defendant   │ EMAIL-001     │ -          │ 11/01/2025 │
│                       │ 📧 Email    │ (Email ID)    │            │            │
└────────────────────────────────────────────────────────────────────────────────┘
```

### Document Detail View

```
┌──────────────────────────────────────────────────────────┐
│  Hospital_Records_2024.pdf                               │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  📄 Document Information                                 │
│  ─────────────────────────────────────────────────────  │
│  Category: Medical Records                               │
│  Pages: 45                                               │
│  Uploaded: 11/02/2025                                    │
│                                                          │
│  🏥 Source Information                                   │
│  ─────────────────────────────────────────────────────  │
│  Producing Party: St. Mary's Hospital                    │
│  Source Label Type: Medical Record Number (MRN)          │
│  Source Label: MRN-123456789                             │
│  Production Set: Initial Production                      │
│  Received Date: 11/02/2025                               │
│  Notes: Hospital records from St. Mary's Emergency       │
│         Department. Pages labeled with MRN numbers.      │
│                                                          │
│  🏷️  Our Bates Labeling                                 │
│  ─────────────────────────────────────────────────────  │
│  Our Bates Range: WICK-00010 to WICK-00054              │
│  Bates Labeled Version: ✓ Available                     │
│  Original Version: ✓ Preserved                          │
│                                                          │
│  [View Original] [View Bates Labeled] [Download]        │
└──────────────────────────────────────────────────────────┘
```

---

## Search & Filter Capabilities

### Multi-Field Search

```
Search Documents:
┌────────────────────────────────────────────────────────┐
│ Search by:                                             │
│ ○ Our Bates Number     (e.g., WICK-00001)             │
│ ○ Source Label         (e.g., MRN-123456, DEF-00001)  │
│ ○ Producing Party      (e.g., St. Mary's Hospital)    │
│ ○ Filename             (e.g., Medical_Records.pdf)    │
│ ○ Date Range           (e.g., 01/01/2024 - 12/31/2024)│
│                                                        │
│ [Search]                                               │
└────────────────────────────────────────────────────────┘
```

### Advanced Filters

```
Filter Documents:
☐ Show only documents with our Bates labels
☐ Show only opposing party documents
☐ Show only unlabeled documents

Producing Party:
☐ Internal
☐ Defendant Smith
☐ St. Mary's Hospital
☐ Allstate Insurance

Source Label Type:
☐ Bates Numbers
☐ Medical Record Numbers
☐ Claim/Policy Numbers
☐ Email IDs
☐ Unlabeled
```

---

## AI Analysis Integration

### Context-Aware Citations

When AI analyzes documents, it uses the appropriate identifier:

```
AI Analysis Output:

**Medical Timeline:**

1. **Initial Injury** (MRN-123456, Page 1)
   On January 15, 2024, patient presented to St. Mary's Emergency 
   Department with complaints of severe back pain.

2. **Treatment History** (MRN-123456, Pages 5-12)
   Medical records show ongoing treatment from January through March 2024.

3. **Defense Position** (DEF-00015, Page 3)
   Defendant's expert disputes causation, stating "pre-existing condition 
   is the primary factor."

4. **Insurance Coverage** (CLM-2024-5678, Page 1)
   Allstate claim file shows initial denial on February 1, 2024.

**Contradictions Identified:**

⚠️ **Medical vs. Defense Timeline**
- Hospital records (MRN-123456, Page 8) indicate injury occurred on 1/15/2024
- Defense statement (DEF-00020, Page 2) claims injury was on 1/20/2024
```

### AI Prompt Enhancement

```javascript
// AI receives context about document sources
const documentContext = documents.map(doc => ({
  filename: doc.filename,
  ourBates: doc.ourBatesBegin,
  sourceLabel: doc.sourceLabel,
  sourceType: doc.sourceType,
  producingParty: doc.producingParty,
  // AI knows which identifier to use in citations
  preferredCitation: doc.sourceLabel || doc.ourBatesBegin
}));
```

---

## Folder Organization

### Flexible Folder Structure

```
Case: Wick, John/
├── CoreText/
├── Documents/
│   ├── Original/
│   │   ├── 01-Medical Records/
│   │   │   ├── Internal/
│   │   │   │   └── Our_Medical_Summary.pdf (WICK-00001)
│   │   │   └── St_Marys_Hospital/
│   │   │       └── Hospital_Records.pdf (MRN-123456)
│   │   │
│   │   ├── 02-Medical Bills/
│   │   │   ├── Internal/
│   │   │   └── Allstate_Insurance/
│   │   │       └── Claim_File.pdf (CLM-2024-5678)
│   │   │
│   │   └── 04-Correspondence/
│   │       ├── Internal/
│   │       └── Defense_Counsel/
│   │           └── Defense_Response.pdf (DEF-00001)
│   │
│   └── Bates Labeled/
│       ├── 01-Medical Records/
│       │   └── Hospital_Records_Bates.pdf (WICK-00010)
│       │
│       └── 02-Medical Bills/
│           └── Claim_File_Bates.pdf (WICK-00050)
│
└── Opposing Production/
    ├── Defendant_Smith/
    │   ├── Initial_Production/
    │   │   └── Defense_Docs.pdf (DEF-00001 to DEF-00050)
    │   └── Supplemental_Production_1/
    │       └── Additional_Docs.pdf (DEF-00051 to DEF-00075)
    │
    ├── St_Marys_Hospital/
    │   └── Medical_Records/
    │       └── Hospital_Records.pdf (MRN-123456)
    │
    └── Allstate_Insurance/
        └── Claim_File/
            └── Insurance_Docs.pdf (CLM-2024-5678)
```

---

## Implementation Benefits

✅ **Maximum Flexibility** - Handles any labeling system  
✅ **Real-World Ready** - Matches actual litigation workflows  
✅ **Audit Trail** - Tracks document provenance completely  
✅ **Dual Numbering** - Maintains both source and our labels  
✅ **Smart Search** - Find documents by any identifier  
✅ **AI-Ready** - Proper citations in analysis  
✅ **Organization** - Clear folder structure by source  
✅ **Legal Compliance** - Preserves all original identifiers  

---

## Example Workflows

### Scenario 1: Hospital Records
1. Upload: Select "St. Mary's Hospital" as producing party
2. Source Type: "Medical Record Number (MRN)"
3. Source Label: "MRN-123456789"
4. Check "Apply our Bates" → Creates both versions
5. Result: Original preserved with MRN, Bates-labeled copy created

### Scenario 2: Defense Production
1. Upload: Select "Defendant Smith" as producing party
2. Source Type: "Bates Number"
3. Source Label: "DEF-00001" to "DEF-00050"
4. Uncheck "Apply our Bates" → Keep as-is
5. Result: Stored in Opposing Production folder with DEF numbers

### Scenario 3: Insurance Claim File
1. Upload: Select "Allstate Insurance" as producing party
2. Source Type: "Claim Number"
3. Source Label: "CLM-2024-5678"
4. Check "Apply our Bates" → Dual labeling
5. Result: Searchable by both CLM number and our Bates

---

## Next Steps

1. ✅ Get user confirmation on flexible approach
2. Update database schema with new fields
3. Build enhanced upload dialog
4. Update documents table display
5. Implement multi-field search
6. Integrate with AI analysis
7. Test with real-world document variety

