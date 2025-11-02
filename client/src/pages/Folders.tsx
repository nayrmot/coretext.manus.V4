import { trpc } from "@/lib/trpc";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import FolderTreeView from "@/components/FolderTreeView";
import DashboardLayout from "@/components/DashboardLayout";

export default function Folders() {
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  
  // Fetch all cases for the selector
  const { data: cases, isLoading: casesLoading } = trpc.cases.list.useQuery();

  const selectedCase = cases?.find(c => c.id === selectedCaseId);

  return (
    <DashboardLayout>
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Folders</h1>
        <p className="text-muted-foreground mt-1">
          Manage case folder structure and custom subfolders
        </p>
      </div>

      {/* Case Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Case</CardTitle>
          <CardDescription>
            Choose a case to view and manage its folder structure
          </CardDescription>
        </CardHeader>
        <CardContent>
          {casesLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading cases...</span>
            </div>
          ) : cases && cases.length > 0 ? (
            <Select
              value={selectedCaseId?.toString()}
              onValueChange={(value) => setSelectedCaseId(parseInt(value))}
            >
              <SelectTrigger className="w-full max-w-md">
                <SelectValue placeholder="Select a case" />
              </SelectTrigger>
              <SelectContent>
                {cases.map((c) => (
                  <SelectItem key={c.id} value={c.id.toString()}>
                    {c.clientLastName}, {c.clientFirstName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm text-muted-foreground">
              No cases found. Create a case first.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Folder Tree View */}
      {selectedCase && (
        <Card>
          <CardHeader>
            <CardTitle>
              Folder Structure: {selectedCase.clientLastName}, {selectedCase.clientFirstName}
            </CardTitle>
            <CardDescription>
              Manage folders and subfolders for this case
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FolderTreeView 
              caseId={selectedCase.id} 
              caseName={`${selectedCase.clientLastName}, ${selectedCase.clientFirstName}`}
            />
          </CardContent>
        </Card>
      )}
    </div>
    </DashboardLayout>
  );
}
