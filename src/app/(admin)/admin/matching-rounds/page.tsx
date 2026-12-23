"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { Plus, ChevronLeft, ChevronRight, Play, Loader2, Heart, Users, CheckCircle, XCircle, Clock, AlertCircle, MoreVertical, Eye } from "lucide-react";
import { AdminLayout } from "../../admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";
import { Input } from "@/components/ui";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

interface MatchingRound {
  id: string;
  round_number: number;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  total_participants: number;
  matched_pairs: number;
  unmatched_participants: number;
  created_at: string;
}

interface RoundsResponse {
  data: MatchingRound[];
  error?: string;
}

function MatchingRoundsContent() {
  const { toast } = useToast();
  const [rounds, setRounds] = useState<MatchingRound[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoundNumber, setNewRoundNumber] = useState("");

  // Fetch rounds on mount
  const fetchRounds = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/matching-rounds");
      if (!response.ok) throw new Error("Failed to fetch rounds");
      const data: RoundsResponse = await response.json();
      if (data.error) throw new Error(data.error);
      setRounds(data.data || []);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load rounds",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Fetching from the server is the intended external synchronization for this page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchRounds();
  }, [fetchRounds]);

  const handleCreateRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoundNumber.trim()) return;

    setCreating(true);
    try {
      const formData = new FormData();
      formData.append("round_number", newRoundNumber);

      const response = await fetch("/api/admin/matching-rounds", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Failed to create round");
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast({ title: "Success", description: "Matching round created" });
      setShowCreateModal(false);
      setNewRoundNumber("");
      fetchRounds();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create round",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleRunRound = async (roundId: string) => {
    setRunning(roundId);
    try {
      const formData = new FormData();
      formData.append("round_id", roundId);

      const response = await fetch("/api/admin/matching-rounds/run", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Failed to run matching engine");
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast({
        title: "Matching Complete",
        description: `Matched ${data.data.matched_pairs} pairs from ${data.data.total_participants} participants`,
      });
      fetchRounds();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to run matching",
      });
    } finally {
      setRunning(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="warning">Pending</Badge>;
      case "in_progress":
        return <Badge variant="outline">Running</Badge>;
      case "completed":
        return <Badge variant="success">Completed</Badge>;
      case "cancelled":
        return <Badge variant="error">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "in_progress":
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      case "cancelled":
        return <XCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display font-semibold text-3xl text-fg-primary">Matching Rounds</h1>
              <p className="text-fg-secondary mt-1">Create and manage matching rounds</p>
            </div>
            <Button disabled={loading} onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" /> Create Round
            </Button>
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
            <h1 className="font-display font-semibold text-3xl text-fg-primary">Matching Rounds</h1>
            <p className="text-fg-secondary mt-1">Create and manage matching rounds</p>
          </div>
          <Button onClick={() => setShowCreateModal(true)} disabled={creating}>
            <Plus className="h-4 w-4 mr-2" /> Create Round
          </Button>
        </div>

        {/* Rounds Table */}
        <Card>
          <CardContent className="p-0">
            {rounds.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Heart className="h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Matching Rounds</h3>
                <p className="text-fg-secondary mb-4">Create your first matching round to start pairing participants.</p>
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="h-4 w-4 mr-2" /> Create Round
                </Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-border-primary bg-bg-tertiary/50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Round</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Participants</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Matched Pairs</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Unmatched</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Started</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-fg-muted uppercase tracking-wider">Completed</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold text-fg-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-primary">
                      {rounds.map((round) => (
                        <tr key={round.id} className="hover:bg-bg-tertiary/50 transition-colors" data-testid="round-row">
                          <td className="px-4 py-3">
                            <span className="font-display font-semibold text-xl text-fg-primary">Round {round.round_number}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {getStatusIcon(round.status)}
                              {getStatusBadge(round.status)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-fg-muted" />
                              <span className="font-medium">{round.total_participants}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Heart className="h-4 w-4 text-burgundy-500" />
                              <span className="font-medium">{round.matched_pairs}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-fg-secondary">{round.unmatched_participants}</span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">
                              {round.started_at ? format(new Date(round.started_at), "MMM d, yyyy HH:mm") : "—"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-sm text-fg-secondary">
                              {round.completed_at ? format(new Date(round.completed_at), "MMM d, yyyy HH:mm") : "—"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" data-testid="round-actions-trigger">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {(round.status === "draft" || round.status === "pending") && (
                                  <DropdownMenuItem
                                    onClick={() => handleRunRound(round.id)}
                                    disabled={running !== null}
                                    data-testid="run-matching-btn"
                                  >
                                    <Play className="h-4 w-4 mr-2" />
                                    {running === round.id ? "Running..." : "Run Matching Engine"}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem>
                                  <Eye className="h-4 w-4 mr-2" /> View Matches
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Create Round Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowCreateModal(false)} data-testid="create-round-modal">
            <Card className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
              <CardHeader>
                <CardTitle className="text-xl">Create Matching Round</CardTitle>
                <p className="text-fg-secondary mt-1">Enter the round number to create a new matching round.</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateRound} className="space-y-4">
                  <div>
                    <label htmlFor="round_number" className="block text-sm font-medium text-fg-primary mb-1">
                      Round Number
                    </label>
                    <Input
                      id="round_number"
                      type="number"
                      min="1"
                      value={newRoundNumber}
                      onChange={(e) => setNewRoundNumber(e.target.value)}
                      placeholder="e.g., 1"
                      required
                      autoFocus
                      className="mt-1"
                    />
                    <p className="text-xs text-fg-muted mt-1">Round numbers must be unique and sequential.</p>
                  </div>
                  <div className="flex gap-3 justify-end pt-4">
                    <Button type="button" variant="ghost" onClick={() => setShowCreateModal(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" loading={creating}>
                      <Plus className="h-4 w-4 mr-2" /> Create Round
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default function MatchingRoundsPage() {
  return (
    <Suspense fallback={
      <AdminLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    }>
      <MatchingRoundsContent />
    </Suspense>
  );
}