import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectLabel, SelectSeparator, SelectGroup } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { Upload, FileText, Search, Filter, Eye, Download, Trash2, FileDown, Settings2, Save, List, LayoutGrid, FileSpreadsheet, AlertCircle, RotateCcw, Loader2, Archive } from "lucide-react";
import { useState, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";

// Helper function to export table data as CSV
function exportToCSV(data: any[], queueItems: any[], filename: string, selectedCaseData: any) {
  console.log('exportToCSV called with:', { dataLength: data.length, queueLength: queueItems.length, filename });
  
  // Combine queue items and processed documents
  const allRows = [
    ...queueItems.map(item => ({
      fileName: item.filename,
      batesBegin: 'Pending',
      batesEnd: '-',
      pages: '-',
      batesPath: 'Pending processing',
      category: item.suggestedCategory || 'Awaiting Classification',
      status: item.status,
      uploaded: new Date(item.createdAt).toLocaleDateString()
    })),
    ...data.map(item => {
      const batesPath = item.document.batesStart && selectedCaseData
        ? generateBatesLabeledPath(
            selectedCaseData.clientName,
            item.category?.categoryName || 'Uncategorized',
            item.document.batesStart,
            item.document.filename,
            selectedCaseData.zDriveBasePath || 'Z:\\\\Shared drives\\\\Clients'
          )
        : '-';
      return {
        fileName: item.document.filename,
        batesBegin: item.document.batesStart || '-',
        batesEnd: item.document.batesEnd || '-',
        pages: item.document.pageCount || '1',
        batesPath,
        category: item.category?.categoryName || 'Uncategorized',
        status: 'processed',
        uploaded: item.document.createdAt ? new Date(item.document.createdAt).toLocaleDateString() : '-'
      };
    })
  ];

  // Create CSV header
  const headers = ['File Name', 'Bates Begin', 'Bates End', 'Pages', 'Bates Labeled Path', 'Category', 'Status', 'Uploaded'];
  
  // Create CSV rows
  const csvContent = [
    headers.join(','),
    ...allRows.map(row => 
      [row.fileName, row.batesBegin, row.batesEnd, row.pages, row.batesPath, row.category, row.status, row.uploaded]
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

// Column visibility preset type
type ColumnVisibility = {
  fileName: boolean;
  batesBegin: boolean;
  batesEnd: boolean;
  pages: boolean;
  batesPath: boolean;
  category: boolean;
  status: boolean;
  uploaded: boolean;
};

type ColumnPreset = {
  id: string;
  name: string;
  columns: ColumnVisibility;
  isDefault: boolean;
};

// Default column presets
const DEFAULT_PRESETS: ColumnPreset[] = [
  {
    id: 'minimal',
    name: 'Minimal',
    isDefault: true,
    columns: {
      fileName: true,
      batesBegin: true,
      batesEnd: false,
      pages: false,
      batesPath: false,
      category: true,
      status: true,
      uploaded: false
    }
  },
  {
    id: 'full',
    name: 'Full Details',
    isDefault: true,
    columns: {
      fileName: true,
      batesBegin: true,
      batesEnd: true,
      pages: true,
      batesPath: true,
      category: true,
      status: true,
      uploaded: true
    }
  },
  {
    id: 'export',
    name: 'Export View',
    isDefault: true,
    columns: {
      fileName: true,
      batesBegin: true,
      batesEnd: true,
      pages: true,
      batesPath: true,
      category: true,
      status: false,
      uploaded: true
    }
  }
];

// Helper function to generate Z: drive Bates Labeled path
function generateBatesLabeledPath(caseName: string, category: string, batesNumber: string, filename: string, basePath: string = 'Z:\\Shared drives\\Clients') {
  // Remove file extension and add Bates prefix
  const fileExt = filename.substring(filename.lastIndexOf('.'));
  const fileNameWithoutExt = filename.substring(0, filename.lastIndexOf('.'));
  const batesFilename = `${batesNumber}-${fileNameWithoutExt}${fileExt}`;
  
  return `${basePath}\\${caseName}\\Bates Labeled\\${category}\\${batesFilename}`;
}

export default function Documents() {
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  
  // Multi-version tracking filters
  const [providerFilter, setProviderFilter] = useState<string>("all");
  const [obtainedByFilter, setObtainedByFilter] = useState<string>("all");
  const [sourceTypeFilter, setSourceTypeFilter] = useState<string>("all");
  const [productionSetFilter, setProductionSetFilter] = useState<string>("");
  const [showOnlyDuplicates, setShowOnlyDuplicates] = useState(false);
  
  // Load providers for filter dropdown
  const { data: providers } = trpc.providers.list.useQuery();
  
  // Load custom presets from localStorage
  const [customPresets, setCustomPresets] = useState<ColumnPreset[]>(() => {
    const saved = localStorage.getItem('columnPresets');
    return saved ? JSON.parse(saved) : [];
  });
  
  // All presets (default + custom)
  const allPresets = [...DEFAULT_PRESETS, ...customPresets];
  
  // Current preset selection
  const [currentPresetId, setCurrentPresetId] = useState<string>(() => {
    return localStorage.getItem('currentPreset') || 'full';
  });
  
  // Column visibility state - initialize from current preset
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const preset = allPresets.find(p => p.id === currentPresetId);
    return preset ? preset.columns : {
      fileName: true,
      batesBegin: true,
      batesEnd: true,
      pages: true,
      batesPath: true,
      category: true,
      status: true,
      uploaded: true
    };
  });
  
  // Save preset dialog state
  const [isSavePresetDialogOpen, setIsSavePresetDialogOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");
  
  // Processing and queue state
  const [processingItems, setProcessingItems] = useState<Set<number>>(new Set());
  const [queueItems, setQueueItems] = useState<any[]>([]);
  
  // Sort state
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Delete confirmation dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<number | null>(null);
  
  // Bulk selection state
  const [selectedDocuments, setSelectedDocuments] = useState<Set<number>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  
  // PDF preview state
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewDocument, setPreviewDocument] = useState<any>(null);
  
  // Apply a preset
  const applyPreset = useCallback((presetId: string) => {
    const preset = allPresets.find(p => p.id === presetId);
    if (preset) {
      setVisibleColumns(preset.columns);
      setCurrentPresetId(presetId);
      localStorage.setItem('currentPreset', presetId);
      toast.success(`Applied preset: ${preset.name}`);
    }
  }, [allPresets]);
  
  // Save current columns as new preset
  const savePreset = useCallback(() => {
    if (!newPresetName.trim()) {
      toast.error('Please enter a preset name');
      return;
    }
    
    const newPreset: ColumnPreset = {
      id: `custom-${Date.now()}`,
      name: newPresetName.trim(),
      columns: { ...visibleColumns },
      isDefault: false
    };
    
    const updated = [...customPresets, newPreset];
    setCustomPresets(updated);
    localStorage.setItem('columnPresets', JSON.stringify(updated));
    setCurrentPresetId(newPreset.id);
    localStorage.setItem('currentPreset', newPreset.id);
    
    setIsSavePresetDialogOpen(false);
    setNewPresetName("");
    toast.success(`Saved preset: ${newPreset.name}`);
  }, [newPresetName, visibleColumns, customPresets]);
  
  // Delete a custom preset
  const deletePreset = useCallback((presetId: string) => {
    const updated = customPresets.filter(p => p.id !== presetId);
    setCustomPresets(updated);
    localStorage.setItem('columnPresets', JSON.stringify(updated));
    
    // If deleting current preset, switch to default
    if (currentPresetId === presetId) {
      applyPreset('full');
    }
    
    toast.success('Preset deleted');
  }, [customPresets, currentPresetId, applyPreset]);
  
  // Save column changes to localStorage when they change
  useEffect(() => {
    // Only save if not using a preset (custom configuration)
    const currentPreset = allPresets.find(p => p.id === currentPresetId);
    if (currentPreset && JSON.stringify(currentPreset.columns) !== JSON.stringify(visibleColumns)) {
      // Columns changed from preset - mark as custom
      setCurrentPresetId('custom');
    }
  }, [visibleColumns, currentPresetId, allPresets]);  
  const { data: cases } = trpc.cases.list.useQuery();
  const { data: documents, isLoading, refetch } = trpc.documents.list.useQuery(
    { caseId: Number(selectedCase) },
    { enabled: !!selectedCase }
  );
  const deleteDocument = trpc.documents.delete.useMutation({
    onSuccess: () => {
      toast.success('Document deleted successfully');
      refetch();
      setDeleteDialogOpen(false);
      setDocumentToDelete(null);
    },
    onError: (error) => {
      toast.error(`Failed to delete document: ${error.message}`);
    }
  });
  
  // Handle file download
  const handleDownload = async (documentId: number, type: 'original' | 'bates') => {
    try {
      toast.info(`Downloading ${type === 'original' ? 'original' : 'Bates-labeled'} file...`);
      
      const result = await trpc.documents.download.query({ id: documentId, type });
      
      // Convert base64 to blob
      const byteCharacters = atob(result.data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: result.mimeType });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('File downloaded successfully');
    } catch (error) {
      console.error('Download error:', error);
      toast.error(`Failed to download file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };
  
  // Handle bulk selection
  const toggleDocumentSelection = (documentId: number) => {
    const newSelection = new Set(selectedDocuments);
    if (newSelection.has(documentId)) {
      newSelection.delete(documentId);
    } else {
      newSelection.add(documentId);
    }
    setSelectedDocuments(newSelection);
    setSelectAll(false);
  };
  
  const toggleSelectAll = () => {
    if (selectAll || selectedDocuments.size === filteredDocuments?.length) {
      setSelectedDocuments(new Set());
      setSelectAll(false);
    } else {
      const allIds = new Set(filteredDocuments?.map(item => item.document.id) || []);
      setSelectedDocuments(allIds);
      setSelectAll(true);
    }
  };
  
  // Handle bulk download
  const handleBulkDownload = async (type: 'original' | 'bates' | 'both') => {
    if (selectedDocuments.size === 0) {
      toast.error('No documents selected');
      return;
    }
    
    try {
      toast.info(`Creating ZIP archive with ${selectedDocuments.size} document(s)...`);
      
      const result = await trpc.documents.downloadBulk.query({ 
        ids: Array.from(selectedDocuments), 
        type 
      });
      
      // Convert base64 to blob
      const byteCharacters = atob(result.data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: result.mimeType });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success(`Downloaded ${selectedDocuments.size} document(s) as ZIP`);
      
      // Clear selection
      setSelectedDocuments(new Set());
      setSelectAll(false);
    } catch (error) {
      console.error('Bulk download error:', error);
      toast.error(`Failed to create ZIP archive: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };
  
  // Queue items are declared earlier in the component
  
  // Fetch queue items when case is selected
  useEffect(() => {
    if (selectedCase) {
      fetch(`/api/processing/queue/${selectedCase}`)
        .then(res => res.json())
        .then(data => {
          // Show pending and failed queue items (not completed)
          const pendingItems = (data.items || []).filter((item: any) => item.status === 'pending' || item.status === 'failed');
          setQueueItems(pendingItems);
        })
        .catch(err => console.error('Failed to fetch queue:', err));
    } else {
      setQueueItems([]);
    }
  }, [selectedCase]);

  const filteredDocuments = documents?.filter((item) => {
    const matchesSearch = item.document.filename.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || item.document.categoryId?.toString() === categoryFilter;
    const matchesProvider = providerFilter === "all" || item.document.providerId?.toString() === providerFilter;
    const matchesObtainedBy = obtainedByFilter === "all" || item.document.obtainedBy === obtainedByFilter;
    const matchesSourceType = sourceTypeFilter === "all" || item.document.sourceType === sourceTypeFilter;
    const matchesProductionSet = !productionSetFilter || item.document.productionSet?.toLowerCase().includes(productionSetFilter.toLowerCase());
    const matchesDuplicateFilter = !showOnlyDuplicates || item.document.isDuplicate;
    
    return matchesSearch && matchesCategory && matchesProvider && matchesObtainedBy && matchesSourceType && matchesProductionSet && matchesDuplicateFilter;
  });
  
  // Sort documents
  const sortedDocuments = filteredDocuments?.sort((a, b) => {
    if (!sortColumn) return 0;
    
    let aValue: any;
    let bValue: any;
    
    switch (sortColumn) {
      case 'fileName':
        aValue = a.document.filename.toLowerCase();
        bValue = b.document.filename.toLowerCase();
        break;
      case 'batesBegin':
        aValue = a.document.batesStart || '';
        bValue = b.document.batesStart || '';
        break;
      case 'batesEnd':
        aValue = a.document.batesEnd || '';
        bValue = b.document.batesEnd || '';
        break;
      case 'pages':
        aValue = a.document.pageCount || 0;
        bValue = b.document.pageCount || 0;
        break;
      case 'category':
        aValue = a.category?.categoryName || '';
        bValue = b.category?.categoryName || '';
        break;
      case 'uploaded':
        aValue = a.document.createdAt ? new Date(a.document.createdAt).getTime() : 0;
        bValue = b.document.createdAt ? new Date(b.document.createdAt).getTime() : 0;
        break;
      default:
        return 0;
    }
    
    if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });
  
  // Handle column header click for sorting
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Toggle direction if same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New column, default to ascending
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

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
                const selectedCaseData = cases?.find(c => c.id.toString() === selectedCase);
                const caseName = selectedCaseData?.clientName || 'case';
                const filename = `${caseName.replace(/\s+/g, '_')}_documents_${new Date().toISOString().split('T')[0]}.csv`;
                exportToCSV(filteredDocuments || [], queueItems, filename, selectedCaseData);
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
                <div className="space-y-4">
                  {/* Row 1: Search and Category */}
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
                  
                  {/* Row 2: Provider and Obtained By */}
                  <div className="grid gap-4 md:grid-cols-3">
                    <Select value={providerFilter} onValueChange={setProviderFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Providers" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Providers</SelectItem>
                        {providers?.map((provider) => (
                          <SelectItem key={provider.id} value={provider.id.toString()}>
                            {provider.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={obtainedByFilter} onValueChange={setObtainedByFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Sources" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sources</SelectItem>
                        <SelectItem value="internal">Internal</SelectItem>
                        <SelectItem value="plaintiff">Plaintiff</SelectItem>
                        <SelectItem value="defendant">Defendant</SelectItem>
                        <SelectItem value="third_party">Third Party</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Select value={sourceTypeFilter} onValueChange={setSourceTypeFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Label Types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Label Types</SelectItem>
                        <SelectItem value="unlabeled">Unlabeled</SelectItem>
                        <SelectItem value="bates">Bates Number</SelectItem>
                        <SelectItem value="mrn">Medical Record Number</SelectItem>
                        <SelectItem value="claim">Claim/Policy Number</SelectItem>
                        <SelectItem value="email">Email/Production ID</SelectItem>
                        <SelectItem value="page">Page Numbers</SelectItem>
                        <SelectItem value="date">Date Stamp</SelectItem>
                        <SelectItem value="filename">Original Filename</SelectItem>
                        <SelectItem value="custom">Custom Label</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Row 3: Production Set and Duplicates Toggle */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <Input
                      placeholder="Filter by production set..."
                      value={productionSetFilter}
                      onChange={(e) => setProductionSetFilter(e.target.value)}
                    />
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="showDuplicates"
                        checked={showOnlyDuplicates}
                        onCheckedChange={(checked) => setShowOnlyDuplicates(checked as boolean)}
                      />
                      <Label htmlFor="showDuplicates" className="text-sm font-normal cursor-pointer">
                        Show only duplicate versions
                      </Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Column Controls - Above Table */}
            <div className="flex items-center gap-2 px-1">
              <div className="flex items-center gap-1">
                <Button
                  variant={currentPresetId === 'minimal' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => applyPreset('minimal')}
                  title="Minimal View"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={currentPresetId === 'full' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => applyPreset('full')}
                  title="Full Details"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={currentPresetId === 'export' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => applyPreset('export')}
                  title="Export View"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                </Button>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Settings2 className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                      <DropdownMenuLabel>Toggle Columns</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.fileName}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, fileName: checked }))}
                      >
                        File Name
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.batesBegin}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, batesBegin: checked }))}
                      >
                        Bates Begin
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.batesEnd}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, batesEnd: checked }))}
                      >
                        Bates End
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.pages}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, pages: checked }))}
                      >
                        Pages
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.batesPath}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, batesPath: checked }))}
                      >
                        Bates Labeled Path
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.category}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, category: checked }))}
                      >
                        Category
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.status}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, status: checked }))}
                      >
                        Status
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={visibleColumns.uploaded}
                        onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, uploaded: checked }))}
                      >
                        Uploaded
                      </DropdownMenuCheckboxItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
            </div>

            {/* Bulk Actions Toolbar */}
            {selectedDocuments.size > 0 && (
              <Card className="mb-4">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {selectedDocuments.size} document{selectedDocuments.size > 1 ? 's' : ''} selected
                      </Badge>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setSelectedDocuments(new Set());
                          setSelectAll(false);
                        }}
                      >
                        Clear selection
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="default"
                        size="sm"
                        onClick={() => handleBulkDownload('bates')}
                      >
                        <Archive className="mr-2 h-4 w-4" />
                        Download as ZIP
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            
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
                        <TableHead className="w-12">
                          <Checkbox 
                            checked={selectAll || selectedDocuments.size === filteredDocuments?.length}
                            onCheckedChange={toggleSelectAll}
                          />
                        </TableHead>
                        {visibleColumns.fileName && (
                          <TableHead className="cursor-pointer select-none" onClick={() => handleSort('fileName')}>
                            <div className="flex items-center gap-1">
                              File Name
                              {sortColumn === 'fileName' && (
                                <span className="text-xs">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </TableHead>
                        )}
                        {visibleColumns.batesBegin && (
                          <TableHead className="cursor-pointer select-none" onClick={() => handleSort('batesBegin')}>
                            <div className="flex items-center gap-1">
                              Bates Begin
                              {sortColumn === 'batesBegin' && (
                                <span className="text-xs">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </TableHead>
                        )}
                        {visibleColumns.batesEnd && (
                          <TableHead className="cursor-pointer select-none" onClick={() => handleSort('batesEnd')}>
                            <div className="flex items-center gap-1">
                              Bates End
                              {sortColumn === 'batesEnd' && (
                                <span className="text-xs">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </TableHead>
                        )}
                        {visibleColumns.pages && (
                          <TableHead className="cursor-pointer select-none" onClick={() => handleSort('pages')}>
                            <div className="flex items-center gap-1">
                              Pages
                              {sortColumn === 'pages' && (
                                <span className="text-xs">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </TableHead>
                        )}
                        {visibleColumns.batesPath && <TableHead>Bates Labeled Path</TableHead>}
                        {visibleColumns.category && (
                          <TableHead className="cursor-pointer select-none" onClick={() => handleSort('category')}>
                            <div className="flex items-center gap-1">
                              Category
                              {sortColumn === 'category' && (
                                <span className="text-xs">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </TableHead>
                        )}
                        {visibleColumns.status && <TableHead>Status</TableHead>}
                        {visibleColumns.uploaded && (
                          <TableHead className="cursor-pointer select-none" onClick={() => handleSort('uploaded')}>
                            <div className="flex items-center gap-1">
                              Uploaded
                              {sortColumn === 'uploaded' && (
                                <span className="text-xs">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </TableHead>
                        )}
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* Show processing queue items first */}
                      {queueItems.map((queueItem) => {
                        const isProcessing = processingItems.has(queueItem.id);
                        const isFailed = queueItem.status === 'failed';
                        return (
                          <TableRow 
                            key={`queue-${queueItem.id}`} 
                            className={`hover:bg-accent/50 transition-colors ${
                              isFailed
                                ? 'bg-red-50 border-l-4 border-l-red-500'
                                : isProcessing 
                                ? 'bg-blue-50 border-l-4 border-l-blue-500 animate-pulse' 
                                : 'bg-yellow-50'
                            }`}
                          >
                          {visibleColumns.fileName && (
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                {isFailed ? (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <AlertCircle className="h-4 w-4 text-red-600 cursor-help" />
                                    </TooltipTrigger>
                                    <TooltipContent side="right" className="max-w-sm">
                                      <p className="font-semibold text-red-600 mb-1">Processing Failed</p>
                                      <p className="text-sm">{queueItem.errorMessage || 'Unknown error occurred'}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                ) : (
                                  <FileText className="h-4 w-4 text-yellow-600" />
                                )}
                                <div className="flex flex-col">
                                  <span>{queueItem.filename}</span>
                                  {isFailed && queueItem.errorMessage && (
                                    <span className="text-xs text-red-600 mt-1">{queueItem.errorMessage}</span>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                          )}
                          {visibleColumns.batesBegin && (
                            <TableCell className="font-mono text-sm text-muted-foreground">
                              Pending
                            </TableCell>
                          )}
                          {visibleColumns.batesEnd && (
                            <TableCell className="font-mono text-sm text-muted-foreground">
                              -
                            </TableCell>
                          )}
                          {visibleColumns.pages && (
                            <TableCell className="text-sm text-muted-foreground">
                              -
                            </TableCell>
                          )}
                          {visibleColumns.batesPath && (
                            <TableCell className="text-sm text-muted-foreground italic">
                              Pending processing
                            </TableCell>
                          )}
                          {visibleColumns.category && (
                            <TableCell>
                              <Badge variant="outline" className="bg-yellow-100">
                                {queueItem.suggestedCategory || "Awaiting Classification"}
                              </Badge>
                            </TableCell>
                          )}
                          {visibleColumns.status && (
                            <TableCell>
                              <Badge className={getStatusColor(queueItem.status)}>
                                {queueItem.status}
                              </Badge>
                            </TableCell>
                          )}
                          {visibleColumns.uploaded && (
                            <TableCell className="text-muted-foreground text-sm">
                              {new Date(queueItem.createdAt).toLocaleDateString()}
                            </TableCell>
                          )}
                          <TableCell>
                            {isFailed ? (
                              <div className="flex gap-2">
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={async () => {
                                    try {
                                      setProcessingItems(prev => new Set(prev).add(queueItem.id));
                                      toast.info('Retrying document processing...');
                                      const response = await fetch(`/api/processing/process/${queueItem.id}`, {
                                        method: 'POST'
                                      });
                                      const result = await response.json();
                                      if (result.success) {
                                        toast.success('Document processed successfully!');
                                        refetch();
                                        const queueRes = await fetch(`/api/processing/queue/${selectedCase}`);
                                        const queueData = await queueRes.json();
                                        const pendingItems = (queueData.items || []).filter((item: any) => item.status === 'pending' || item.status === 'failed');
                                        setQueueItems(pendingItems);
                                        setProcessingItems(prev => {
                                          const next = new Set(prev);
                                          next.delete(queueItem.id);
                                          return next;
                                        });
                                      } else {
                                        toast.error(result.error || 'Processing failed');
                                        setProcessingItems(prev => {
                                          const next = new Set(prev);
                                          next.delete(queueItem.id);
                                          return next;
                                        });
                                      }
                                    } catch (error) {
                                      toast.error('Failed to process document');
                                      setProcessingItems(prev => {
                                        const next = new Set(prev);
                                        next.delete(queueItem.id);
                                        return next;
                                      });
                                    }
                                  }}
                                >
                                  <RotateCcw className="mr-2 h-4 w-4" />
                                  Retry
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={async () => {
                                    try {
                                      const response = await fetch(`/api/processing/queue/${queueItem.id}`, {
                                        method: 'DELETE'
                                      });
                                      if (response.ok) {
                                        toast.success('Failed item removed from queue');
                                        const queueRes = await fetch(`/api/processing/queue/${selectedCase}`);
                                        const queueData = await queueRes.json();
                                        const pendingItems = (queueData.items || []).filter((item: any) => item.status === 'pending' || item.status === 'failed');
                                        setQueueItems(pendingItems);
                                      } else {
                                        toast.error('Failed to remove item');
                                      }
                                    } catch (error) {
                                      toast.error('Failed to remove item');
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                disabled={isProcessing}
                                onClick={async () => {
                                  try {
                                    setProcessingItems(prev => new Set(prev).add(queueItem.id));
                                    toast.info('Processing document...');
                                    const response = await fetch(`/api/processing/process/${queueItem.id}`, {
                                      method: 'POST'
                                    });
                                    const result = await response.json();
                                    if (result.success) {
                                      toast.success('Document processed successfully!');
                                      refetch();
                                      const queueRes = await fetch(`/api/processing/queue/${selectedCase}`);
                                      const queueData = await queueRes.json();
                                      const pendingItems = (queueData.items || []).filter((item: any) => item.status === 'pending' || item.status === 'failed');
                                      setQueueItems(pendingItems);
                                      setProcessingItems(prev => {
                                        const next = new Set(prev);
                                        next.delete(queueItem.id);
                                        return next;
                                      });
                                    } else {
                                      toast.error(result.error || 'Processing failed');
                                      setProcessingItems(prev => {
                                        const next = new Set(prev);
                                        next.delete(queueItem.id);
                                        return next;
                                      });
                                    }
                                  } catch (error) {
                                    toast.error('Failed to process document');
                                    setProcessingItems(prev => {
                                      const next = new Set(prev);
                                      next.delete(queueItem.id);
                                      return next;
                                    });
                                  }
                                }}
                              >
                                {isProcessing && (
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                {isProcessing ? 'Processing...' : 'Process Now'}
                              </Button>
                            )}
                          </TableCell>
                          </TableRow>
                        );
                      })}
                      {/* Show processed documents */}
                      {sortedDocuments?.map((item) => {
                        const selectedCaseData = cases?.find(c => c.id.toString() === selectedCase);
                        const batesPath = item.document.batesStart && selectedCaseData
                          ? generateBatesLabeledPath(
                              selectedCaseData.clientName,
                              item.category?.categoryName || 'Uncategorized',
                              item.document.batesStart,
                              item.document.filename,
                              selectedCaseData.zDriveBasePath || 'Z:\\Shared drives\\Clients'
                            )
                          : '-';
                        
                        return (
                        <TableRow key={item.document.id} className="hover:bg-accent/50">
                          <TableCell>
                            <Checkbox 
                              checked={selectedDocuments.has(item.document.id)}
                              onCheckedChange={() => toggleDocumentSelection(item.document.id)}
                            />
                          </TableCell>
                          {visibleColumns.fileName && (
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-blue-600" />
                                {item.document.filename}
                              </div>
                            </TableCell>
                          )}
                          {visibleColumns.batesBegin && (
                            <TableCell className="font-mono text-sm">
                              {item.document.batesStart || "-"}
                            </TableCell>
                          )}
                          {visibleColumns.batesEnd && (
                            <TableCell className="font-mono text-sm">
                              {item.document.batesEnd || "-"}
                            </TableCell>
                          )}
                          {visibleColumns.pages && (
                            <TableCell className="text-sm">
                              {item.document.pageCount || 1}
                            </TableCell>
                          )}
                          {visibleColumns.batesPath && (
                            <TableCell className="font-mono text-xs text-muted-foreground max-w-md truncate" title={batesPath}>
                              {batesPath}
                            </TableCell>
                          )}
                          {visibleColumns.category && (
                            <TableCell>
                              <Badge variant="outline">
                                {item.category?.categoryName || "Uncategorized"}
                              </Badge>
                            </TableCell>
                          )}
                          {visibleColumns.status && (
                            <TableCell>
                              <Badge className="bg-green-100 text-green-800">
                                processed
                              </Badge>
                            </TableCell>
                          )}
                          {visibleColumns.uploaded && (
                            <TableCell className="text-muted-foreground text-sm">
                              {item.document.createdAt ? new Date(item.document.createdAt).toLocaleDateString() : "-"}
                            </TableCell>
                          )}
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                title="Preview document"
                                onClick={() => {
                                  // Open PDF in new tab to avoid sandbox restrictions
                                  const pdfUrl = `/api/files/pdf/${item.document.id}`;
                                  window.open(pdfUrl, '_blank');
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                title="Download Bates-labeled file"
                                onClick={() => handleDownload(item.document.id, 'bates')}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  setDocumentToDelete(item.document.id);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                        );
                      })}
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
      
      {/* Save Preset Dialog */}
      <Dialog open={isSavePresetDialogOpen} onOpenChange={setIsSavePresetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Column Preset</DialogTitle>
            <DialogDescription>
              Save your current column visibility settings as a preset for quick access later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="preset-name">Preset Name</Label>
              <Input
                id="preset-name"
                placeholder="e.g., My Custom View"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    savePreset();
                  }
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>Current Column Settings</Label>
              <div className="text-sm text-muted-foreground space-y-1">
                {Object.entries(visibleColumns).map(([key, value]) => (
                  value && (
                    <div key={key} className="flex items-center gap-2">
                      <Eye className="h-3 w-3" />
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                    </div>
                  )
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsSavePresetDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={savePreset}>
              <Save className="mr-2 h-4 w-4" />
              Save Preset
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this document? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              disabled={deleteDocument.isPending}
              onClick={() => {
                if (!documentToDelete) return;
                deleteDocument.mutate({ id: documentToDelete });
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {deleteDocument.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* PDF Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-6xl h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {previewDocument?.filename || 'Document Preview'}
              {previewDocument?.batesStart && (
                <span className="ml-2 text-sm text-muted-foreground font-mono">
                  {previewDocument.batesStart}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            {previewDocument && (
              <PDFPreview documentId={previewDocument.id} />
            )}
          </div>
        </DialogContent>
      </Dialog>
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
  const [uploadProgress, setUploadProgress] = useState<Record<number, { status: 'pending' | 'uploading' | 'completed' | 'failed', progress: number, error?: string }>>({});
  const [isUploading, setIsUploading] = useState(false);
  
  // Multi-version tracking fields
  const [providerId, setProviderId] = useState<string>("");
  const [obtainedBy, setObtainedBy] = useState<string>("internal");
  const [sourceType, setSourceType] = useState<string>("unlabeled");
  const [sourceLabel, setSourceLabel] = useState<string>("");
  const [productionSet, setProductionSet] = useState<string>("");
  const [obtainedDate, setObtainedDate] = useState<string>("");
  const [producedDate, setProducedDate] = useState<string>("");
  const [applyOurBates, setApplyOurBates] = useState<boolean>(true);
  
  // Load providers list
  const { data: providers } = trpc.providers.list.useQuery();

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

    setIsUploading(true);
    
    // Initialize progress for all files
    const initialProgress: Record<number, { status: 'pending' | 'uploading' | 'completed' | 'failed', progress: number, error?: string }> = {};
    files.forEach((_, index) => {
      initialProgress[index] = { status: 'pending', progress: 0 };
    });
    setUploadProgress(initialProgress);

    let successCount = 0;
    let failCount = 0;

    // Upload files one by one
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        // Update status to uploading
        setUploadProgress(prev => ({
          ...prev,
          [i]: { status: 'uploading', progress: 0 }
        }));

        const formData = new FormData();
        formData.append('caseId', caseId.toString());
        formData.append('files', file);
        
        // Add multi-version tracking metadata
        if (providerId) formData.append('providerId', providerId);
        formData.append('obtainedBy', obtainedBy);
        formData.append('sourceType', sourceType);
        if (sourceLabel) formData.append('sourceLabel', sourceLabel);
        if (productionSet) formData.append('productionSet', productionSet);
        if (obtainedDate) formData.append('obtainedDate', obtainedDate);
        if (producedDate) formData.append('producedDate', producedDate);
        formData.append('applyOurBates', applyOurBates.toString());

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Upload failed');
        }

        // Mark as completed
        setUploadProgress(prev => ({
          ...prev,
          [i]: { status: 'completed', progress: 100 }
        }));
        successCount++;
      } catch (error) {
        console.error(`Upload error for ${file.name}:`, error);
        setUploadProgress(prev => ({
          ...prev,
          [i]: { 
            status: 'failed', 
            progress: 0,
            error: error instanceof Error ? error.message : 'Upload failed'
          }
        }));
        failCount++;
      }
    }

    setIsUploading(false);

    // Show summary
    if (successCount > 0 && failCount === 0) {
      toast.success(`${successCount} file(s) uploaded successfully and queued for processing!`);
      setFiles([]);
      setUploadProgress({});
      onSuccess();
    } else if (successCount > 0 && failCount > 0) {
      toast.warning(`${successCount} file(s) uploaded, ${failCount} failed`);
    } else {
      toast.error(`All ${failCount} file(s) failed to upload`);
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
        {/* Provider and Version Tracking Fields */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="provider">Provider (Optional)</Label>
            <Select value={providerId} onValueChange={setProviderId}>
              <SelectTrigger id="provider">
                <SelectValue placeholder="Select provider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {providers?.map((provider) => (
                  <SelectItem key={provider.id} value={provider.id.toString()}>
                    {provider.name} ({provider.providerType})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="obtainedBy">Obtained By</Label>
            <Select value={obtainedBy} onValueChange={setObtainedBy}>
              <SelectTrigger id="obtainedBy">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="internal">Internal (Our Documents)</SelectItem>
                <SelectItem value="plaintiff">Plaintiff</SelectItem>
                <SelectItem value="defendant">Defendant</SelectItem>
                <SelectItem value="third_party">Third Party</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="sourceType">Source Label Type</Label>
            <Select value={sourceType} onValueChange={setSourceType}>
              <SelectTrigger id="sourceType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unlabeled">Unlabeled (Apply Our Bates)</SelectItem>
                <SelectItem value="bates">Bates Number</SelectItem>
                <SelectItem value="mrn">Medical Record Number (MRN)</SelectItem>
                <SelectItem value="claim">Claim/Policy Number</SelectItem>
                <SelectItem value="email">Email/Production ID</SelectItem>
                <SelectItem value="page">Page Numbers</SelectItem>
                <SelectItem value="date">Date Stamp</SelectItem>
                <SelectItem value="filename">Original Filename</SelectItem>
                <SelectItem value="custom">Custom Label</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="sourceLabel">Source Label (Optional)</Label>
            <Input
              id="sourceLabel"
              value={sourceLabel}
              onChange={(e) => setSourceLabel(e.target.value)}
              placeholder="e.g., DEF-00001, MRN-123456"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="productionSet">Production Set (Optional)</Label>
            <Input
              id="productionSet"
              value={productionSet}
              onChange={(e) => setProductionSet(e.target.value)}
              placeholder="e.g., Initial Production"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="obtainedDate">Obtained Date (Optional)</Label>
            <Input
              id="obtainedDate"
              type="date"
              value={obtainedDate}
              onChange={(e) => setObtainedDate(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="producedDate">Produced Date (Optional)</Label>
            <Input
              id="producedDate"
              type="date"
              value={producedDate}
              onChange={(e) => setProducedDate(e.target.value)}
            />
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Checkbox
            id="applyOurBates"
            checked={applyOurBates}
            onCheckedChange={(checked) => setApplyOurBates(checked as boolean)}
          />
          <Label htmlFor="applyOurBates" className="text-sm font-normal">
            Apply our Bates labels (uncheck to preserve original labels)
          </Label>
        </div>
        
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
            <div className="max-h-64 overflow-y-auto space-y-2">
              {files.map((file, index) => {
                const progress = uploadProgress[index];
                const statusColors = {
                  pending: 'bg-gray-100',
                  uploading: 'bg-blue-50 border-blue-200',
                  completed: 'bg-green-50 border-green-200',
                  failed: 'bg-red-50 border-red-200'
                };
                const statusIcons = {
                  pending: null,
                  uploading: <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />,
                  completed: <div className="h-4 w-4 bg-green-600 rounded-full flex items-center justify-center text-white text-xs">✓</div>,
                  failed: <div className="h-4 w-4 bg-red-600 rounded-full flex items-center justify-center text-white text-xs">✗</div>
                };

                return (
                  <div
                    key={index}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                      progress ? statusColors[progress.status] : 'bg-accent/50 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <FileText className="h-5 w-5 text-blue-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{file.name}</p>
                          {progress && statusIcons[progress.status]}
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          {progress && progress.status === 'failed' && progress.error && (
                            <p className="text-xs text-red-600">• {progress.error}</p>
                          )}
                          {progress && progress.status === 'completed' && (
                            <p className="text-xs text-green-600">• Uploaded</p>
                          )}
                          {progress && progress.status === 'uploading' && (
                            <p className="text-xs text-blue-600">• Uploading...</p>
                          )}
                        </div>
                      </div>
                    </div>
                    {!isUploading && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Upload Button */}
        <div className="flex justify-end gap-2 pt-4">
          {!isUploading && (
            <Button variant="outline" onClick={() => { setFiles([]); setUploadProgress({}); }}>
              Clear All
            </Button>
          )}
          <Button onClick={handleUpload} disabled={files.length === 0 || isUploading}>
            <Upload className="mr-2 h-4 w-4" />
            {isUploading 
              ? `Uploading... (${Object.values(uploadProgress).filter(p => p.status === 'completed').length}/${files.length})`
              : `Upload ${files.length > 0 ? `(${files.length})` : ''}`
            }
          </Button>
        </div>
      </div>
    </>
  );
}


// PDF Preview Component - Using object/embed tag for better browser compatibility
function PDFPreview({ documentId }: { documentId: number }) {
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Generate PDF URL
  useEffect(() => {
    console.log('[PDFPreview] Component received documentId:', documentId, 'type:', typeof documentId);
    setIsLoading(true);
    setLoadError(null);
    
    // Use the Express endpoint that serves PDFs with proper headers
    const url = `/api/files/pdf/${documentId}`;
    console.log('[PDFPreview] Generated URL:', url);
    setPdfUrl(url);
    setIsLoading(false);
  }, [documentId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p className="text-muted-foreground">Loading PDF...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-2" />
          <p className="text-destructive">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!pdfUrl && !isLoading && !loadError) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">No PDF available</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* PDF Viewer - Using object tag for better browser compatibility */}
      <div className="flex-1 overflow-auto bg-gray-100 flex items-center justify-center p-4">
        <object
          data={pdfUrl}
          type="application/pdf"
          className="w-full h-full min-h-[600px] shadow-lg bg-white"
        >
          <embed
            src={pdfUrl}
            type="application/pdf"
            className="w-full h-full min-h-[600px]"
          />
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-2" />
              <p className="text-muted-foreground">Your browser does not support PDF viewing.</p>
              <p className="text-sm text-muted-foreground mt-2">
                <a href={pdfUrl} download className="text-primary hover:underline">
                  Click here to download the PDF
                </a>
              </p>
            </div>
          </div>
        </object>
      </div>
    </div>
  );
}
