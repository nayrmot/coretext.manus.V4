import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { FolderOpen, Plus, Search, LayoutGrid, List, Filter, MoreVertical, Archive, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

export default function Cases() {
  const [, setLocation] = useLocation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedCases, setSelectedCases] = useState<number[]>([]);
  
  const { data: cases, isLoading, refetch } = trpc.cases.list.useQuery();
  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: (data: any) => {
      if (data.folderWarning) {
        toast.warning(`Case created with warnings: ${data.folderWarning}`);
      } else if (data.createdFolders && data.createdFolders.length > 0) {
        toast.success(`Case created successfully! ${data.createdFolders.length} folders created.`);
      } else {
        toast.success("Case created successfully!");
      }
      setIsCreateDialogOpen(false);
      refetch();
    },
    onError: (error: any) => {
      toast.error(`Failed to create case: ${error.message}`);
    },
  });

  const filteredCases = cases?.filter((c) => {
    const matchesSearch = c.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const toggleCaseSelection = (caseId: number) => {
    setSelectedCases(prev => 
      prev.includes(caseId) 
        ? prev.filter(id => id !== caseId)
        : [...prev, caseId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedCases.length === filteredCases?.length) {
      setSelectedCases([]);
    } else {
      setSelectedCases(filteredCases?.map(c => c.id) || []);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'archived': return 'bg-gray-100 text-gray-800';
      case 'closed': return 'bg-red-100 text-red-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Cases</h1>
            <p className="text-muted-foreground mt-2">
              Manage client cases and folders
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Plus className="mr-2 h-5 w-5" />
                New Case
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <CreateCaseForm
                onSubmit={(data) => createCaseMutation.mutate(data)}
                isLoading={createCaseMutation.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters and View Toggle */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-lg">Filters</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "table" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("table")}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search cases..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              {selectedCases.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      Bulk Actions ({selectedCases.length})
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Archive className="mr-2 h-4 w-4" />
                      Archive Selected
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Selected
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Content */}
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading cases...
          </div>
        ) : filteredCases && filteredCases.length > 0 ? (
          viewMode === "grid" ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredCases.map((caseItem) => (
                <Card key={caseItem.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        <Checkbox
                          checked={selectedCases.includes(caseItem.id)}
                          onCheckedChange={() => toggleCaseSelection(caseItem.id)}
                        />
                        <div className="flex items-center gap-3 flex-1">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <FolderOpen className="h-5 w-5 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-lg truncate">{caseItem.clientName}</CardTitle>
                            {caseItem.caseNumber && (
                              <p className="text-sm text-muted-foreground mt-1 truncate">
                                {caseItem.caseNumber}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>View Details</DropdownMenuItem>
                          <DropdownMenuItem>Edit Case</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Status:</span>
                        <Badge className={getStatusColor(caseItem.status)}>
                          {caseItem.status.charAt(0).toUpperCase() + caseItem.status.slice(1)}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Bates Prefix:</span>
                        <span className="font-medium font-mono">{caseItem.batesPrefix}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Current Number:</span>
                        <span className="font-medium">{caseItem.currentBatesNumber}</span>
                      </div>
                      <Button variant="outline" className="w-full mt-2" onClick={() => setLocation(`/cases/${caseItem.id}`)}>
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedCases.length === filteredCases.length}
                          onCheckedChange={toggleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Case Name</TableHead>
                      <TableHead>Case Number</TableHead>
                      <TableHead>Bates Prefix</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Current #</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCases.map((caseItem) => (
                      <TableRow key={caseItem.id} className="hover:bg-accent/50">
                        <TableCell>
                          <Checkbox
                            checked={selectedCases.includes(caseItem.id)}
                            onCheckedChange={() => toggleCaseSelection(caseItem.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <FolderOpen className="h-4 w-4 text-blue-600" />
                            {caseItem.clientName}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {caseItem.caseNumber || "-"}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {caseItem.batesPrefix}
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(caseItem.status)}>
                            {caseItem.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{caseItem.currentBatesNumber}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setLocation(`/cases/${caseItem.id}`)}>View Details</DropdownMenuItem>
                              <DropdownMenuItem>Edit Case</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                {searchTerm || statusFilter !== "all" 
                  ? "No cases found matching your filters." 
                  : "No cases yet. Create your first case to get started."}
              </p>
              {!searchTerm && statusFilter === "all" && (
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Case
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

interface CreateCaseFormProps {
  onSubmit: (data: {
    firstName: string;
    lastName: string;
    isEstate?: boolean;
    caseNumber?: string;
    batesPrefix: string;
  }) => void;
  isLoading: boolean;
}

function CreateCaseForm({ onSubmit, isLoading }: CreateCaseFormProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isEstate, setIsEstate] = useState(false);
  const [caseNumber, setCaseNumber] = useState("");
  const [batesPrefix, setBatesPrefix] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!firstName || !lastName || !batesPrefix) {
      toast.error("Please fill in all required fields");
      return;
    }

    onSubmit({
      firstName,
      lastName,
      isEstate,
      caseNumber: caseNumber || undefined,
      batesPrefix,
    });
  };

  const handleLastNameChange = (value: string) => {
    setLastName(value);
    if (value && !batesPrefix) {
      const cleanedName = value.toUpperCase().replace(/[^A-Z]/g, '').substring(0, 30);
      const prefix = `${cleanedName}-PLTF-`;
      setBatesPrefix(prefix);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Create New Case</DialogTitle>
        <DialogDescription>
          Create a new client case folder with default document categories.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">
              First Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="John"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">
              Last Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="lastName"
              value={lastName}
              onChange={(e) => handleLastNameChange(e.target.value)}
              placeholder="Doe"
              required
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="isEstate"
            checked={isEstate}
            onCheckedChange={(checked) => setIsEstate(checked as boolean)}
          />
          <Label htmlFor="isEstate" className="cursor-pointer font-normal">
            This is an estate case
          </Label>
        </div>

        <div className="space-y-2">
          <Label htmlFor="caseNumber">Case/Matter Number</Label>
          <Input
            id="caseNumber"
            value={caseNumber}
            onChange={(e) => setCaseNumber(e.target.value)}
            placeholder="2024-CV-12345"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="batesPrefix">
            Bates Numbering Prefix <span className="text-red-500">*</span>
          </Label>
          <Input
            id="batesPrefix"
            value={batesPrefix}
            onChange={(e) => setBatesPrefix(e.target.value.toUpperCase())}
            placeholder="SMITH"
            required
            maxLength={10}
          />
          <p className="text-xs text-muted-foreground">
            Documents will be labeled as {batesPrefix || "PREFIX"}-000001, {batesPrefix || "PREFIX"}-000002, etc.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm font-medium mb-2">Preview:</p>
          <div className="text-sm space-y-1">
            <div><strong>Client Name:</strong> {isEstate ? `Estate of ${firstName} ${lastName}` : `${lastName}, ${firstName}`}</div>
            <div><strong>Folder Path:</strong> Z:\Shared drives\Clients\{isEstate ? `Estate of ${firstName} ${lastName}` : `${lastName}, ${firstName}`}</div>
            <div><strong>Bates Format:</strong> {batesPrefix || "PREFIX"}-000001</div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Creating..." : "Create Case"}
        </Button>
      </DialogFooter>
    </form>
  );
}
