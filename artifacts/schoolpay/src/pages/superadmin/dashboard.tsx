import { useGetPlatformAnalytics, useListSchools } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCFA } from "@/lib/format";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Building2,
  Users,
  TrendingUp,
  AlertCircle,
  GraduationCap,
} from "lucide-react";

export default function SuperAdminDashboard() {
  const { data: analytics, isLoading } = useGetPlatformAnalytics();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!analytics) return null;

  const kpis = [
    {
      label: "Total Schools",
      value: analytics.totalSchools,
      icon: Building2,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Total Students",
      value: analytics.totalStudents.toLocaleString(),
      icon: Users,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Total Revenue",
      value: formatCFA(analytics.totalRevenue),
      icon: TrendingUp,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "Outstanding",
      value: formatCFA(analytics.totalUnpaid),
      icon: AlertCircle,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
  ];

  const chartData = analytics.schools.map((s) => ({
    name: s.name.length > 16 ? s.name.slice(0, 14) + "…" : s.name,
    Revenue: s.totalRevenue,
    Outstanding: s.unpaidAmount,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Platform Overview</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Aggregated analytics across all schools
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className={`${kpi.bg} p-2 rounded-lg`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                  <p className="text-xl font-bold text-foreground">{kpi.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Avg collection rate */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Platform Collection Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="text-3xl font-bold text-foreground">{analytics.avgCollectionRate}%</div>
            <div className="flex-1 bg-muted rounded-full h-3">
              <div
                className="bg-primary h-3 rounded-full transition-all"
                style={{ width: `${analytics.avgCollectionRate}%` }}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Average across {analytics.totalSchools} school{analytics.totalSchools !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>

      {/* Revenue by school chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue vs Outstanding by School</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) =>
                    v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(1)}M`
                      : v >= 1000
                      ? `${(v / 1000).toFixed(0)}k`
                      : v
                  }
                />
                <Tooltip formatter={(v: number) => formatCFA(v)} />
                <Bar dataKey="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Outstanding" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} opacity={0.5} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Per-school breakdown */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Schools Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">School</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Students</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Revenue</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Outstanding</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Collection</th>
                </tr>
              </thead>
              <tbody>
                {analytics.schools.map((school) => (
                  <tr key={school.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <GraduationCap className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{school.name}</p>
                          {school.city && (
                            <p className="text-xs text-muted-foreground">{school.city}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{school.studentCount}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCFA(school.totalRevenue)}</td>
                    <td className="px-4 py-3 text-right text-orange-600">{formatCFA(school.unpaidAmount)}</td>
                    <td className="px-4 py-3 text-right">
                      <Badge
                        variant={
                          school.collectionRate >= 80
                            ? "default"
                            : school.collectionRate >= 50
                            ? "secondary"
                            : "destructive"
                        }
                        className="text-xs"
                      >
                        {school.collectionRate}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
