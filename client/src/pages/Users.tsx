import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Users as UsersIcon } from "lucide-react";

export default function Users() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground mt-2">
            Manage team members and permissions
          </p>
        </div>

        <Card>
          <CardContent className="text-center py-12">
            <UsersIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <CardTitle className="mb-2">User Management</CardTitle>
            <CardDescription>
              This page is under construction. User management features will be added soon.
            </CardDescription>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
