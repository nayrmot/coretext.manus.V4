import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, Building2, Shield, Briefcase, Scale, HelpCircle, Search, X, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";

type ProviderType = "hospital" | "insurance" | "employer" | "attorney" | "other";

interface ProviderFormData {
  name: string;
  providerType: ProviderType;
  address: string;
  contactInfo: string;
  notes: string;
}

const providerTypeIcons: Record<ProviderType, typeof Building2> = {
  hospital: Building2,
  insurance: Shield,
  employer: Briefcase,
  attorney: Scale,
  other: HelpCircle,
};

const providerTypeLabels: Record<ProviderType, string> = {
  hospital: "Hospital/Medical",
  insurance: "Insurance Company",
  employer: "Employer",
  attorney: "Attorney/Law Firm",
  other: "Other",
};

export default function Providers() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name-asc" | "name-desc" | "type" | "address">("name-asc");
  const [formData, setFormData] = useState<ProviderFormData>({
    name: "",
    providerType: "hospital",
    address: "",
    contactInfo: "",
    notes: "",
  });

  const { data: providers = [], refetch } = trpc.providers.list.useQuery();
  
  // Filter providers by search query
  const filteredProviders = useMemo(() => {
    if (!searchQuery.trim()) return providers;
    
    const query = searchQuery.toLowerCase();
    return providers.filter(provider => 
      provider.name.toLowerCase().includes(query) ||
      provider.providerType.toLowerCase().includes(query) ||
      (provider.address && provider.address.toLowerCase().includes(query)) ||
      (provider.contactInfo && provider.contactInfo.toLowerCase().includes(query)) ||
      (provider.notes && provider.notes.toLowerCase().includes(query))
    );
  }, [providers, searchQuery]);
  
  // Sort filtered providers
  const sortedProviders = useMemo(() => {
    const sorted = [...filteredProviders];
    
    switch (sortBy) {
      case "name-asc":
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      case "name-desc":
        return sorted.sort((a, b) => b.name.localeCompare(a.name));
      case "type":
        return sorted.sort((a, b) => a.providerType.localeCompare(b.providerType));
      case "address":
        return sorted.sort((a, b) => {
          const aAddr = a.address || "";
          const bAddr = b.address || "";
          return aAddr.localeCompare(bAddr);
        });
      default:
        return sorted;
    }
  }, [filteredProviders, sortBy]);
  const createMutation = trpc.providers.create.useMutation();
  const updateMutation = trpc.providers.update.useMutation();
  const deleteMutation = trpc.providers.delete.useMutation();

  const handleCreate = async () => {
    try {
      await createMutation.mutateAsync(formData);
      toast.success("Provider created successfully");
      setIsCreateDialogOpen(false);
      setFormData({
        name: "",
        providerType: "hospital",
        address: "",
        contactInfo: "",
        notes: "",
      });
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to create provider");
    }
  };

  const handleEdit = (provider: any) => {
    setSelectedProvider(provider);
    setFormData({
      name: provider.name,
      providerType: provider.providerType,
      address: provider.address || "",
      contactInfo: provider.contactInfo || "",
      notes: provider.notes || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedProvider) return;
    
    try {
      await updateMutation.mutateAsync({
        id: selectedProvider.id,
        ...formData,
      });
      toast.success("Provider updated successfully");
      setIsEditDialogOpen(false);
      setSelectedProvider(null);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to update provider");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedProvider) return;
    
    try {
      await deleteMutation.mutateAsync({ id: selectedProvider.id });
      toast.success("Provider deleted successfully");
      setIsDeleteDialogOpen(false);
      setSelectedProvider(null);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete provider");
    }
  };

  const handleDelete = (provider: any) => {
    setSelectedProvider(provider);
    setIsDeleteDialogOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="container py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Document Providers</h1>
            <p className="text-muted-foreground mt-1">
              Manage hospitals, insurance companies, and other document sources
            </p>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Provider
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Providers ({providers.length})</CardTitle>
            <CardDescription>
              Track document sources for multi-version document management
            </CardDescription>
            {providers.length > 0 && (
              <div className="flex gap-3 mt-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search providers by name, type, address, or contact info..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-9"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                  <SelectTrigger className="w-[180px]">
                    <ArrowUpDown className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                    <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                    <SelectItem value="type">Type</SelectItem>
                    <SelectItem value="address">Address</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {providers.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  No providers yet. Add providers to track document sources.
                </p>
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Provider
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Contact Info</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedProviders.length === 0 && searchQuery ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12">
                        <Search className="h-12 w-12 mx-auto text-muted-foreground mb-3 opacity-50" />
                        <p className="text-muted-foreground mb-2">No providers found matching "{searchQuery}"</p>
                        <Button
                          variant="link"
                          onClick={() => setSearchQuery("")}
                        >
                          Clear search
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : (
                    sortedProviders.map((provider: any) => {
                    const Icon = providerTypeIcons[provider.providerType as ProviderType];
                    return (
                      <TableRow key={provider.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">
                              {providerTypeLabels[provider.providerType as ProviderType]}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{provider.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {provider.contactInfo || "-"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {provider.address || "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(provider)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(provider)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Provider Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Provider</DialogTitle>
            <DialogDescription>
              Add a hospital, insurance company, or other document source
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Provider Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Cleveland Clinic"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="type">Provider Type *</Label>
              <Select
                value={formData.providerType}
                onValueChange={(value) => setFormData({ ...formData, providerType: value as ProviderType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(providerTypeLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="contactInfo">Contact Information</Label>
              <Input
                id="contactInfo"
                value={formData.contactInfo}
                onChange={(e) => setFormData({ ...formData, contactInfo: e.target.value })}
                placeholder="Phone, email, or fax"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Street address, city, state, ZIP"
                rows={2}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Additional information about this provider"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={!formData.name}>
              Create Provider
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Provider Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Provider</DialogTitle>
            <DialogDescription>
              Update provider information
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Provider Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-type">Provider Type *</Label>
              <Select
                value={formData.providerType}
                onValueChange={(value) => setFormData({ ...formData, providerType: value as ProviderType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(providerTypeLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-contactInfo">Contact Information</Label>
              <Input
                id="edit-contactInfo"
                value={formData.contactInfo}
                onChange={(e) => setFormData({ ...formData, contactInfo: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-address">Address</Label>
              <Textarea
                id="edit-address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={2}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={!formData.name}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Provider?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedProvider?.name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete Provider
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
