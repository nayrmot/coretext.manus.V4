import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Download, Eye, FileText, FolderOpen, Trash2, Upload, Settings } from "lucide-react";
import { useParams, useLocation } from "wouter";
import { useRef, useState } from "react";
import { toast } from "sonner";
import FolderTreeView from "@/components/FolderTreeView";
import CaseSettings from "./CaseSettings";
import SuggestedProviders from "@/components/SuggestedProviders";

export default function CaseDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const caseId = params.id ? Number(params.id) : undefined;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: caseData, isLoading: caseLoading } = trpc.cases.list.useQuery();
  const { data: documents, isLoading: docsLoading } = trpc.documents.list.useQuery(
    { caseId: caseId! },
    { enabled: !!caseId }
  );

  const currentCase = caseData?.find((c) => c.id === caseId);

  if (caseLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading case details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!currentCase) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-xl text-gray-600">Case not found</p>
            <Button onClick={() => setLocation("/cases")} className="mt-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Cases
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const documentsByCategory = documents?.reduce((acc, doc) => {
    const categoryName = doc.category?.categoryName || "Uncategorized";
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(doc);
    return acc;
  }, {} as Record<string, typeof documents>);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0 || !caseId) return;

    setIsUploading(true);
    const formData = new FormData();
    
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });
    formData.append('caseId', caseId.toString());

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const result = await response.json();
      toast.success(`Successfully uploaded ${result.filesUploaded} file(s)`);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Refresh documents list
      window.location.reload();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to upload files');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => setLocation("/cases")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{currentCase.clientName}</h1>
              <p className="text-gray-600">{currentCase.caseNumber}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <FolderOpen className="w-4 h-4 mr-2" />
              Open Folder
            </Button>
            <Button onClick={handleUploadClick} disabled={isUploading}>
              <Upload className="w-4 h-4 mr-2" />
              {isUploading ? 'Uploading...' : 'Upload Documents'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.tiff,.tif,.doc,.docx,.xls,.xlsx,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Case Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge className="bg-green-100 text-green-800">
                {currentCase.status}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Bates Prefix</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-mono font-semibold">{currentCase.batesPrefix}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Current Bates #</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{currentCase.currentBatesNumber}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{documents?.length || 0}</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="documents" className="space-y-4">
          <TabsList>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="providers">Suggested Providers</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="folders">Folders</TabsTrigger>
            <TabsTrigger value="details">Case Details</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>All Documents</CardTitle>
                <CardDescription>
                  {documents?.length || 0} documents in this case
                </CardDescription>
              </CardHeader>
              <CardContent>
                {docsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading documents...</p>
                  </div>
                ) : documents && documents.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Filename</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Bates Number</TableHead>
                        <TableHead>Pages</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documents.map((doc) => (
                        <TableRow key={doc.document.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-gray-400" />
                              {doc.document.filename}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {doc.category?.categoryName || "Uncategorized"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {doc.document.batesStart || "-"}
                          </TableCell>
                          <TableCell>{doc.document.pageCount || "-"}</TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {new Date(doc.document.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600">No documents uploaded yet</p>
                    <Button className="mt-4" onClick={handleUploadClick} disabled={isUploading}>
                      <Upload className="w-4 h-4 mr-2" />
                      {isUploading ? 'Uploading...' : 'Upload First Document'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="providers" className="space-y-4">
            <SuggestedProviders caseId={caseId!} />
          </TabsContent>

          <TabsContent value="categories" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {documentsByCategory && Object.entries(documentsByCategory).map(([category, docs]) => (
                <Card key={category}>
                  <CardHeader>
                    <CardTitle className="text-lg">{category}</CardTitle>
                    <CardDescription>{docs.length} documents</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {docs.slice(0, 5).map((doc) => (
                        <div key={doc.document.id} className="flex items-center justify-between text-sm">
                          <span className="truncate">{doc.document.filename}</span>
                          <span className="font-mono text-xs text-gray-600">
                            {doc.document.batesStart || "-"}
                          </span>
                        </div>
                      ))}
                      {docs.length > 5 && (
                        <p className="text-sm text-gray-600">
                          +{docs.length - 5} more
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!documentsByCategory || Object.keys(documentsByCategory).length === 0) && (
                <Card className="col-span-2">
                  <CardContent className="py-12 text-center">
                    <p className="text-gray-600">No documents to categorize yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="folders" className="space-y-4">
            <FolderTreeView 
              caseId={caseId!} 
              caseName={`${currentCase.lastName}, ${currentCase.firstName}`}
            />
          </TabsContent>

          <TabsContent value="details" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Case Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Client Name</p>
                    <p className="text-lg">{currentCase.clientName}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Case Number</p>
                    <p className="text-lg">{currentCase.caseNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Bates Prefix</p>
                    <p className="text-lg font-mono">{currentCase.batesPrefix}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Status</p>
                    <Badge className="bg-green-100 text-green-800 mt-1">
                      {currentCase.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Created</p>
                    <p className="text-lg">{new Date(currentCase.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Last Updated</p>
                    <p className="text-lg">{new Date(currentCase.updatedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="settings">
            <CaseSettings caseId={caseId!} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
