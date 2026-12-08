"use client";

import { useEffect, useState, Suspense } from "react";
import { Search, ChevronLeft, ChevronRight, Loader2, Shield, Users, MessageSquare, Heart, ShieldCheck, AlertTriangle } from "lucide-react";
import { AdminLayout } from "../../admin-layout";
import { Card, CardContent } from "@/components/ui";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";
import { Input } from "@/components/ui";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  admin?: {
    id: string;
    email: string;
  };
}

interface AuditLogsResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  error?: string;
}

function AuditLogsContent() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState<string>("");
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "50",
      });
      if (actionFilter) params.set("action", actionFilter);
      if (targetTypeFilter) params.set("target_type", targetTypeFilter);
      if (search) params.set("search", search);

      const response = await fetch(`/api/admin/audit-logs?${params}`);
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      const data: AuditLogsResponse = await response.json();
      if (data.error) throw new Error(data.error);
      setLogs(data.logs);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load audit logs",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchLogs();
    }, 0);
  }, [page, actionFilter, targetTypeFilter, search]);

  const getActionBadge = (action: string) => {
    const actionMap: Record<string, { label: string; variant: "default" | "error" | "outline" | "champagne" | "success" | "warning" | "info" }> = {
      "create_matching_round": { label: "Create Round", variant: "default" },
      "run_matching_engine": { label: "Run Matching", variant: "default" },
      "update_participant_status": { label: "Update Status", variant: "champagne" },
      "resolve_report": { label: "Resolve Report", variant: "error" },
      "end_conversation": { label: "End Conversation", variant: "champagne" },
      "block_user": { label: "Block User", variant: "error" },
      "unblock_user": { label: "Unblock User", variant: "success" },
      "view_conversation": { label: "View Conversation", variant: "outline" },
      "export_data": { label: "Export Data", variant: "champagne" },
    };
    const config = actionMap[action] || { label: action.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), variant: "outline" };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getTargetTypeBadge = (type: string) => {
    return <Badge variant="outline" className="text-xs capitalize">{type.replace(/_/g, " ")}</Badge>;
  };

  if (loading && logs.length === 0) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Audit Logs</h1>
            <p className="text-fg-secondary mt-1">Track all administrative actions</p>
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
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Audit Logs</h1>
            <p className="text-fg-secondary mt-1">Track all administrative actions</p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
                <Input
                  type="search"
                  placeholder="Search actions, targets..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  className="pl-10"
                />
              </div>
              <select
                data-testid="action-filter"
                value={actionFilter}
                onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
                className="flex items-center gap-2 border border-border-primary bg-bg-card rounded-xl px-4 py-2 text-sm text-fg-primary focus:outline-none focus:ring-2 focus:ring-burgundy-500 max-w-xs"
              >
                <option value="">All Actions</option>
                <option value="create_matching_round">Create Matching Round</option>
                <option value="run_matching_engine">Run Matching Engine</option>
                <option value="update_participant_status">Update Participant Status</option>
                <option value="resolve_report">Resolve Report</option>
                <option value="end_conversation">End Conversation</option>
                <option value="block_user">Block User</option>
                <option value="unblock_user">Unblock User</option>
                <option value="view_conversation">View Conversation</option>
                <option value="export_data">Export Data</option>
              </select>
              <select
                value={targetTypeFilter}
                onChange={(e) => { setTargetTypeFilter(e.target.value); setPage(1); }}
                className="flex items-center gap-2 border border-border-primary bg-bg-card rounded-xl px-4 py-2 text-sm text-fg-primary focus:outline-none focus:ring-2 focus:ring-burgundy-500 max-w-xs"
              >
                <option value="">All Target Types</option>
                <option value="matching_round">Matching Round</option>
                <option value="participant_profile">Participant Profile</option>
                <option value="report">Report</option>
                <option value="conversation">Conversation</option>
                <option value="block">Block</option>
                <option value="user">User</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Audit Logs Table */}
        <Card>
          <CardContent className="p-0">
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Shield className="h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Audit Logs Found</h3>
                <p className="text-fg-secondary">No audit logs match your current filters.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border-primary bg-bg-tertiary/50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Time</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Admin</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Action</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Target Type</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Target ID</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Details</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">IP / User Agent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-primary">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-bg-tertiary/50 transition-colors" data-testid="audit-log-row">
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">{format(new Date(log.created_at), "MMM d, yyyy HH:mm:ss")}</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-burgundy-100 dark:bg-burgundy-900 flex items-center justify-center">
                                <Shield className="h-4 w-4 text-burgundy-600 dark:text-burgundy-400" />
                              </div>
                              <div>
                                <p className="font-medium text-fg-primary">{log.admin?.email || "System"}</p>
                                <p className="text-xs text-fg-muted">{log.admin_id.slice(0, 8)}...</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">{getActionBadge(log.action)}</td>
                          <td className="px-4 py-3">{getTargetTypeBadge(log.target_type)}</td>
                          <td className="px-4 py-3">
                            <code className="text-xs text-fg-muted font-mono bg-bg-tertiary px-2 py-1 rounded">
                              {log.target_id ? log.target_id.slice(0, 16) + "..." : "—"}
                            </code>
                          </td>
                          <td className="px-4 py-3 max-w-md">
                            {log.details ? (
                              <pre className="text-xs text-fg-muted bg-bg-tertiary p-2 rounded overflow-auto max-h-24">
                                {JSON.stringify(log.details, null, 2)}
                              </pre>
                            ) : (
                              <span className="text-fg-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-xs text-fg-muted space-y-1">
                              {log.ip_address && <p>IP: {log.ip_address}</p>}
                              {log.user_agent && (
                                <p className="truncate max-w-xs" title={log.user_agent}>
                                  UA: {log.user_agent}
                                </p>
                              )}
                              {!log.ip_address && !log.user_agent && <span>—</span>}
                            </div>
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
                      Showing {((page - 1) * 50) + 1} to {Math.min(page * 50, total)} of {total} logs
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

export default function AuditLogsPage() {
  return (
    <Suspense fallback={
      <AdminLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    }>
      <AuditLogsContent />
    </Suspense>
  );
}