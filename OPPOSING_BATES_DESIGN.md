# Handling Opposing Party Bates Labels - Design Document

## Problem Statement

During litigation, parties frequently receive documents from opposing counsel that are already Bates-labeled with the opposing party's numbering scheme (e.g., "DEF-00001", "PLT-RESP-00123"). 

**Current Issue:** Our system automatically applies our own Bates labels to all documents, which would:
- Obscure the original opposing party Bates numbers
- Make it impossible to reference documents using the opposing party's numbering
- Violate legal best practices for document handling

## Legal Best Practices

1. **Preserve Original Bates Numbers**: Never remove or obscure opposing party Bates labels
2. **Dual Numbering**: Maintain both the original Bates number AND your own internal tracking number
3. **Citation Requirements**: Legal documents must cite opposing party documents using their original Bates numbers
4. **Audit Trail**: Track which party produced which documents

## Proposed Solution

### Option 1: **Dual Bates System** (RECOMMENDED)

Store both the opposing party's original Bates number and optionally apply our own internal tracking number.

**Database Schema Changes:**
```sql
ALTER TABLE documents ADD COLUMN:
- producingParty VARCHAR(50)  -- "Plaintiff", "Defendant", "Third Party", "Internal"
- originalBatesNumber VARCHAR(100)  -- Opposing party's Bates number (if exists)
- originalBatesBegin VARCHAR(50)  -- First page of opposing Bates range
- originalBatesEnd VARCHAR(50)  -- Last page of opposing Bates range
- applyOurBates BOOLEAN DEFAULT true  -- Whether to apply our Bates labels
```

**Workflow:**

1. **During Upload:**
   - Add "Producing Party" dropdown: Internal / Plaintiff / Defendant / Third Party
   - If "Internal" → Apply our Bates labels (current behavior)
   - If "Opposing Party" → Show additional fields:
     * "Original Bates Number" (text input or auto-detect from PDF)
     * "Skip Our Bates Labeling" checkbox (default: checked)

2. **Document Storage:**
   - **Internal Documents**: Store in `Original/` and `Bates Labeled/` folders
   - **Opposing Party Documents**: Store in `Original/` folder only (preserve as-is)
   - Optional: Create `Opposing Production/[Party Name]/` folder structure

3. **Document Display:**
   ```
   Documents Table Columns:
   - Filename
   - Producing Party (badge: "Internal" / "Defense" / "Plaintiff")
   - Our Bates # (if applied)
   - Original Bates # (if from opposing party)
   - Category
   - Pages
   - Uploaded
   ```

4. **Search & Reference:**
   - Search by either our Bates number OR original Bates number
   - AI analysis can reference documents using appropriate Bates number
   - Export includes both numbering schemes

### Option 2: **Separate Document Collections**

Create separate workflows for internal vs. opposing party documents.

**Pros:**
- Clear separation of document sources
- Simpler logic

**Cons:**
- More complex UI
- Harder to analyze documents together

---

## Recommended Implementation (Option 1)

### Phase 1: Database & Backend
1. Add new columns to `documents` table
2. Update document upload endpoint to accept `producingParty` and `originalBatesNumber`
3. Modify Bates labeling logic to skip when `applyOurBates = false`
4. Update document queries to return new fields

### Phase 2: Upload UI
1. Add "Producing Party" dropdown to upload dialog
2. Show/hide "Original Bates Number" field based on selection
3. Add "Apply Our Bates Labels" checkbox (for edge cases)
4. Add visual indicators during upload

### Phase 3: Display & Organization
1. Add "Producing Party" column to documents table
2. Add "Original Bates #" column
3. Add filter by producing party
4. Update folder organization to separate opposing party docs

### Phase 4: Search & AI Integration
1. Extend Bates search to include original Bates numbers
2. Update AI analysis to use appropriate Bates references
3. Add producing party context to AI prompts

---

## User Interface Mockup

### Upload Dialog (Opposing Party Selected):

```
┌─────────────────────────────────────────────┐
│  Upload Documents                           │
├─────────────────────────────────────────────┤
│                                             │
│  Producing Party: [Defendant ▼]            │
│                                             │
│  ⚠️  These documents are already Bates     │
│     labeled by the opposing party          │
│                                             │
│  Original Bates Number Range (Optional):   │
│  ┌─────────────┐  to  ┌─────────────┐     │
│  │ DEF-00001   │      │ DEF-00025   │     │
│  └─────────────┘      └─────────────┘     │
│                                             │
│  ☐ Also apply our Bates labels             │
│     (Creates duplicate with our numbering) │
│                                             │
│  Category: [Discovery Documents ▼]         │
│                                             │
│  [Select Files]  [Upload]  [Cancel]        │
└─────────────────────────────────────────────┘
```

### Documents Table:

```
┌──────────────────────────────────────────────────────────────────┐
│ Filename                    │ Party    │ Our Bates │ Orig Bates │
├──────────────────────────────────────────────────────────────────┤
│ Medical Records.pdf         │ Internal │ WICK-00001│     -      │
│ Defense Response.pdf        │ Defense  │     -     │ DEF-00001  │
│ Plaintiff Exhibits.pdf      │ Internal │ WICK-00010│     -      │
│ Third Party Subpoena.pdf    │ 3rd Party│     -     │ TPD-00050  │
└──────────────────────────────────────────────────────────────────┘
```

---

## Edge Cases & Considerations

### 1. **Auto-Detection of Existing Bates Numbers**
- Use OCR to detect if PDF already has Bates labels
- Suggest original Bates range to user
- Let user confirm or override

### 2. **Mixed Documents**
- User uploads batch with both internal and opposing party docs
- Solution: Process individually or add batch classification

### 3. **Multiple Opposing Parties**
- Track which specific party produced documents
- Add "Produced By" field: "Defendant Smith", "Defendant Jones", etc.

### 4. **Re-Batesing Opposing Documents**
- Some firms want to apply their own Bates to ALL documents
- Solution: "Apply Our Bates Labels" checkbox option

### 5. **Citation in AI Analysis**
- AI should reference opposing party docs using their original Bates
- Example: "According to DEF-00015, the defendant admits..."

---

## Migration Plan

### Existing Documents
- All existing documents assumed to be "Internal" with `producingParty = "Internal"`
- No data loss or changes to existing workflow

### Backward Compatibility
- If `producingParty` is NULL → treat as "Internal"
- If `originalBatesNumber` is NULL → no opposing party Bates exists

---

## Benefits

✅ **Legal Compliance**: Preserves original Bates numbers  
✅ **Flexibility**: Can apply our Bates to opposing docs if needed  
✅ **Organization**: Clear separation of document sources  
✅ **Search**: Find documents by either numbering scheme  
✅ **AI Analysis**: Proper citation of opposing party documents  
✅ **Audit Trail**: Track document provenance  

---

## Next Steps

1. Get user confirmation on approach
2. Update database schema
3. Modify upload workflow
4. Update document display
5. Extend search functionality
6. Test with real opposing party documents

