import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Loader2, Building2, FileText, Briefcase, Scale, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import AddProviderDialog from "@/components/AddProviderDialog";

interface SuggestedProvidersProps {
  caseId: number;
}

const PROVIDER_TYPE_ICONS = {
  hospital: Building2,
  insurance: FileText,
  employer: Briefcase,
  attorney: Scale,
  other: HelpCircle,
};

const PROVIDER_TYPE_LABELS = {
  hospital: "Hospital/Medical Center",
  insurance: "Insurance Company",
  employer: "Employer",
  attorney: "Attorney",
  other: "Other",
};

export default function SuggestedProviders({ caseId }: SuggestedProvidersProps) {
  const utils = trpc.useUtils();
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());

  // Fetch suggestions
  const { data: suggestions = [], isLoading } = trpc.providers.getSuggestions.useQuery({ caseId });

  // Accept mutation
  const acceptMutation = trpc.providers.acceptSuggestion.useMutation({
    onMutate: ({ suggestionId }) => {
      setProcessingIds(prev => new Set(prev).add(suggestionId));
    },
    onSuccess: (_, { suggestionId }) => {
      toast.success("Provider accepted and added to your providers list");
      utils.providers.getSuggestions.invalidate({ caseId });
      utils.providers.list.invalidate();
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(suggestionId);
        return next;
      });
    },
    onError: (error, { suggestionId }) => {
      toast.error(`Failed to accept provider: ${error.message}`);
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(suggestionId);
        return next;
      });
    },
  });

  // Reject mutation
  const rejectMutation = trpc.providers.rejectSuggestion.useMutation({
    onMutate: ({ suggestionId }) => {
      setProcessingIds(prev => new Set(prev).add(suggestionId));
    },
    onSuccess: (_, { suggestionId }) => {
      toast.success("Provider suggestion rejected");
      utils.providers.getSuggestions.invalidate({ caseId });
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(suggestionId);
        return next;
      });
    },
    onError: (error, { suggestionId }) => {
      toast.error(`Failed to reject provider: ${error.message}`);
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(suggestionId);
        return next;
      });
    },
  });

  const handleAccept = (suggestionId: number) => {
    acceptMutation.mutate({ suggestionId });
  };

  const handleReject = (suggestionId: number) => {
    rejectMutation.mutate({ suggestionId });
  };

  // Filter to show only pending suggestions
  const pendingSuggestions = suggestions.filter(s => s.status === 'pending');

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI-Suggested Providers</CardTitle>
          <CardDescription>
            Providers automatically detected from uploaded documents
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (pendingSuggestions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>AI-Suggested Providers</CardTitle>
              <CardDescription>
                Providers automatically detected from uploaded documents
              </CardDescription>
            </div>
            <AddProviderDialog 
              onSuccess={() => {
                utils.providers.list.invalidate();
              }} 
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No provider suggestions yet</p>
            <p className="text-sm mt-1">Upload documents to automatically detect providers, or add manually</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>AI-Suggested Providers ({pendingSuggestions.length})</CardTitle>
            <CardDescription>
              Review and accept providers detected from your documents
            </CardDescription>
          </div>
          <AddProviderDialog 
            onSuccess={() => {
              utils.providers.list.invalidate();
            }} 
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {pendingSuggestions.map((suggestion) => {
          const Icon = PROVIDER_TYPE_ICONS[suggestion.providerType];
          const isProcessing = processingIds.has(suggestion.id);
          const confidencePercent = Math.round(suggestion.confidence * 100);
          
          return (
            <div
              key={suggestion.id}
              className="flex items-start gap-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
            >
              <div className="flex-shrink-0 mt-1">
                <Icon className="h-5 w-5 text-muted-foreground" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <h4 className="font-medium">{suggestion.providerName}</h4>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="secondary" className="text-xs">
                        {PROVIDER_TYPE_LABELS[suggestion.providerType]}
                      </Badge>
                      {suggestion.specialty && (
                        <Badge variant="outline" className="text-xs">
                          {suggestion.specialty}
                        </Badge>
                      )}
                      <Badge 
                        variant={confidencePercent >= 70 ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {confidencePercent}% confidence
                      </Badge>
                    </div>
                    {suggestion.npiNumber && (
                      <p className="text-sm text-muted-foreground mt-1">
                        NPI: {suggestion.npiNumber}
                      </p>
                    )}
                    {suggestion.contactInfo && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {suggestion.contactInfo}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleAccept(suggestion.id)}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          Accept
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReject(suggestion.id)}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 mr-1" />
                          Reject
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
