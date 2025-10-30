import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { Settings as SettingsIcon, Save, Eye, EyeOff, CheckCircle2, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Settings() {
  const [showGoogleSecret, setShowGoogleSecret] = useState(false);
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  
  // Google OAuth Settings
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleClientSecret, setGoogleClientSecret] = useState("");
  
  // OpenAI Settings
  const [openAIKey, setOpenAIKey] = useState("");
  
  // System Settings
  const [basePath, setBasePath] = useState("Z:\\Shared drives\\Clients");
  const [firmName, setFirmName] = useState("Ryan LLP");
  const [firmDomain, setFirmDomain] = useState("ryanllp.com");
  
  // Storage Settings
  const [storageMode, setStorageMode] = useState<'local' | 'google_drive'>('local');
  const [googleDriveCredentials, setGoogleDriveCredentials] = useState("");
  
  // Load existing settings
  const { data: settings, isLoading, refetch } = trpc.settings.get.useQuery();
  
  useEffect(() => {
    if (settings) {
      setGoogleClientId(settings.googleClientId || "");
      setGoogleClientSecret(settings.googleClientSecret || "");
      setOpenAIKey(settings.openAIKey || "");
      setBasePath(settings.basePath || "Z:\\Shared drives\\Clients");
      setFirmName(settings.firmName || "Ryan LLP");
      setFirmDomain(settings.firmDomain || "ryanllp.com");
      setStorageMode((settings.storageMode as 'local' | 'google_drive') || 'local');
      setGoogleDriveCredentials(settings.googleDriveCredentials || "");
    }
  }, [settings]);
  
  const saveSettingsMutation = trpc.settings.update.useMutation({
    onSuccess: () => {
      toast.success("Settings saved successfully!");
      refetch();
    },
    onError: (error: any) => {
      toast.error(`Failed to save settings: ${error.message}`);
    },
  });

  const handleSaveGoogleSettings = () => {
    if (!googleClientId || !googleClientSecret) {
      toast.error("Please fill in all Google OAuth fields");
      return;
    }
    
    saveSettingsMutation.mutate({
      googleClientId,
      googleClientSecret,
    });
  };

  const handleSaveOpenAISettings = () => {
    if (!openAIKey) {
      toast.error("Please enter your OpenAI API key");
      return;
    }
    
    saveSettingsMutation.mutate({
      openAIKey,
    });
  };

  const handleSaveSystemSettings = () => {
    if (!basePath || !firmName || !firmDomain) {
      toast.error("Please fill in all system settings");
      return;
    }
    
    saveSettingsMutation.mutate({
      basePath,
      firmName,
      firmDomain,
    });
  };

  const handleSaveStorageSettings = () => {
    if (storageMode === 'google_drive' && !googleDriveCredentials) {
      toast.error("Please provide Google Drive credentials for Google Drive mode");
      return;
    }
    
    saveSettingsMutation.mutate({
      storageMode,
      googleDriveCredentials,
    });
  };

  const handleBrowseFolder = async () => {
    try {
      // Check if the browser supports the File System Access API
      if ('showDirectoryPicker' in window) {
        // @ts-ignore - showDirectoryPicker is not in TypeScript types yet
        const dirHandle = await window.showDirectoryPicker({
          mode: 'read',
        });
        
        // Get the full path if available (not all browsers provide this)
        // For most browsers, we'll get a handle but not the actual path
        // In that case, we'll use the directory name
        const path = dirHandle.name;
        
        // Try to construct a reasonable path
        // Note: Full path access is limited in browsers for security
        toast.info(`Selected folder: ${path}. Please verify the full path is correct.`);
        
        // If we can't get the full path, ask user to enter it manually
        toast.info("Browser security limits prevent reading the full path. Please enter the complete path manually.");
      } else {
        // Browser doesn't support folder picker
        toast.error("Your browser doesn't support folder selection. Please enter the path manually.");
      }
    } catch (error: any) {
      // User cancelled or error occurred
      if (error.name !== 'AbortError') {
        toast.error("Failed to open folder picker. Please enter the path manually.");
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-2">
            Configure system settings and API credentials
          </p>
        </div>

        <Tabs defaultValue="google" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-[800px]">
            <TabsTrigger value="google">Google OAuth</TabsTrigger>
            <TabsTrigger value="openai">OpenAI</TabsTrigger>
            <TabsTrigger value="storage">Storage</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>

          {/* Google OAuth Settings */}
          <TabsContent value="google" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Google OAuth Configuration</CardTitle>
                <CardDescription>
                  Configure Google OAuth credentials for Gmail and Google Drive integration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>How to get Google OAuth credentials:</strong>
                    <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
                      <li>Go to <a href="https://console.cloud.google.com/apis/credentials?project=coretext-452113" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Cloud Console</a></li>
                      <li>Click "Create Credentials" → "OAuth client ID"</li>
                      <li>Application type: <strong>Web application</strong></li>
                      <li>Add authorized redirect URI: <code className="bg-muted px-1 py-0.5 rounded">https://your-domain.com/auth/google/callback</code></li>
                      <li>Copy the Client ID and Client Secret below</li>
                    </ol>
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="googleClientId">
                      Google Client ID <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="googleClientId"
                      type="text"
                      value={googleClientId}
                      onChange={(e) => setGoogleClientId(e.target.value)}
                      placeholder="123456789-abc...apps.googleusercontent.com"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your Google OAuth Client ID from Google Cloud Console
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="googleClientSecret">
                      Google Client Secret <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="googleClientSecret"
                        type={showGoogleSecret ? "text" : "password"}
                        value={googleClientSecret}
                        onChange={(e) => setGoogleClientSecret(e.target.value)}
                        placeholder="GOCSPX-abc123xyz..."
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowGoogleSecret(!showGoogleSecret)}
                      >
                        {showGoogleSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Your Google OAuth Client Secret (keep this secure)
                    </p>
                  </div>

                  {settings && 'googleClientId' in settings && settings.googleClientId && (
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        Google OAuth credentials are configured
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button 
                    onClick={handleSaveGoogleSettings}
                    disabled={saveSettingsMutation.isPending}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saveSettingsMutation.isPending ? "Saving..." : "Save Google Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Storage Settings */}
          <TabsContent value="storage" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>File Storage Configuration</CardTitle>
                <CardDescription>
                  Choose between local Z: drive storage (development) or Google Drive API (production)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Storage Modes:</strong>
                    <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                      <li><strong>Local Z: Drive:</strong> For development - copies files to mapped network drive</li>
                      <li><strong>Google Drive API:</strong> For production - uploads files directly to Google Drive</li>
                    </ul>
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="storageMode">
                      Storage Mode <span className="text-red-500">*</span>
                    </Label>
                    <select
                      id="storageMode"
                      value={storageMode}
                      onChange={(e) => setStorageMode(e.target.value as 'local' | 'google_drive')}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <option value="local">Local Z: Drive (Development)</option>
                      <option value="google_drive">Google Drive API (Production)</option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Current mode: <strong>{storageMode === 'local' ? 'Local Z: Drive' : 'Google Drive API'}</strong>
                    </p>
                  </div>

                  {storageMode === 'google_drive' && (
                    <>
                      <Alert className="bg-yellow-50 border-yellow-200">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        <AlertDescription className="text-yellow-800">
                          <strong>Google Drive Service Account Setup:</strong>
                          <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
                            <li>Go to <a href="https://console.cloud.google.com/iam-admin/serviceaccounts?project=coretext-452113" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Cloud Console</a></li>
                            <li>Create a service account with Drive API access</li>
                            <li>Download the JSON key file</li>
                            <li>Paste the entire JSON content below</li>
                          </ol>
                        </AlertDescription>
                      </Alert>

                      <div className="space-y-2">
                        <Label htmlFor="googleDriveCredentials">
                          Google Drive Service Account JSON <span className="text-red-500">*</span>
                        </Label>
                        <textarea
                          id="googleDriveCredentials"
                          value={googleDriveCredentials}
                          onChange={(e) => setGoogleDriveCredentials(e.target.value)}
                          placeholder='{\n  "type": "service_account",\n  "project_id": "...",\n  ...\n}'
                          className="flex min-h-[200px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-mono"
                        />
                        <p className="text-xs text-muted-foreground">
                          Paste the complete JSON content from your service account key file
                        </p>
                      </div>
                    </>
                  )}

                  {storageMode === 'local' && (
                    <Alert className="bg-blue-50 border-blue-200">
                      <AlertCircle className="h-4 w-4 text-blue-600" />
                      <AlertDescription className="text-blue-800">
                        <strong>Local Z: Drive Mode:</strong> Files will be copied to the Z: drive path configured in System settings.
                        Make sure the Z: drive is mapped and accessible on this machine.
                      </AlertDescription>
                    </Alert>
                  )}

                  {settings && 'storageMode' in settings && settings.storageMode && (
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        Storage mode configured: <strong>{settings.storageMode === 'local' ? 'Local Z: Drive' : 'Google Drive API'}</strong>
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button 
                    onClick={handleSaveStorageSettings}
                    disabled={saveSettingsMutation.isPending}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saveSettingsMutation.isPending ? "Saving..." : "Save Storage Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* OpenAI Settings */}
          <TabsContent value="openai" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>OpenAI API Configuration</CardTitle>
                <CardDescription>
                  Configure OpenAI API key for document classification and AI features
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>How to get OpenAI API key:</strong>
                    <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
                      <li>Go to <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">OpenAI API Keys</a></li>
                      <li>Click "Create new secret key"</li>
                      <li>Give it a name (e.g., "CoreText Document Management")</li>
                      <li>Copy the key immediately (you won't see it again)</li>
                      <li>Paste it below</li>
                    </ol>
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="openAIKey">
                      OpenAI API Key <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="openAIKey"
                        type={showOpenAIKey ? "text" : "password"}
                        value={openAIKey}
                        onChange={(e) => setOpenAIKey(e.target.value)}
                        placeholder="sk-proj-..."
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowOpenAIKey(!showOpenAIKey)}
                      >
                        {showOpenAIKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Your OpenAI API key for AI-powered document classification
                    </p>
                  </div>

                  {settings && 'openAIKey' in settings && settings.openAIKey && (
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        OpenAI API key is configured
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button 
                    onClick={handleSaveOpenAISettings}
                    disabled={saveSettingsMutation.isPending}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saveSettingsMutation.isPending ? "Saving..." : "Save OpenAI Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* System Settings */}
          <TabsContent value="system" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>System Configuration</CardTitle>
                <CardDescription>
                  Configure system-wide settings and paths
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="basePath">
                      Base Path for Client Folders <span className="text-red-500">*</span>
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="basePath"
                        type="text"
                        value={basePath}
                        onChange={(e) => setBasePath(e.target.value)}
                        placeholder="Z:\Shared drives\Clients"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleBrowseFolder}
                      >
                        Browse
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      The root path where client folders will be created. Examples:
                      <br />
                      Windows: <code className="bg-muted px-1 py-0.5 rounded">Z:\Shared drives\Clients</code>
                      <br />
                      Mac/Linux: <code className="bg-muted px-1 py-0.5 rounded">/Volumes/GoogleDrive/Clients</code>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="firmName">
                      Firm Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="firmName"
                      type="text"
                      value={firmName}
                      onChange={(e) => setFirmName(e.target.value)}
                      placeholder="Ryan LLP"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your law firm's name
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="firmDomain">
                      Firm Email Domain <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="firmDomain"
                      type="text"
                      value={firmDomain}
                      onChange={(e) => setFirmDomain(e.target.value)}
                      placeholder="ryanllp.com"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your Google Workspace domain (without @)
                    </p>
                  </div>

                  <Button 
                    onClick={handleSaveSystemSettings}
                    disabled={saveSettingsMutation.isPending}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saveSettingsMutation.isPending ? "Saving..." : "Save System Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
