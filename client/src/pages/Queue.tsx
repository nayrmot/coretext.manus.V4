import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { FileCheck } from "lucide-react";

export default function Queue() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Processing Queue</h1>
          <p className="text-muted-foreground mt-2">
            Monitor document processing status
          </p>
        </div>

        <Card>
          <CardContent className="text-center py-12">
            <FileCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <CardTitle className="mb-2">Processing Queue</CardTitle>
            <CardDescription>
              This page is under construction. Document processing queue will be added soon.
            </CardDescription>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
