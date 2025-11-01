import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { FolderPlus, Folder, Trash2, AlertCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface TrialFoldersManagerProps {
  caseId: number;
}

export function TrialFoldersManager({ caseId }: TrialFoldersManagerProps) {
  const [newFolderName, setNewFolderName] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const utils = trpc.useUtils();

  const { data: subfolders, isLoading } = trpc.cases.getTrialSubfolders.useQuery(
    { caseId },
    { enabled: !!caseId }
  );

  const createMutation = trpc.cases.createTrialSubfolder.useMutation({
    onSuccess: (data) => {
      toast.success(`Created subfolder: ${data.folderName}`);
      setNewFolderName("");
      setIsDialogOpen(false);
      utils.cases.getTrialSubfolders.invalidate({ caseId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create subfolder");
    },
  });

  const deleteMutation = trpc.cases.deleteTrialSubfolder.useMutation({
    onSuccess: () => {
      toast.success("Subfolder deleted successfully");
      utils.cases.getTrialSubfolders.invalidate({ caseId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete subfolder");
    },
  });

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) {
      toast.error("Please enter a folder name");
      return;
    }
    createMutation.mutate({ caseId, subfolderName: newFolderName.trim() });
  };

  const handleDeleteFolder = (folderName: string) => {
    if (folderName === "Exhibits") {
      toast.error("Cannot delete the default Exhibits folder");
      return;
    }
    
    if (confirm(`Are you sure you want to delete the "${folderName}" folder? This action cannot be undone.`)) {
      deleteMutation.mutate({ caseId, subfolderName: folderName });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Trial Folder Management</CardTitle>
            <CardDescription>
              Manage subfolders within the Trial folder for organizing trial materials
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <FolderPlus className="w-4 h-4 mr-2" />
                New Subfolder
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Trial Subfolder</DialogTitle>
                <DialogDescription>
                  Create a new subfolder within the Trial folder to organize your trial materials.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="folderName">Folder Name</Label>
                  <Input
                    id="folderName"
                    placeholder="e.g., Witness Statements, Evidence Photos"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleCreateFolder();
                      }
                    }}
                  />
                </div>
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-blue-800">
                    The folder will be created at: <br />
                    <code className="text-xs bg-white px-1 py-0.5 rounded">
                      Trial/{newFolderName || "[Folder Name]"}
                    </code>
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreateFolder}
                  disabled={createMutation.isPending || !newFolderName.trim()}
                >
                  {createMutation.isPending ? "Creating..." : "Create Folder"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : !subfolders || subfolders.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Folder className="w-12 h-12 mx-auto mb-2 text-gray-400" />
            <p>No subfolders yet. Create your first subfolder to get started.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {subfolders.map((folder) => (
              <div
                key={folder}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <Folder className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-medium">{folder}</p>
                    <p className="text-sm text-gray-500">Trial/{folder}</p>
                  </div>
                  {folder === "Exhibits" && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      Default
                    </span>
                  )}
                </div>
                {folder !== "Exhibits" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteFolder(folder)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
