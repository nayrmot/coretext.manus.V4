import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { FolderOpen, Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";

export default function Cases() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  const { data: cases, isLoading, refetch } = trpc.cases.list.useQuery();
  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: () => {
      toast.success("Case created successfully!");
      setIsCreateDialogOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to create case: ${error.message}`);
    },
  });

  const filteredCases = cases?.filter((c) =>
    c.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create New Case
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

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search cases by name or number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Cases Grid */}
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading cases...
          </div>
        ) : filteredCases && filteredCases.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCases.map((caseItem) => (
              <Card key={caseItem.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <FolderOpen className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{caseItem.clientName}</CardTitle>
                        {caseItem.caseNumber && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {caseItem.caseNumber}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Bates Prefix:</span>
                      <span className="font-medium">{caseItem.batesPrefix}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current Number:</span>
                      <span className="font-medium">{caseItem.currentBatesNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status:</span>
                      <span className={`font-medium ${
                        caseItem.status === 'active' ? 'text-green-600' :
                        caseItem.status === 'archived' ? 'text-gray-600' :
                        'text-red-600'
                      }`}>
                        {caseItem.status.charAt(0).toUpperCase() + caseItem.status.slice(1)}
                      </span>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full mt-4">
                    View Details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                {searchTerm ? "No cases found matching your search." : "No cases yet. Create your first case to get started."}
              </p>
              {!searchTerm && (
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

  // Auto-generate Bates prefix from last name
  const handleLastNameChange = (value: string) => {
    setLastName(value);
    if (value && !batesPrefix) {
      const prefix = value.toUpperCase().replace(/[^A-Z]/g, '').substring(0, 6);
      setBatesPrefix(prefix);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Create New Case</DialogTitle>
        <DialogDescription>
          Create a new client case folder. This will set up the folder structure on Google Drive.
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
          <Label htmlFor="isEstate" className="cursor-pointer">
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
          <p className="text-sm font-medium mb-2">Folder Structure Preview:</p>
          <div className="text-xs font-mono space-y-1 text-muted-foreground">
            <div>📁 {isEstate ? `Estate of ${firstName} ${lastName}` : `${lastName}, ${firstName}`}</div>
            <div className="ml-4">📁 Documents</div>
            <div className="ml-8">📁 Original</div>
            <div className="ml-12">📁 01-Medical Records</div>
            <div className="ml-12">📁 02-Medical Bills</div>
            <div className="ml-12">📁 03-Legal Pleadings</div>
            <div className="ml-12">📁 ... (7 default categories)</div>
            <div className="ml-8">📁 Bates Labeled</div>
            <div className="ml-12">📁 01-Medical Records</div>
            <div className="ml-12">📁 02-Medical Bills</div>
            <div className="ml-12">📁 ... (mirrors Original)</div>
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
