import { ChevronDown, ChevronRight, Folder, FolderPlus, Plus, Trash2, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import { Info } from "lucide-react";

interface FolderNode {
  name: string;
  path: string;
  children?: FolderNode[];
  isCustom?: boolean;
}

interface FolderTreeViewProps {
  caseId: number;
  caseName: string;
}

export default function FolderTreeView({ caseId, caseName }: FolderTreeViewProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedParentPath, setSelectedParentPath] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [renamingFolderPath, setRenamingFolderPath] = useState("");
  const [renameFolderName, setRenameFolderName] = useState("");

  const utils = trpc.useUtils();

  // Fetch custom subfolders
  const { data: customFolders = [] } = trpc.cases.getCustomSubfolders.useQuery({ caseId });

  // Create subfolder mutation
  const createSubfolder = trpc.cases.createCustomSubfolder.useMutation({
    onSuccess: () => {
      toast.success("Subfolder created successfully");
      setShowCreateDialog(false);
      setNewFolderName("");
      setSelectedParentPath("");
      utils.cases.getCustomSubfolders.invalidate({ caseId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create subfolder");
    },
  });

  // Delete subfolder mutation
  const deleteSubfolder = trpc.cases.deleteCustomSubfolder.useMutation({
    onSuccess: () => {
      toast.success("Subfolder deleted successfully");
      utils.cases.getCustomSubfolders.invalidate({ caseId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete subfolder");
    },
  });

  // Rename subfolder mutation
  const renameSubfolder = trpc.cases.renameCustomSubfolder.useMutation({
    onSuccess: () => {
      toast.success("Subfolder renamed successfully");
      setShowRenameDialog(false);
      setRenameFolderName("");
      setRenamingFolderPath("");
      utils.cases.getCustomSubfolders.invalidate({ caseId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to rename subfolder");
    },
  });

  // Main folder structure
  const mainFolders: FolderNode[] = [
    { name: "CoreText", path: "CoreText" },
    { name: "Communications", path: "Communications", children: [
      { name: "Client", path: "Communications/Client" }
    ]},
    { name: "Contract", path: "Contract" },
    { name: "Costs", path: "Costs" },
    { name: "Discovery", path: "Discovery" },
    { 
      name: "Documents", 
      path: "Documents",
      children: [
        { 
          name: "Original", 
          path: "Documents/Original",
          children: [
            { name: "01-Medical Records", path: "Documents/Original/01-Medical Records" },
            { name: "02-Medical Bills", path: "Documents/Original/02-Medical Bills" },
            { name: "03-Legal Pleadings", path: "Documents/Original/03-Legal Pleadings" },
            { name: "04-Correspondence", path: "Documents/Original/04-Correspondence" },
            { name: "05-Discovery Documents", path: "Documents/Original/05-Discovery Documents" },
            { name: "06-Expert Reports", path: "Documents/Original/06-Expert Reports" },
            { name: "07-Photographs", path: "Documents/Original/07-Photographs" },
          ]
        },
        { 
          name: "Bates Labeled", 
          path: "Documents/Bates Labeled",
          children: [
            { name: "01-Medical Records", path: "Documents/Bates Labeled/01-Medical Records" },
            { name: "02-Medical Bills", path: "Documents/Bates Labeled/02-Medical Bills" },
            { name: "03-Legal Pleadings", path: "Documents/Bates Labeled/03-Legal Pleadings" },
            { name: "04-Correspondence", path: "Documents/Bates Labeled/04-Correspondence" },
            { name: "05-Discovery Documents", path: "Documents/Bates Labeled/05-Discovery Documents" },
            { name: "06-Expert Reports", path: "Documents/Bates Labeled/06-Expert Reports" },
            { name: "07-Photographs", path: "Documents/Bates Labeled/07-Photographs" },
          ]
        }
      ]
    },
    { 
      name: "Experts", 
      path: "Experts",
      children: [
        { name: "Plaintiffs", path: "Experts/Plaintiffs" },
        { name: "Defendants", path: "Experts/Defendants" }
      ]
    },
    { name: "Motions", path: "Motions" },
    { name: "Notices", path: "Notices" },
    { name: "Pleadings", path: "Pleadings" },
    { name: "Research", path: "Research" },
    { name: "Settlement", path: "Settlement" },
    { name: "Subrogation/Medicaid", path: "Subrogation/Medicaid" },
    { 
      name: "Trial", 
      path: "Trial",
      children: [
        { name: "Exhibits", path: "Trial/Exhibits" }
      ]
    },
  ];

  // Merge custom folders into the tree
  const buildFolderTree = (): FolderNode[] => {
    const tree = JSON.parse(JSON.stringify(mainFolders)); // Deep clone
    
    customFolders.forEach((customFolder: { folderPath: string }) => {
      const parts = customFolder.folderPath.split('/');
      let currentLevel: FolderNode[] = tree;
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const currentPath = parts.slice(0, i + 1).join('/');
        
        let existingNode = currentLevel.find(node => node.path === currentPath);
        
        if (!existingNode) {
          const newNode: FolderNode = {
            name: part,
            path: currentPath,
            isCustom: i === parts.length - 1,
            children: []
          };
          currentLevel.push(newNode);
          existingNode = newNode;
        }
        
        if (!existingNode.children) {
          existingNode.children = [];
        }
        currentLevel = existingNode.children;
      }
    });
    
    return tree;
  };

  const folderTree = buildFolderTree();

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const handleCreateSubfolder = (parentPath: string) => {
    setSelectedParentPath(parentPath);
    setShowCreateDialog(true);
  };

  const handleSubmitCreate = () => {
    if (!newFolderName.trim()) {
      toast.error("Please enter a folder name");
      return;
    }

    const folderPath = `${selectedParentPath}/${newFolderName.trim()}`;
    createSubfolder.mutate({ caseId, folderPath });
  };

  const handleDeleteSubfolder = (folderPath: string) => {
    if (confirm(`Are you sure you want to delete the subfolder "${folderPath}"?`)) {
      deleteSubfolder.mutate({ caseId, folderPath });
    }
  };

  const handleRenameSubfolder = (folderPath: string) => {
    const folderName = folderPath.split('/').pop() || '';
    setRenamingFolderPath(folderPath);
    setRenameFolderName(folderName);
    setShowRenameDialog(true);
  };

  const handleSubmitRename = () => {
    if (!renameFolderName.trim()) {
      toast.error("Please enter a folder name");
      return;
    }

    renameSubfolder.mutate({
      caseId,
      oldFolderPath: renamingFolderPath,
      newFolderName: renameFolderName.trim(),
    });
  };

  const renderFolderNode = (node: FolderNode, level: number = 0) => {
    const isExpanded = expandedFolders.has(node.path);
    const hasChildren = node.children && node.children.length > 0;
    const indent = level * 24;

    return (
      <div key={node.path}>
        <div
          className="flex items-center gap-2 py-2 px-3 hover:bg-accent rounded-md group"
          style={{ paddingLeft: `${indent + 12}px` }}
        >
          {hasChildren ? (
            <button
              onClick={() => toggleFolder(node.path)}
              className="p-0.5 hover:bg-accent-foreground/10 rounded"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
          ) : (
            <div className="w-5" />
          )}
          
          <Folder className="h-4 w-4 text-blue-500" />
          
          <span className="flex-1 text-sm">{node.name}</span>
          
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => handleCreateSubfolder(node.path)}
              title="Add subfolder"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
            
            {node.isCustom && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0"
                  onClick={() => handleRenameSubfolder(node.path)}
                  title="Rename subfolder"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                  onClick={() => handleDeleteSubfolder(node.path)}
                  title="Delete subfolder"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map(child => renderFolderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Case Folder Structure</h3>
          <p className="text-sm text-muted-foreground">
            Manage folders and subfolders for {caseName}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setExpandedFolders(new Set(folderTree.map(f => f.path)))}
        >
          <FolderPlus className="h-4 w-4 mr-2" />
          Expand All
        </Button>
      </div>

      <div className="border rounded-lg p-4 bg-card">
        {folderTree.map(node => renderFolderNode(node))}
      </div>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Subfolder</DialogTitle>
            <DialogDescription>
              Create a new subfolder to organize your case materials.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="folderName">Folder Name</Label>
              <Input
                id="folderName"
                placeholder="e.g., Witness Statements, Evidence Photos"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmitCreate();
                  }
                }}
              />
            </div>

            {selectedParentPath && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  The folder will be created at:{" "}
                  <code className="text-xs bg-muted px-1 py-0.5 rounded">
                    {selectedParentPath}/{newFolderName || "[Folder Name]"}
                  </code>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmitCreate}
              disabled={createSubfolder.isPending || !newFolderName.trim()}
            >
              {createSubfolder.isPending ? "Creating..." : "Create Folder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showRenameDialog} onOpenChange={setShowRenameDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Subfolder</DialogTitle>
            <DialogDescription>
              Enter a new name for this subfolder.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="renameFolderName">New Folder Name</Label>
              <Input
                id="renameFolderName"
                placeholder="e.g., Witness Statements, Evidence Photos"
                value={renameFolderName}
                onChange={(e) => setRenameFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmitRename();
                  }
                }}
              />
            </div>

            {renamingFolderPath && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Renaming: <code className="text-xs bg-muted px-1 py-0.5 rounded">{renamingFolderPath}</code>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRenameDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmitRename}
              disabled={renameSubfolder.isPending || !renameFolderName.trim()}
            >
              {renameSubfolder.isPending ? "Renaming..." : "Rename Folder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
