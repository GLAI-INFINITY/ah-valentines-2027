"use client";

import { useEffect, useState, Suspense } from "react";
import { Search, Filter, ChevronLeft, ChevronRight, Flag, AlertCircle, CheckCircle, XCircle, Loader2, MoreVertical, Eye } from "lucide-react";
import { AdminLayout } from "../../admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Badge } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

interface Report {
  id: string;
  reason: string;
  category: string;
  status: string;
  created_at: string;
  resolved_at: string | null;
  resolution_action: string | null;
  reporter: {
    anonymous_display_name: string;
    anonymous_identifier: string;
  };
  reported: {
    anonymous_display_name: string;
    anonymous_identifier: string;
  };
  conversation: { id: string } | null;
}

interface ReportsResponse {
  reports: Report[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  error?: string;
}

function ReportsContent() {
  const { toast } = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [resolving, setResolving] = useState<string | null>(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
      });
      if (statusFilter !== "all") params.set("status", statusFilter);

      const response = await fetch(`/api/admin/reports?${params}`);
      if (!response.ok) throw new Error("Failed to fetch reports");
      const data: ReportsResponse = await response.json();
      if (data.error) throw new Error(data.error);
      setReports(data.reports);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load reports",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchReports();
    }, 0);
  }, [page, statusFilter]);

  const handleResolve = async (reportId: string, action: "dismiss" | "warn" | "suspend" | "ban") => {
    setResolving(reportId);
    try {
      const formData = new FormData();
      formData.append("report_id", reportId);
      formData.append("action", action);

      const response = await fetch("/api/admin/reports/resolve", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Failed to resolve report");
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast({ title: "Success", description: `Report ${action}ed` });
      fetchReports();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to resolve report",
      });
    } finally {
      setResolving(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning">Pending</Badge>;
      case "resolved":
        return <Badge variant="success">Resolved</Badge>;
      case "dismissed":
        return <Badge variant="outline">Dismissed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getCategoryBadge = (category: string) => {
    return <Badge variant="outline" className="text-xs">{category.replace("_", " ")}</Badge>;
  };

  if (loading && reports.length === 0) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Reports</h1>
            <p className="text-fg-secondary mt-1">Review and resolve user reports</p>
          </div>
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-bg-tertiary" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-bg-tertiary rounded w-1/4" />
                      <div className="h-3 bg-bg-tertiary rounded w-1/2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Reports</h1>
            <p className="text-fg-secondary mt-1">Review and resolve user reports</p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="flex items-center gap-2 border border-border-primary bg-bg-card rounded-xl px-4 py-2 text-sm text-fg-primary focus:outline-none focus:ring-2 focus:ring-burgundy-500 max-w-xs"
                data-testid="status-filter"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Reports Table */}
        <Card>
          <CardContent className="p-0">
            {reports.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Flag className="h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Reports Found</h3>
                <p className="text-fg-secondary">No reports match your current filters.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border-primary bg-bg-tertiary/50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Report</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Reporter</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Reported</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Category</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Date</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-fg-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-primary">
                      {reports.map((report) => (
                        <tr key={report.id} className="hover:bg-bg-tertiary/50 transition-colors" data-testid="report-row">
                          <td className="px-4 py-3 max-w-md">
                            <p className="text-sm text-fg-primary line-clamp-2">{report.reason}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-fg-primary">{report.reporter.anonymous_display_name}</p>
                            <p className="text-xs text-fg-muted">#{report.reporter.anonymous_identifier}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-fg-primary">{report.reported.anonymous_display_name}</p>
                            <p className="text-xs text-fg-muted">#{report.reported.anonymous_identifier}</p>
                          </td>
                          <td className="px-4 py-3">{getCategoryBadge(report.category)}</td>
                          <td className="px-4 py-3">{getStatusBadge(report.status)}</td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">{format(new Date(report.created_at), "MMM d, yyyy")}</p>
                          </td>
                          <td className="px-4 py-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={report.status !== "pending" || resolving === report.id}>
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {report.status === "pending" && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => handleResolve(report.id, "dismiss")}
                                      disabled={resolving === report.id}
                                      data-testid="resolve-btn"
                                    >
                                      <CheckCircle className="h-4 w-4 mr-2" /> Dismiss
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleResolve(report.id, "warn")}
                                      disabled={resolving === report.id}
                                      data-testid="resolve-btn"
                                    >
                                      <AlertCircle className="h-4 w-4 mr-2" /> Warn User
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleResolve(report.id, "suspend")}
                                      disabled={resolving === report.id}
                                      className="text-warning-600"
                                      data-testid="resolve-btn"
                                    >
                                      <XCircle className="h-4 w-4 mr-2" /> Suspend (30 days)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleResolve(report.id, "ban")}
                                      disabled={resolving === report.id}
                                      className="text-error-600"
                                      data-testid="resolve-btn"
                                    >
                                      <Flag className="h-4 w-4 mr-2" /> Ban Permanently
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                )}
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" /> View Details
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-border-primary">
                    <p className="text-sm text-fg-secondary">
                      Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} reports
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="text-sm text-fg-secondary px-2">
                        Page {page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page === totalPages}
                        onClick={() => setPage(page + 1)}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={
      <AdminLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    }>
      <ReportsContent />
    </Suspense>
  );
}