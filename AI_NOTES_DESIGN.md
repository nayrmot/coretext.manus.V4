# AI Document Review - Notes Storage & Bates Linking Design

## Executive Summary

This document outlines the database schema, data structures, and architecture for storing AI-generated notes with precise Bates-level page references. The design supports:

- **Granular linking**: Notes can reference specific Bates-labeled pages, page ranges, or entire documents
- **Structured storage**: Separate tables for analyses, findings, and Bates citations
- **Bidirectional navigation**: Jump from note → document page, or document page → related notes
- **Rich metadata**: Track AI provider, cost, confidence, user edits, and approval status
- **Scalability**: Designed to handle thousands of documents and analyses per case

---

## Database Schema

### Table 1: `aiAnalyses`
**Purpose**: Top-level container for each AI analysis session

```typescript
export const aiAnalyses = mysqlTable("aiAnalyses", {
  id: int("id").autoincrement().primaryKey(),
  
  // Case & Document Context
  caseId: int("caseId").notNull(),
  documentSetId: int("documentSetId"), // NULL if ad-hoc selection
  documentIds: text("documentIds").notNull(), // JSON array: [1, 5, 12, 23]
  
  // Analysis Configuration
  analysisType: varchar("analysisType", { length: 100 }).notNull(), 
    // "medical_review", "timeline", "contradictions", "custom", etc.
  customPrompt: text("customPrompt"), // User's custom instructions
  templateId: int("templateId"), // Reference to saved template
  
  // AI Provider Details
  aiProvider: varchar("aiProvider", { length: 50 }).notNull(), 
    // "manus", "openai-gpt4", "claude-3", "gemini-pro"
  aiModel: varchar("aiModel", { length: 100 }), // "gpt-4-turbo-preview"
  temperature: decimal("temperature", { precision: 3, scale: 2 }), // 0.7
  
  // Results & Metadata
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).notNull(),
  rawResponse: text("rawResponse"), // Full AI response (markdown/JSON)
  summary: text("summary"), // Executive summary
  keyFindings: text("keyFindings"), // JSON array of key points
  
  // Cost & Performance
  tokensUsed: int("tokensUsed"),
  costUsd: decimal("costUsd", { precision: 10, scale: 4 }), // $0.0450
  processingTimeMs: int("processingTimeMs"),
  
  // User Interaction
  createdBy: int("createdBy").notNull(),
  approvedBy: int("approvedBy"), // NULL if not yet approved
  approvedAt: timestamp("approvedAt"),
  isArchived: int("isArchived").default(0).notNull(),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
```

**Example Row**:
```json
{
  "id": 42,
  "caseId": 1,
  "documentSetId": 5,
  "documentIds": "[12, 15, 18, 23]",
  "analysisType": "medical_review",
  "customPrompt": "Focus on causation and pre-existing conditions",
  "aiProvider": "openai-gpt4",
  "aiModel": "gpt-4-turbo-preview",
  "status": "completed",
  "summary": "Patient's medical history shows clear causation...",
  "tokensUsed": 12450,
  "costUsd": 0.0623,
  "createdBy": 1,
  "createdAt": "2025-11-02T14:30:00Z"
}
```

---

### Table 2: `aiFindings`
**Purpose**: Individual findings/notes extracted from AI analysis

```typescript
export const aiFindings = mysqlTable("aiFindings", {
  id: int("id").autoincrement().primaryKey(),
  
  // Parent Analysis
  analysisId: int("analysisId").notNull(),
  
  // Finding Content
  findingType: varchar("findingType", { length: 50 }).notNull(),
    // "key_fact", "contradiction", "timeline_event", "issue", "recommendation", "question"
  title: varchar("title", { length: 500 }), // "Contradictory pain levels"
  content: text("content").notNull(), // Full finding text (markdown supported)
  
  // Importance & Categorization
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]),
  category: varchar("category", { length: 100 }), 
    // "causation", "damages", "liability", "timeline", "medical", etc.
  tags: text("tags"), // JSON array: ["pre-existing", "credibility"]
  
  // AI Metadata
  confidence: decimal("confidence", { precision: 5, scale: 4 }), // 0.9250 (92.5%)
  aiReasoning: text("aiReasoning"), // Why AI flagged this
  
  // User Interaction
  isUserEdited: int("isUserEdited").default(0).notNull(),
  userNotes: text("userNotes"), // Human annotations
  status: mysqlEnum("status", ["pending", "accepted", "rejected", "flagged"]).default("pending"),
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  
  // Ordering
  displayOrder: int("displayOrder"), // For custom sorting
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
```

**Example Row**:
```json
{
  "id": 156,
  "analysisId": 42,
  "findingType": "contradiction",
  "title": "Inconsistent pain level descriptions",
  "content": "Initial ER visit describes pain as 'mild discomfort' but follow-up visit 3 days later describes 'severe, debilitating pain'. No intervening incident documented.",
  "severity": "high",
  "category": "credibility",
  "tags": "[\"pain_levels\", \"inconsistency\"]",
  "confidence": 0.8750,
  "status": "accepted",
  "displayOrder": 1
}
```

---

### Table 3: `batesCitations`
**Purpose**: Links findings to specific Bates-labeled pages

```typescript
export const batesCitations = mysqlTable("batesCitations", {
  id: int("id").autoincrement().primaryKey(),
  
  // Parent Finding
  findingId: int("findingId").notNull(),
  
  // Document Reference
  documentId: int("documentId").notNull(),
  
  // Bates-Level Reference (Multiple Options)
  batesNumber: varchar("batesNumber", { length: 50 }), // "WICK-PLTF-00023"
  batesStart: varchar("batesStart", { length: 50 }), // For ranges: "WICK-PLTF-00023"
  batesEnd: varchar("batesEnd", { length: 50 }), // For ranges: "WICK-PLTF-00027"
  
  // Page-Level Reference
  pageNumber: int("pageNumber"), // Physical page number in PDF (1-based)
  pageNumberEnd: int("pageNumberEnd"), // For multi-page references
  
  // Citation Context
  citationType: mysqlEnum("citationType", ["exact_quote", "paraphrase", "reference", "context"]).notNull(),
  quotedText: text("quotedText"), // Exact text from the page (if applicable)
  contextBefore: text("contextBefore"), // Surrounding text for context
  contextAfter: text("contextAfter"),
  
  // Location on Page (Optional - for future highlighting)
  pageRegion: text("pageRegion"), // JSON: {"x": 100, "y": 200, "width": 400, "height": 50}
  
  // Display
  displayText: varchar("displayText", { length: 500 }), 
    // How to show this citation: "See WICK-PLTF-00023, page 2"
  
  // Ordering
  citationOrder: int("citationOrder"), // Order within the finding (1st citation, 2nd, etc.)
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
```

**Example Rows**:

**Single Page Citation**:
```json
{
  "id": 1,
  "findingId": 156,
  "documentId": 12,
  "batesNumber": "WICK-PLTF-00023",
  "pageNumber": 1,
  "citationType": "exact_quote",
  "quotedText": "Patient reports mild discomfort in neck region",
  "displayText": "WICK-PLTF-00023, p.1",
  "citationOrder": 1
}
```

**Page Range Citation**:
```json
{
  "id": 2,
  "findingId": 156,
  "documentId": 15,
  "batesStart": "WICK-PLTF-00031",
  "batesEnd": "WICK-PLTF-00033",
  "pageNumber": 1,
  "pageNumberEnd": 3,
  "citationType": "reference",
  "displayText": "WICK-PLTF-00031-00033",
  "citationOrder": 2
}
```

---

### Table 4: `analysisDocuments`
**Purpose**: Junction table linking analyses to documents (for efficient queries)

```typescript
export const analysisDocuments = mysqlTable("analysisDocuments", {
  id: int("id").autoincrement().primaryKey(),
  analysisId: int("analysisId").notNull(),
  documentId: int("documentId").notNull(),
  
  // Document state at time of analysis
  batesStart: varchar("batesStart", { length: 50 }),
  batesEnd: varchar("batesEnd", { length: 50 }),
  pageCount: int("pageCount"),
  category: varchar("category", { length: 100 }),
  
  // Analysis-specific metadata
  relevanceScore: decimal("relevanceScore", { precision: 5, scale: 4 }), 
    // How relevant was this doc to the analysis? (AI-generated)
  citationCount: int("citationCount"), // How many times cited in findings
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
```

---

### Table 5: `documentSets`
**Purpose**: Save document selections for reuse

```typescript
export const documentSets = mysqlTable("documentSets", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull(),
  
  name: varchar("name", { length: 255 }).notNull(), // "Medical Records - Plaintiff"
  description: text("description"),
  
  documentIds: text("documentIds").notNull(), // JSON array: [1, 5, 12, 23]
  
  // Metadata
  documentCount: int("documentCount"),
  totalPages: int("totalPages"),
  batesRange: varchar("batesRange", { length: 100 }), // "WICK-PLTF-00001 to WICK-PLTF-00156"
  
  // Organization
  setType: varchar("setType", { length: 50 }), 
    // "medical", "discovery", "communications", "custom"
  isTemplate: int("isTemplate").default(0), // Firm-wide template?
  
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
```

---

### Table 6: `analysisTemplates`
**Purpose**: Reusable analysis configurations

```typescript
export const analysisTemplates = mysqlTable("analysisTemplates", {
  id: int("id").autoincrement().primaryKey(),
  
  name: varchar("name", { length: 255 }).notNull(), // "Medical Causation Review"
  description: text("description"),
  
  // Template Configuration
  analysisType: varchar("analysisType", { length: 100 }).notNull(),
  promptTemplate: text("promptTemplate").notNull(), 
    // "Review these medical records and analyze causation. Focus on: {{focus_areas}}"
  
  // AI Settings
  recommendedProvider: varchar("recommendedProvider", { length: 50 }),
  recommendedModel: varchar("recommendedModel", { length: 100 }),
  temperature: decimal("temperature", { precision: 3, scale: 2 }),
  
  // Output Structure
  expectedFindings: text("expectedFindings"), 
    // JSON array of expected finding types: ["causation", "timeline", "gaps"]
  
  // Sharing
  isPublic: int("isPublic").default(0), // Firm-wide?
  createdBy: int("createdBy").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
```

---

## Data Flow Architecture

### 1. Creating an Analysis

```
User Action: Select documents → Click "Analyze with AI"
    ↓
Frontend: Collect selection + prompt + settings
    ↓
Backend: Create aiAnalyses record (status: "processing")
    ↓
AI Service: 
  - Fetch document text + metadata
  - Build prompt with Bates context
  - Call AI API
  - Parse response
    ↓
Backend: 
  - Update aiAnalyses (status: "completed", rawResponse, summary)
  - Create aiFindings records (one per finding)
  - Parse Bates references from AI response
  - Create batesCitations records
  - Create analysisDocuments junction records
    ↓
Frontend: Display results with clickable Bates links
```

### 2. AI Response Parsing

**AI Prompt Structure**:
```
You are analyzing legal documents for Case: Wick, John.

Documents provided:
1. Medical Record - ER Visit (WICK-PLTF-00023 to WICK-PLTF-00025, 3 pages)
2. Follow-up Visit Notes (WICK-PLTF-00031 to WICK-PLTF-00035, 5 pages)

Task: Review for causation and timeline.

IMPORTANT: When referencing specific information, cite the exact Bates 
number using this format: [BATES:WICK-PLTF-00023] or for ranges 
[BATES:WICK-PLTF-00023-00025]

Provide your analysis in this structure:
{
  "summary": "...",
  "findings": [
    {
      "type": "key_fact|contradiction|timeline_event|issue",
      "title": "...",
      "content": "...",
      "severity": "low|medium|high|critical",
      "citations": ["WICK-PLTF-00023", "WICK-PLTF-00031-00033"]
    }
  ]
}
```

**AI Response Example**:
```json
{
  "summary": "Medical records show clear timeline of injury progression with documented causation.",
  "findings": [
    {
      "type": "timeline_event",
      "title": "Initial injury presentation",
      "content": "Patient presented to ER on 3/15/2024 with neck pain following motor vehicle accident. Examination showed limited range of motion and tenderness at C5-C6.",
      "severity": "medium",
      "citations": ["WICK-PLTF-00023"]
    },
    {
      "type": "contradiction",
      "title": "Inconsistent pain descriptions",
      "content": "Initial visit describes pain as 'mild' [BATES:WICK-PLTF-00023] but follow-up 3 days later describes 'severe, debilitating' [BATES:WICK-PLTF-00031]. No documented incident between visits.",
      "severity": "high",
      "citations": ["WICK-PLTF-00023", "WICK-PLTF-00031"]
    }
  ]
}
```

**Backend Parsing Logic**:
```typescript
async function parseAIResponse(analysisId: number, aiResponse: any) {
  // 1. Store raw response
  await db.update(aiAnalyses)
    .set({ rawResponse: JSON.stringify(aiResponse), summary: aiResponse.summary })
    .where(eq(aiAnalyses.id, analysisId));
  
  // 2. Create findings
  for (const [index, finding] of aiResponse.findings.entries()) {
    const findingId = await db.insert(aiFindings).values({
      analysisId,
      findingType: finding.type,
      title: finding.title,
      content: finding.content,
      severity: finding.severity,
      displayOrder: index + 1,
    }).returning({ id: aiFindings.id });
    
    // 3. Parse and create citations
    for (const [citIndex, citation] of finding.citations.entries()) {
      const { documentId, batesStart, batesEnd, pageNumber } = 
        await parseBatesReference(citation);
      
      await db.insert(batesCitations).values({
        findingId: findingId.id,
        documentId,
        batesNumber: batesStart,
        batesStart,
        batesEnd,
        pageNumber,
        citationType: "reference",
        displayText: citation,
        citationOrder: citIndex + 1,
      });
    }
  }
}

async function parseBatesReference(batesRef: string) {
  // "WICK-PLTF-00023" or "WICK-PLTF-00023-00025"
  const isRange = batesRef.includes('-', batesRef.lastIndexOf('-') + 1);
  
  if (isRange) {
    const [start, end] = batesRef.split('-').slice(-2);
    const batesStart = batesRef.substring(0, batesRef.lastIndexOf('-'));
    const batesEnd = batesStart.substring(0, batesStart.lastIndexOf('-') + 1) + end;
    
    // Look up document and page numbers
    const doc = await db.select().from(documents)
      .where(eq(documents.batesStart, batesStart))
      .limit(1);
    
    return {
      documentId: doc[0].id,
      batesStart,
      batesEnd,
      pageNumber: 1, // Calculate from batesStart
    };
  } else {
    // Single Bates number
    const doc = await db.select().from(documents)
      .where(
        and(
          lte(documents.batesStart, batesRef),
          gte(documents.batesEnd, batesRef)
        )
      )
      .limit(1);
    
    // Calculate page number within document
    const pageNumber = calculatePageFromBates(
      batesRef, 
      doc[0].batesStart, 
      doc[0].pageCount
    );
    
    return {
      documentId: doc[0].id,
      batesNumber: batesRef,
      batesStart: batesRef,
      batesEnd: batesRef,
      pageNumber,
    };
  }
}
```

---

## Query Patterns

### Get All Findings for an Analysis (with Citations)

```typescript
const findings = await db
  .select({
    finding: aiFindings,
    citations: batesCitations,
    document: documents,
  })
  .from(aiFindings)
  .leftJoin(batesCitations, eq(batesCitations.findingId, aiFindings.id))
  .leftJoin(documents, eq(documents.id, batesCitations.documentId))
  .where(eq(aiFindings.analysisId, analysisId))
  .orderBy(aiFindings.displayOrder, batesCitations.citationOrder);

// Group by finding
const groupedFindings = findings.reduce((acc, row) => {
  const findingId = row.finding.id;
  if (!acc[findingId]) {
    acc[findingId] = {
      ...row.finding,
      citations: [],
    };
  }
  if (row.citations) {
    acc[findingId].citations.push({
      ...row.citations,
      document: row.document,
    });
  }
  return acc;
}, {});
```

### Find All Notes Referencing a Specific Bates Number

```typescript
const notes = await db
  .select({
    finding: aiFindings,
    citation: batesCitations,
    analysis: aiAnalyses,
  })
  .from(batesCitations)
  .innerJoin(aiFindings, eq(aiFindings.id, batesCitations.findingId))
  .innerJoin(aiAnalyses, eq(aiAnalyses.id, aiFindings.analysisId))
  .where(
    or(
      eq(batesCitations.batesNumber, "WICK-PLTF-00023"),
      and(
        lte(batesCitations.batesStart, "WICK-PLTF-00023"),
        gte(batesCitations.batesEnd, "WICK-PLTF-00023")
      )
    )
  )
  .orderBy(aiAnalyses.createdAt);
```

### Get Analysis History for a Case

```typescript
const history = await db
  .select({
    analysis: aiAnalyses,
    findingCount: count(aiFindings.id),
    documentCount: count(analysisDocuments.id),
  })
  .from(aiAnalyses)
  .leftJoin(aiFindings, eq(aiFindings.analysisId, aiAnalyses.id))
  .leftJoin(analysisDocuments, eq(analysisDocuments.analysisId, aiAnalyses.id))
  .where(eq(aiAnalyses.caseId, caseId))
  .groupBy(aiAnalyses.id)
  .orderBy(desc(aiAnalyses.createdAt));
```

---

## Frontend Data Structures

### Analysis Results Display

```typescript
interface AnalysisResult {
  id: number;
  caseId: number;
  analysisType: string;
  summary: string;
  aiProvider: string;
  costUsd: number;
  createdAt: Date;
  findings: Finding[];
}

interface Finding {
  id: number;
  findingType: "key_fact" | "contradiction" | "timeline_event" | "issue";
  title: string;
  content: string; // Markdown with embedded Bates references
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  confidence: number;
  citations: Citation[];
  userNotes?: string;
  status: "pending" | "accepted" | "rejected";
}

interface Citation {
  id: number;
  documentId: number;
  batesNumber?: string;
  batesStart?: string;
  batesEnd?: string;
  pageNumber?: number;
  citationType: "exact_quote" | "paraphrase" | "reference";
  quotedText?: string;
  displayText: string;
  document: {
    id: number;
    fileName: string;
    category: string;
    batesStart: string;
    batesEnd: string;
  };
}
```

### Rendering Findings with Clickable Bates Links

```tsx
function FindingCard({ finding }: { finding: Finding }) {
  // Parse content and convert Bates references to clickable links
  const renderContent = (content: string) => {
    // Replace [BATES:WICK-PLTF-00023] with clickable links
    const batesPattern = /\[BATES:([\w-]+)\]/g;
    const parts = content.split(batesPattern);
    
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        // This is a Bates number
        const citation = finding.citations.find(
          c => c.batesNumber === part || c.batesStart === part
        );
        return (
          <BatesLink 
            key={index} 
            batesNumber={part}
            citation={citation}
          />
        );
      }
      return <span key={index}>{part}</span>;
    });
  };
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{finding.title}</CardTitle>
          <Badge variant={getSeverityVariant(finding.severity)}>
            {finding.severity}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="prose">
          {renderContent(finding.content)}
        </div>
        
        {finding.citations.length > 0 && (
          <div className="mt-4 border-t pt-4">
            <h4 className="text-sm font-semibold mb-2">Citations:</h4>
            <div className="flex flex-wrap gap-2">
              {finding.citations.map(citation => (
                <BatesCitationChip 
                  key={citation.id} 
                  citation={citation}
                />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BatesLink({ batesNumber, citation }: { batesNumber: string, citation?: Citation }) {
  const handleClick = () => {
    if (citation) {
      // Open document viewer at specific page
      openDocumentViewer(citation.documentId, citation.pageNumber);
    }
  };
  
  return (
    <button
      onClick={handleClick}
      className="text-blue-600 hover:text-blue-800 underline font-mono"
      title={citation ? `Jump to ${citation.document.fileName}, page ${citation.pageNumber}` : undefined}
    >
      {batesNumber}
    </button>
  );
}
```

---

## Bidirectional Navigation

### From Note → Document Page

```typescript
// User clicks Bates link in finding
function openDocumentViewer(documentId: number, pageNumber: number) {
  // Open PDF viewer modal
  setViewerState({
    documentId,
    pageNumber,
    highlightBates: true, // Highlight the Bates number on page
  });
}
```

### From Document Page → Related Notes

```typescript
// When viewing a document, show related notes in sidebar
function DocumentViewer({ documentId, currentPage }: Props) {
  const currentBates = calculateBatesForPage(documentId, currentPage);
  
  const { data: relatedNotes } = trpc.aiAnalysis.getNotesForBates.useQuery({
    batesNumber: currentBates,
  });
  
  return (
    <div className="flex">
      <div className="flex-1">
        <PDFViewer documentId={documentId} page={currentPage} />
      </div>
      
      <div className="w-96 border-l p-4">
        <h3 className="font-semibold mb-4">
          Notes for {currentBates}
        </h3>
        {relatedNotes?.map(note => (
          <NoteCard key={note.id} note={note} compact />
        ))}
      </div>
    </div>
  );
}
```

---

## Export Formats

### PDF Export with Bates Hyperlinks

```typescript
async function exportAnalysisToPDF(analysisId: number) {
  const analysis = await getAnalysisWithFindings(analysisId);
  
  const pdfDoc = await PDFDocument.create();
  
  // Cover page
  addCoverPage(pdfDoc, analysis);
  
  // Table of contents
  addTableOfContents(pdfDoc, analysis.findings);
  
  // Findings (each finding on new page)
  for (const finding of analysis.findings) {
    const page = pdfDoc.addPage();
    
    // Title
    page.drawText(finding.title, { size: 18, y: 750 });
    
    // Content with Bates links
    const contentWithLinks = await renderContentWithHyperlinks(
      page, 
      finding.content, 
      finding.citations
    );
    
    // Citations section
    page.drawText("Citations:", { size: 12, y: 200 });
    finding.citations.forEach((citation, index) => {
      const y = 180 - (index * 20);
      
      // Create hyperlink to document
      const link = pdfDoc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [50, y, 200, y + 15],
        Border: [0, 0, 0],
        A: {
          Type: 'Action',
          S: 'URI',
          URI: PDFString.of(`file:///${citation.document.batesLabeledPath}`),
        },
      });
      
      page.drawText(citation.displayText, { 
        size: 10, 
        y, 
        color: rgb(0, 0, 1) // Blue for links
      });
    });
  }
  
  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}
```

---

## Performance Considerations

### Indexing Strategy

```sql
-- Fast lookup by Bates number
CREATE INDEX idx_bates_citations_bates ON batesCitations(batesNumber);
CREATE INDEX idx_bates_citations_range ON batesCitations(batesStart, batesEnd);

-- Fast lookup by finding
CREATE INDEX idx_bates_citations_finding ON batesCitations(findingId);

-- Fast lookup by document
CREATE INDEX idx_bates_citations_document ON batesCitations(documentId);

-- Fast lookup of analyses by case
CREATE INDEX idx_ai_analyses_case ON aiAnalyses(caseId, createdAt DESC);

-- Fast lookup of findings by analysis
CREATE INDEX idx_ai_findings_analysis ON aiFindings(analysisId, displayOrder);
```

### Caching Strategy

```typescript
// Cache frequently accessed analyses
const analysisCache = new Map<number, AnalysisResult>();

// Cache Bates → Document lookups
const batesLookupCache = new Map<string, { documentId: number, pageNumber: number }>();

// Invalidate cache when documents change
function onDocumentUpdate(documentId: number) {
  // Clear relevant caches
  analysisCache.clear(); // Or selectively clear
  batesLookupCache.clear();
}
```

---

## Future Enhancements

### 1. Page-Level Highlighting
Store exact coordinates of referenced text for visual highlighting in PDF viewer

### 2. Version Control
Track changes to findings when user edits AI-generated notes

### 3. Collaborative Annotations
Multiple users can add notes to same finding

### 4. Smart Linking
AI automatically detects and links related findings across analyses

### 5. Citation Validation
Verify all Bates references are valid and documents still exist

---

## Summary

This design provides:

✅ **Granular Bates-level linking** - Notes reference specific pages, not just documents  
✅ **Structured storage** - Separate tables for analyses, findings, and citations  
✅ **Bidirectional navigation** - Jump from note to page, or page to notes  
✅ **Rich metadata** - Track AI provider, confidence, user edits, approval status  
✅ **Scalability** - Optimized indexes for fast queries  
✅ **Flexibility** - Support for ranges, quotes, paraphrases, and context  
✅ **Export-ready** - Data structure supports PDF/Word export with hyperlinks  

The schema is designed to grow with the system while maintaining performance and usability.
