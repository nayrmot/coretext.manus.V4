import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { Upload, FileText, Search, Filter, Eye, Download, Trash2, FileDown } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

// Helper function to export table data as CSV
function exportToCSV(data: any[], queueItems: any[], filename: string) {
  console.log('exportToCSV called with:', { dataLength: data.length, queueLength: queueItems.length, filename });
  
  // Combine queue items and processed documents
  const allRows = [
    ...queueItems.map(item => ({
      fileName: item.filename,
      batesBegin: 'Pending',
      batesEnd: '-',
      pages: '-',
      category: item.suggestedCategory || 'Awaiting Classification',
      status: item.status,
      uploaded: new Date(item.createdAt).toLocaleDateString()
    })),
    ...data.map(item => ({
      fileName: item.document.filename,
      batesBegin: item.document.batesStart || '-',
      batesEnd: item.document.batesEnd || '-',
      pages: item.document.pageCount || '1',
      category: item.category?.categoryName || 'Uncategorized',
      status: 'processed',
      uploaded: item.document.createdAt ? new Date(item.document.createdAt).toLocaleDateString() : '-'
    }))
  ];

  // Create CSV header
  const headers = ['File Name', 'Bates Begin', 'Bates End', 'Pages', 'Category', 'Status', 'Uploaded'];
  
  // Create CSV rows
  const csvContent = [
    headers.join(','),
    ...allRows.map(row => 
      [row.fileName, row.batesBegin, row.batesEnd, row.pages, row.category, row.status, row.uploaded]
        .map(field => `"${field}"`) // Wrap in quotes to handle commas in filenames
        .join(',')
    )
  ].join('\n');
  
  console.log('CSV Content generated:', csvContent.substring(0, 200) + '...');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Helper function to get status badge color
function getStatusColor(status: string) {
  switch (status) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'processing':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export default function Documents() {
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");  
  const { data: cases } = trpc.cases.list.useQuery();
  const { data: documents, isLoading, refetch } = trpc.documents.list.useQuery(
    { caseId: Number(selectedCase) },
    { enabled: !!selectedCase }
  );
  
  // Also fetch processing queue items for this case
  const [queueItems, setQueueItems] = useState<any[]>([]);
  
  // Fetch queue items when case is selected
  useEffect(() => {
    if (selectedCase) {
      fetch(`/api/processing/queue/${selectedCase}`)
        .then(res => res.json())
        .then(data => setQueueItems(data.items || []))
        .catch(err => console.error('Failed to fetch queue:', err));
    } else {
      setQueueItems([]);
    }
  }, [selectedCase]);

  const filteredDocuments = documents?.filter((item) => {
    const matchesSearch = item.document.filename.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || item.document.categoryId?.toString() === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
            <p className="text-muted-foreground mt-2">
              Upload and manage case documents
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              size="lg" 
              variant="outline"
              disabled={!selectedCase || (!filteredDocuments?.length && !queueItems.length)}
              onClick={() => {
                const caseName = cases?.find(c => c.id.toString() === selectedCase)?.clientName || 'case';
                const filename = `${caseName.replace(/\s+/g, '_')}_documents_${new Date().toISOString().split('T')[0]}.csv`;
                exportToCSV(filteredDocuments || [], queueItems, filename);
                toast.success('Document list exported to CSV');
              }}
            >
              <FileDown className="mr-2 h-5 w-5" />
              Export CSV
            </Button>
            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button size="lg" disabled={!selectedCase}>
                  <Upload className="mr-2 h-5 w-5" />
                  Upload Documents
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <UploadDocumentsForm
                  caseId={selectedCase ? Number(selectedCase) : undefined}
                  onSuccess={() => {
                    setIsUploadDialogOpen(false);
                    refetch();
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Case Selector */}
        <Card>
          <CardHeader>
            <CardTitle>Select Case</CardTitle>
            <CardDescription>Choose a case to view and upload documents</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedCase} onValueChange={setSelectedCase}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a case..." />
              </SelectTrigger>
              <SelectContent>
                {cases?.map((c) => (
                  <SelectItem key={c.id} value={c.id.toString()}>
                    {c.clientName} - {c.caseNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {selectedCase && (
          <>
            {/* Filters */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Filter className="h-5 w-5 text-muted-foreground" />
                  <CardTitle className="text-lg">Filters</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search documents..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="1">Medical Records</SelectItem>
                      <SelectItem value="2">Medical Bills</SelectItem>
                      <SelectItem value="3">Legal Pleadings</SelectItem>
                      <SelectItem value="4">Correspondence</SelectItem>
                      <SelectItem value="5">Discovery Documents</SelectItem>
                      <SelectItem value="6">Expert Reports</SelectItem>
                      <SelectItem value="7">Photographs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Documents Table */}
            {isLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                Loading documents...
              </div>
            ) : (filteredDocuments && filteredDocuments.length > 0) || queueItems.length > 0 ? (
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Bates Begin</TableHead>
                        <TableHead>Bates End</TableHead>
                        <TableHead>Pages</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* Show processing queue items first */}
                      {queueItems.map((queueItem) => (
                        <TableRow key={`queue-${queueItem.id}`} className="hover:bg-accent/50 bg-yellow-50">
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-yellow-600" />
                              {queueItem.filename}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            Pending
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            -
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            -
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-yellow-100">
                              {queueItem.suggestedCategory || "Awaiting Classification"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(queueItem.status)}>
                              {queueItem.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(queueItem.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={async () => {
                                try {
                                  toast.info('Processing document...');
                                  const response = await fetch(`/api/processing/process/${queueItem.id}`, {
                                    method: 'POST'
                                  });
                                  const result = await response.json();
                                  if (result.success) {
                                    toast.success('Document processed successfully!');
                                    refetch();
                                    // Refresh queue items
                                    const queueRes = await fetch(`/api/processing/queue/${selectedCase}`);
                                    const queueData = await queueRes.json();
                                    setQueueItems(queueData.items || []);
                                  } else {
                                    toast.error(result.error || 'Processing failed');
                                  }
                                } catch (error) {
                                  toast.error('Failed to process document');
                                }
                              }}
                            >
                              Process Now
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {/* Show processed documents */}
                      {filteredDocuments?.map((item) => (
                        <TableRow key={item.document.id} className="hover:bg-accent/50">
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-blue-600" />
                              {item.document.filename}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {item.document.batesStart || "-"}
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {item.document.batesEnd || "-"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {item.document.pageCount || 1}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {item.category?.categoryName || "Uncategorized"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-green-100 text-green-800">
                              processed
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {item.document.createdAt ? new Date(item.document.createdAt).toLocaleDateString() : "-"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">
                    {searchTerm || categoryFilter !== "all"
                      ? "No documents found matching your filters."
                      : "No documents yet. Upload your first document to get started."}
                  </p>
                  {!searchTerm && categoryFilter === "all" && (
                    <Button onClick={() => setIsUploadDialogOpen(true)}>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Documents
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}

        {!selectedCase && (
          <Card>
            <CardContent className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Select a case above to view and manage documents
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

interface UploadDocumentsFormProps {
  caseId?: number;
  onSuccess: () => void;
}

function UploadDocumentsForm({ caseId, onSuccess }: UploadDocumentsFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles(prev => [...prev, ...droppedFiles]);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!caseId || files.length === 0) {
      toast.error("Please select files to upload");
      return;
    }

    try {
      const formData = new FormData();
      formData.append('caseId', caseId.toString());
      
      files.forEach((file) => {
        formData.append('files', file);
      });

      toast.info(`Uploading ${files.length} file(s)...`);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const result = await response.json();
      toast.success(`${result.filesUploaded} file(s) uploaded successfully and queued for processing!`);
      setFiles([]);
      onSuccess();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : 'Upload failed');
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Upload Documents</DialogTitle>
        <DialogDescription>
          Upload documents for processing, OCR, and Bates labeling
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        {/* Drag and Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-primary/50"
          }`}
        >
          <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-lg font-medium mb-2">
            Drag and drop files here
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            or click to browse
          </p>
          <Input
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          />
          <Label htmlFor="file-upload">
            <Button variant="outline" asChild>
              <span>Browse Files</span>
            </Button>
          </Label>
        </div>

        {/* Selected Files List */}
        {files.length > 0 && (
          <div className="space-y-2">
            <Label>Selected Files ({files.length})</Label>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-accent/50 rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <FileText className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload Button */}
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => setFiles([])}>
            Clear All
          </Button>
          <Button onClick={handleUpload} disabled={files.length === 0}>
            <Upload className="mr-2 h-4 w-4" />
            Upload {files.length > 0 && `(${files.length})`}
          </Button>
        </div>
      </div>
    </>
  );
}
