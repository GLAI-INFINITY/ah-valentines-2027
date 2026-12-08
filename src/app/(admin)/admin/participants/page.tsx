"use client";

import { useEffect, useState, Suspense } from "react";
import { Search, Filter, ChevronLeft, ChevronRight, Shield, UserCheck, UserX, AlertCircle, MoreVertical, Loader2, Users } from "lucide-react";
import { AdminLayout } from "../../admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Badge } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

interface Participant {
  id: string;
  anonymous_display_name: string;
  anonymous_identifier: string;
  is_verified: boolean;
  is_eligible: boolean;
  suspended_at: string | null;
  created_at: string;
  user: {
    email: string;
    created_at: string;
    last_sign_in_at: string | null;
  };
}

interface ParticipantsResponse {
  participants: Participant[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  error?: string;
}

function ParticipantsContent() {
  const { toast } = useToast();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchParticipants = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
      });
      if (search) params.set("search", search);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const response = await fetch(`/api/admin/participants?${params}`);
      if (!response.ok) throw new Error("Failed to fetch participants");
      const data: ParticipantsResponse = await response.json();
      if (data.error) throw new Error(data.error);
      setParticipants(data.participants);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load participants",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchParticipants();
    }, 0);
  }, [page, search, statusFilter]);

  const handleStatusChange = async (participantId: string, field: "is_verified" | "is_eligible", value: boolean) => {
    try {
      const formData = new FormData();
      formData.append("participant_id", participantId);
      formData.append(field, value.toString());

      const response = await fetch("/api/admin/participants/status", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Failed to update status");
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast({ title: "Success", description: "Participant status updated" });
      fetchParticipants();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update status",
      });
    }
  };

  const handleSuspend = async (participantId: string, suspend: boolean) => {
    try {
      const formData = new FormData();
      formData.append("participant_id", participantId);
      formData.append("suspended_at", suspend ? new Date().toISOString() : "");

      const response = await fetch("/api/admin/participants/status", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Failed to update suspension");
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast({ title: "Success", description: suspend ? "Participant suspended" : "Participant reinstated" });
      fetchParticipants();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update suspension",
      });
    }
  };

  const getStatusBadge = (p: Participant) => {
    if (p.suspended_at) {
      return <Badge variant="error">Suspended</Badge>;
    }
    if (!p.is_verified) {
      return <Badge variant="outline">Unverified</Badge>;
    }
    if (!p.is_eligible) {
      return <Badge variant="outline">Verified</Badge>;
    }
    return <Badge variant="success">Eligible</Badge>;
  };

  if (loading && participants.length === 0) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-semibold text-3xl text-fg-primary">Participants</h1>
              <p className="text-fg-secondary mt-1">Manage participant accounts and verification status</p>
            </div>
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
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Participants</h1>
            <p className="text-fg-secondary mt-1">Manage participant accounts and verification status</p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
                <Input
                  placeholder="Search by display name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && setPage(1)}
                  className="pl-10"
                  data-testid="search-input"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="flex items-center gap-2 border border-border-primary bg-bg-card rounded-xl px-4 py-2 text-sm text-fg-primary focus:outline-none focus:ring-2 focus:ring-burgundy-500"
                data-testid="status-filter"
              >
                <option value="all">All Status</option>
                <option value="verified">Verified</option>
                <option value="unverified">Unverified</option>
                <option value="eligible">Eligible</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Participants Table */}
        <Card>
          <CardContent className="p-0">
            {participants.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Participants Found</h3>
                <p className="text-fg-secondary">No participants match your current filters.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border-primary bg-bg-tertiary/50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Participant</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Email</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Joined</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Last Active</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-fg-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-primary">
                      {participants.map((p) => (
                        <tr key={p.id} className="hover:bg-bg-tertiary/50 transition-colors" data-testid="participant-row">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarFallback className="text-sm font-medium">
                                  {p.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-fg-primary">{p.anonymous_display_name}</p>
                                <p className="text-xs text-fg-muted">#{p.anonymous_identifier}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-primary">{p.user.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">{getStatusBadge(p)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">{format(new Date(p.created_at), "MMM d, yyyy")}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">
                              {p.user.last_sign_in_at ? format(new Date(p.user.last_sign_in_at), "MMM d, yyyy") : "Never"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" data-testid="action-menu-btn">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" data-testid="action-menu-content">
                                <DropdownMenuItem
                                  onClick={() => handleStatusChange(p.id, "is_verified", !p.is_verified)}
                                  disabled={p.suspended_at !== null}
                                >
                                  {p.is_verified ? (
                                    <>
                                      <UserX className="h-4 w-4 mr-2" /> Unverify
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="h-4 w-4 mr-2" /> Verify
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleStatusChange(p.id, "is_eligible", !p.is_eligible)}
                                  disabled={!p.is_verified || p.suspended_at !== null}
                                >
                                  {p.is_eligible ? (
                                    <>
                                      <AlertCircle className="h-4 w-4 mr-2" /> Make Ineligible
                                    </>
                                  ) : (
                                    <>
                                      <Shield className="h-4 w-4 mr-2" /> Make Eligible
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleSuspend(p.id, !p.suspended_at)}
                                  className={p.suspended_at ? "text-success-600" : "text-error-600"}
                                  data-testid={p.suspended_at ? "reinstate-btn" : "suspend-btn"}
                                >
                                  {p.suspended_at ? (
                                    <>
                                      <UserCheck className="h-4 w-4 mr-2" /> Reinstate
                                    </>
                                  ) : (
                                    <>
                                      <AlertCircle className="h-4 w-4 mr-2" /> Suspend
                                    </>
                                  )}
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
                      Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} participants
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

export default function ParticipantsPage() {
  return (
    <Suspense fallback={
      <AdminLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    }>
      <ParticipantsContent />
    </Suspense>
  );
}