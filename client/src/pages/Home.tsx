import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { FolderOpen, FileText, FileCheck, TrendingUp } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { data: cases, isLoading: casesLoading } = trpc.cases.list.useQuery();
  
  const stats = [
    {
      title: "Active Cases",
      value: cases?.filter(c => c.status === 'active').length || 0,
      icon: FolderOpen,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      title: "Total Documents",
      value: "0",
      icon: FileText,
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      title: "Processing Queue",
      value: "0",
      icon: FileCheck,
      color: "text-orange-600",
      bgColor: "bg-orange-100",
    },
    {
      title: "This Month",
      value: "0",
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Welcome to CoreText Document Management System
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Recent Cases */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Cases</CardTitle>
            <CardDescription>
              Your most recently updated cases
            </CardDescription>
          </CardHeader>
          <CardContent>
            {casesLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading cases...
              </div>
            ) : cases && cases.length > 0 ? (
              <div className="space-y-4">
                {cases.slice(0, 5).map((caseItem) => (
                  <div
                    key={caseItem.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div>
                      <p className="font-medium">{caseItem.clientName}</p>
                      <p className="text-sm text-muted-foreground">
                        {caseItem.caseNumber || 'No case number'}
                      </p>
                    </div>
                    <Link href={`/cases/${caseItem.id}`}>
                      <Button variant="outline" size="sm">
                        View Case
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">
                  No cases yet. Create your first case to get started.
                </p>
                <Link href="/cases">
                  <Button>
                    <FolderOpen className="mr-2 h-4 w-4" />
                    Create Case
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks and operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <Link href="/cases">
                <Button variant="outline" className="w-full h-20">
                  <div className="flex flex-col items-center gap-2">
                    <FolderOpen className="h-5 w-5" />
                    <span>Create New Case</span>
                  </div>
                </Button>
              </Link>
              <Link href="/documents">
                <Button variant="outline" className="w-full h-20">
                  <div className="flex flex-col items-center gap-2">
                    <FileText className="h-5 w-5" />
                    <span>Upload Documents</span>
                  </div>
                </Button>
              </Link>
              <Link href="/queue">
                <Button variant="outline" className="w-full h-20">
                  <div className="flex flex-col items-center gap-2">
                    <FileCheck className="h-5 w-5" />
                    <span>View Queue</span>
                  </div>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
