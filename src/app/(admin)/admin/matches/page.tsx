"use client";

import { useEffect, useState, Suspense } from "react";
import { Search, ChevronLeft, ChevronRight, Heart, Loader2, MoreVertical, Eye, Shuffle } from "lucide-react";
import { AdminLayout } from "../../admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

interface Match {
  id: string;
  round_id: string;
  participant_a_id: string;
  participant_b_id: string;
  status: string;
  chat_request_status: string;
  created_at: string;
  participant_a: {
    anonymous_display_name: string;
    anonymous_identifier: string;
  };
  participant_b: {
    anonymous_display_name: string;
    anonymous_identifier: string;
  };
  round: { round_number: number };
}

interface MatchesResponse {
  matches: Match[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  error?: string;
}

function MatchesContent() {
  const { toast } = useToast();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [roundFilter, setRoundFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [rounds, setRounds] = useState<{ id: string; round_number: number }[]>([]);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
      });
      if (roundFilter) params.set("round_id", roundFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const response = await fetch(`/api/admin/matches?${params}`);
      if (!response.ok) throw new Error("Failed to fetch matches");
      const data: MatchesResponse = await response.json();
      if (data.error) throw new Error(data.error);
      setMatches(data.matches);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load matches",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRounds = async () => {
    try {
      const response = await fetch("/api/admin/matching-rounds");
      if (!response.ok) throw new Error("Failed to fetch rounds");
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setRounds(data.data || []);
    } catch (error) {
      console.error("Failed to fetch rounds:", error);
    }
  };

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchMatches();
      fetchRounds();
    }, 0);
  }, [page, roundFilter, statusFilter]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning">Pending</Badge>;
      case "active":
        return <Badge variant="success">Active</Badge>;
      case "declined":
        return <Badge variant="outline">Declined</Badge>;
      case "expired":
        return <Badge variant="outline">Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading && matches.length === 0) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Matches</h1>
            <p className="text-fg-secondary mt-1">View and manage participant matches</p>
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
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Matches</h1>
            <p className="text-fg-secondary mt-1">View and manage participant matches</p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <select
                value={roundFilter}
                onChange={(e) => { setRoundFilter(e.target.value); setPage(1); }}
                className="flex items-center gap-2 border border-border-primary bg-bg-card rounded-xl px-4 py-2 text-sm text-fg-primary focus:outline-none focus:ring-2 focus:ring-burgundy-500 max-w-xs"
                data-testid="round-filter"
              >
                <option value="">All Rounds</option>
                {rounds.map((r) => (
                  <option key={r.id} value={r.id}>Round {r.round_number}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="flex items-center gap-2 border border-border-primary bg-bg-card rounded-xl px-4 py-2 text-sm text-fg-primary focus:outline-none focus:ring-2 focus:ring-burgundy-500 max-w-xs"
                data-testid="status-filter"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="declined">Declined</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Matches Table */}
        <Card>
          <CardContent className="p-0">
            {matches.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Heart className="h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Matches Found</h3>
                <p className="text-fg-secondary">No matches match your current filters.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border-primary bg-bg-tertiary/50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Round</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Participant A</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Participant B</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Chat Request</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Created</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-fg-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-primary">
                      {matches.map((match) => (
                        <tr key={match.id} className="hover:bg-bg-tertiary/50 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-medium text-fg-primary">Round {match.round.round_number}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs font-medium">
                                  {match.participant_a.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-fg-primary">{match.participant_a.anonymous_display_name}</p>
                                <p className="text-xs text-fg-muted">#{match.participant_a.anonymous_identifier}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs font-medium">
                                  {match.participant_b.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-fg-primary">{match.participant_b.anonymous_display_name}</p>
                                <p className="text-xs text-fg-muted">#{match.participant_b.anonymous_identifier}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">{getStatusBadge(match.status)}</td>
                          <td className="px-4 py-3">
                            <Badge variant={match.chat_request_status === "accepted" ? "success" : match.chat_request_status === "pending" ? "warning" : "outline"}>
                              {match.chat_request_status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">{format(new Date(match.created_at), "MMM d, yyyy")}</p>
                          </td>
                          <td className="px-4 py-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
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
                      Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} matches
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

export default function MatchesPage() {
  return (
    <Suspense fallback={
      <AdminLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    }>
      <MatchesContent />
    </Suspense>
  );
}