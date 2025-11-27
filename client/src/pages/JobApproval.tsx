import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, ExternalLink, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";

export default function JobApproval() {
  const { user } = useAuth();
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);

  // Fetch pending jobs for approval
  const { data: pendingJobs, isLoading } = trpc.jobs.getPendingForApproval.useQuery(
    { limit: 50 },
    { enabled: !!user }
  );

  // Approve job mutation
  const { mutate: approveJob, isPending: isApproving } = trpc.jobs.approveJob.useMutation({
    onSuccess: () => {
      setSelectedJobId(null);
      // Invalidate pending jobs query to refresh
      trpc.useUtils().jobs.getPendingForApproval.invalidate();
    },
  });

  // Reject job mutation
  const { mutate: rejectJob, isPending: isRejecting } = trpc.jobs.rejectJob.useMutation({
    onSuccess: () => {
      setSelectedJobId(null);
      trpc.useUtils().jobs.getPendingForApproval.invalidate();
    },
  });

  const handleApprove = (jobId: number) => {
    approveJob({ jobId });
  };

  const handleReject = (jobId: number) => {
    rejectJob({ jobId, reason: "User rejected" });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin h-8 w-8" />
      </div>
    );
  }

  const jobs = pendingJobs || [];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Review Job Matches</h1>
          <p className="text-muted-foreground mt-2">
            Review and approve jobs before the system applies on your behalf. {jobs.length} jobs waiting for approval.
          </p>
        </div>

        {jobs.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No jobs pending approval</p>
                <p className="text-sm text-muted-foreground">
                  New matching jobs will appear here for your review.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {jobs.map((job) => (
              <Card key={job.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-xl">{job.title}</CardTitle>
                        {job.easyApplyAvailable && (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                            Easy Apply
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="text-base">
                        {job.company} • {job.location}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-600">
                        {Math.round(job.matchScore || 0)}%
                      </div>
                      <p className="text-xs text-muted-foreground">Match Score</p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="space-y-4">
                    {/* Job Details */}
                    <div className="grid grid-cols-2 gap-4">
                      {job.salary && (
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Salary</p>
                          <p className="text-base font-semibold">{job.salary}</p>
                        </div>
                      )}
                      {job.postedDate && (
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Posted</p>
                          <p className="text-base">
                            {new Date(job.postedDate).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Job Description Preview */}
                    {job.description && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Description</p>
                        <p className="text-sm text-foreground line-clamp-3">
                          {job.description}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => job.jobUrl && window.open(job.jobUrl, "_blank")}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        View Job
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleReject(job.id)}
                        disabled={isRejecting}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={() => handleApprove(job.id)}
                        disabled={isApproving}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve & Apply
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
