import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { Clock, Shield, Users } from "lucide-react";
import { Redirect } from "wouter";

export default function AuditLog() {
  const { user, loading: authLoading } = useAuth();
  const { data: auditLogs, isLoading, error } = trpc.auditLogs.list.useQuery();

  // Redirect non-admins
  if (!authLoading && user?.role !== "admin") {
    return <Redirect to="/" />;
  }

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const parseUserIds = (jsonString: string): number[] => {
    try {
      return JSON.parse(jsonString);
    } catch {
      return [];
    }
  };

  const parseRoles = (jsonString: string): string[] => {
    try {
      return JSON.parse(jsonString);
    } catch {
      return [];
    }
  };

  return (
    <DashboardLayout>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Audit Log</h1>
          <p className="text-muted-foreground">
            Track all bulk role assignment changes performed by administrators
          </p>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="py-12">
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="py-12">
              <p className="text-center text-destructive">
                Failed to load audit logs: {error.message}
              </p>
            </CardContent>
          </Card>
        ) : !auditLogs || auditLogs.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-muted-foreground">
                <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No audit logs found</p>
                <p className="text-sm mt-2">
                  Bulk role changes will be tracked here
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Role Change History</CardTitle>
              <CardDescription>
                {auditLogs.length} audit {auditLogs.length === 1 ? "entry" : "entries"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Administrator</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Users Affected</TableHead>
                    <TableHead>New Role</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((audit) => {
                    const affectedUserIds = parseUserIds(audit.affectedUserIds);
                    const oldRoles = parseRoles(audit.oldRoles);
                    
                    return (
                      <TableRow key={audit.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{audit.adminName}</div>
                            <div className="text-sm text-muted-foreground">
                              {audit.adminEmail}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-normal">
                            Bulk Role Change
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{audit.userCount}</span>
                            <span className="text-sm text-muted-foreground">
                              {audit.userCount === 1 ? "user" : "users"}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {oldRoles.map((role, idx) => (
                              <span key={idx}>
                                {role}
                                {idx < oldRoles.length - 1 ? ", " : ""}
                              </span>
                            ))}
                            {" → "}
                            {audit.newRole}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={audit.newRole === "admin" ? "default" : "secondary"}
                          >
                            <Shield className="h-3 w-3 mr-1" />
                            {audit.newRole}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            {formatDate(audit.performedAt)}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
