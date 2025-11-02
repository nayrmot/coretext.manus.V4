import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2, Save, AlertCircle, FolderTree, Hash, Users, FileText } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface CaseSettingsProps {
  caseId: number;
}

export default function CaseSettings({ caseId }: CaseSettingsProps) {
  const utils = trpc.useUtils();
  
  // Fetch case data
  const { data: caseData, isLoading } = trpc.cases.getById.useQuery({ id: caseId });
  
  // Fetch documents to get accurate counts
  const { data: documents } = trpc.documents.list.useQuery(
    { caseId },
    { enabled: !!caseId }
  );
  
  // Local state for form fields
  const [firstName, setFirstName] = useState(caseData?.firstName || "");
  const [lastName, setLastName] = useState(caseData?.lastName || "");
  const [isEstate, setIsEstate] = useState(caseData?.isEstate ? "1" : "0");
  const [caseNumber, setCaseNumber] = useState(caseData?.caseNumber || "");
  const [status, setStatus] = useState(caseData?.status || "active");
  const [batesPrefix, setBatesPrefix] = useState(caseData?.batesPrefix || "");
  const [zDriveBasePath, setZDriveBasePath] = useState(caseData?.zDriveBasePath || "");
  const [driveFolderId, setDriveFolderId] = useState(caseData?.driveFolderId || "");
  
  // Update local state when data loads
  if (caseData && firstName === "" && lastName === "") {
    setFirstName(caseData.firstName);
    setLastName(caseData.lastName);
    setIsEstate(caseData.isEstate ? "1" : "0");
    setCaseNumber(caseData.caseNumber || "");
    setStatus(caseData.status);
    setBatesPrefix(caseData.batesPrefix);
    setZDriveBasePath(caseData.zDriveBasePath || "");
    setDriveFolderId(caseData.driveFolderId || "");
  }
  
  // Update case mutation
  const updateCase = trpc.cases.update.useMutation({
    onSuccess: () => {
      toast.success("Case settings updated successfully");
      utils.cases.getById.invalidate({ id: caseId });
      utils.cases.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to update case: ${error.message}`);
    },
  });
  
  const handleSave = () => {
    updateCase.mutate({
      id: caseId,
      firstName,
      lastName,
      isEstate: isEstate === "1" ? 1 : 0,
      caseNumber: caseNumber || undefined,
      status: status as "active" | "archived" | "closed",
      batesPrefix,
      zDriveBasePath: zDriveBasePath || undefined,
      driveFolderId: driveFolderId || undefined,
    });
  };
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (!caseData) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>Case not found</AlertDescription>
      </Alert>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Case Settings</h2>
          <p className="text-muted-foreground">
            Configure case information, Bates labeling, and folder structure
          </p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={updateCase.isPending}
        >
          {updateCase.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
      
      {/* Case Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Case Information
          </CardTitle>
          <CardDescription>
            Basic case details and client information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="John"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Doe"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="isEstate">Case Type</Label>
            <Select value={isEstate} onValueChange={setIsEstate}>
              <SelectTrigger id="isEstate">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Individual Client</SelectItem>
                <SelectItem value="1">Estate Case</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {isEstate === "1" 
                ? `Case name will be: "Estate of ${firstName} ${lastName}"`
                : `Case name will be: "${lastName}, ${firstName}"`
              }
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="caseNumber">Case/Matter Number</Label>
            <Input
              id="caseNumber"
              value={caseNumber}
              onChange={(e) => setCaseNumber(e.target.value)}
              placeholder="2024-cv-12456"
            />
            <p className="text-sm text-muted-foreground">
              Optional case or matter number for reference
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="status">Case Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      {/* Bates Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hash className="h-5 w-5" />
            Bates Labeling Configuration
          </CardTitle>
          <CardDescription>
            Configure Bates numbering prefix and view current counter
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="batesPrefix">Bates Prefix</Label>
            <Input
              id="batesPrefix"
              value={batesPrefix}
              onChange={(e) => setBatesPrefix(e.target.value.toUpperCase())}
              placeholder="WICK-PLTF-"
              maxLength={30}
            />
            <p className="text-sm text-muted-foreground">
              Format: [LASTNAME]-PLTF- (up to 30 characters)
            </p>
          </div>
          
          <Separator />
          
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Current Bates Counter</Label>
              <div className="text-2xl font-mono font-bold">
                {caseData.currentBatesNumber.toString().padStart(5, '0')}
              </div>
              <p className="text-sm text-muted-foreground">
                Next document will be: {batesPrefix}{caseData.currentBatesNumber.toString().padStart(5, '0')}
              </p>
            </div>
            
            <div className="space-y-2">
              <Label>Total Documents</Label>
              <div className="text-2xl font-bold">
                {documents?.length || 0}
              </div>
              <p className="text-sm text-muted-foreground">
                Documents processed
              </p>
            </div>
            
            <div className="space-y-2">
              <Label>Total Pages</Label>
              <div className="text-2xl font-bold">
                {documents?.reduce((sum, doc) => sum + (doc.document?.pageCount || 0), 0) || 0}
              </div>
              <p className="text-sm text-muted-foreground">
                Pages labeled (Bates used: {caseData.currentBatesNumber - 1})
              </p>
            </div>
          </div>
          
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> Changing the Bates prefix will only affect new documents. 
              Existing documents will keep their original Bates numbers to maintain legal integrity.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
      
      {/* Folder Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderTree className="h-5 w-5" />
            Folder Structure Configuration
          </CardTitle>
          <CardDescription>
            Configure file storage paths and folder organization
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="zDriveBasePath">Z: Drive Base Path</Label>
            <Input
              id="zDriveBasePath"
              value={zDriveBasePath}
              onChange={(e) => setZDriveBasePath(e.target.value)}
              placeholder="Z:\Shared drives\Clients"
            />
            <p className="text-sm text-muted-foreground">
              Base path for local file organization on Z: drive
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="driveFolderId">Google Drive Folder ID</Label>
            <Input
              id="driveFolderId"
              value={driveFolderId}
              onChange={(e) => setDriveFolderId(e.target.value)}
              placeholder="1a2b3c4d5e6f7g8h9i0j"
            />
            <p className="text-sm text-muted-foreground">
              Google Drive folder ID for cloud storage (optional)
            </p>
          </div>
          
          <Separator />
          
          <div className="space-y-2">
            <Label>Folder Structure</Label>
            <div className="rounded-md border p-4 bg-muted/50">
              <div className="text-sm font-mono space-y-1">
                <div>📁 {lastName}, {firstName}/</div>
                <div className="ml-4">📁 CoreText/</div>
                <div className="ml-4">📁 Communications/</div>
                <div className="ml-4">📁 Contract/</div>
                <div className="ml-4">📁 Documents/</div>
                <div className="ml-8">📁 Original/</div>
                <div className="ml-12">📁 01-Medical Records/</div>
                <div className="ml-12">📁 02-Bills/</div>
                <div className="ml-12">📁 ... (7 categories)</div>
                <div className="ml-8">📁 Bates Labeled/</div>
                <div className="ml-12">📁 01-Medical Records/</div>
                <div className="ml-12">📁 02-Bills/</div>
                <div className="ml-12">📁 ... (7 categories)</div>
                <div className="ml-4">📁 Trial/</div>
                <div className="ml-8">📁 Exhibits/</div>
                <div className="ml-4">📁 ... (other folders)</div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              This structure is automatically created when the case is created. 
              Use the Folders page to manage custom subfolders.
            </p>
          </div>
        </CardContent>
      </Card>
      
      {/* Case Team (Future Enhancement) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Case Team
          </CardTitle>
          <CardDescription>
            Manage user assignments and roles for this case
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Case team management coming soon. This will allow you to assign attorneys 
              and paralegals to specific cases with role-based permissions.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
