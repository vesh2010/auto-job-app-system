import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { CheckCircle2, Clock, AlertCircle, TrendingUp, Loader2 } from "lucide-react";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function Dashboard() {
  const { user } = useAuth();
  const statsQuery = trpc.applications.stats.useQuery();
  const applicationsQuery = trpc.applications.list.useQuery({ limit: 10 });
  const automationQuery = trpc.automation.getSettings.useQuery();
  const [isStarting, setIsStarting] = useState(false);

  const stats = statsQuery.data;

  const chartData = stats
    ? [
        { name: "Submitted", value: stats.submitted },
        { name: "Viewed", value: stats.viewed },
        { name: "Interview", value: stats.interview },
        { name: "Rejected", value: stats.rejected },
        { name: "Offer", value: stats.offer },
      ]
    : [];

  const pieData = stats
    ? [
        { name: "Submitted", value: stats.submitted },
        { name: "Viewed", value: stats.viewed },
        { name: "Interview", value: stats.interview },
        { name: "Rejected", value: stats.rejected },
        { name: "Offer", value: stats.offer },
      ]
    : [];

  const handleStartAutomation = async () => {
    setIsStarting(true);
    try {
      // TODO: Implement automation start
      toast.success("Automation started! Job search will begin shortly.");
    } catch (error) {
      toast.error("Failed to start automation.");
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="container py-8 space-y-8">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Track your job applications and automation progress
          </p>
        </div>
        <Button onClick={handleStartAutomation} disabled={isStarting} size="lg">
          {isStarting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Start Automation
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Applications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Submitted
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.submitted || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Pending response</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Viewed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.viewed || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">By recruiters</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Interviews
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.interview || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Scheduled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Offers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats?.offer || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Received</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Application Status Distribution</CardTitle>
            <CardDescription>Overview of your applications by status</CardDescription>
          </CardHeader>
          <CardContent>
            {stats && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Status Breakdown</CardTitle>
            <CardDescription>Percentage distribution of application statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {stats && pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Applications */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Applications</CardTitle>
          <CardDescription>Your latest job applications</CardDescription>
        </CardHeader>
        <CardContent>
          {applicationsQuery.data && applicationsQuery.data.length > 0 ? (
            <div className="space-y-4">
              {applicationsQuery.data.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition"
                >
                  <div>
                    <h3 className="font-semibold">{app.jobTitle}</h3>
                    <p className="text-sm text-muted-foreground">{app.company}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                        app.status === "submitted"
                          ? "bg-blue-100 text-blue-800"
                          : app.status === "interview"
                            ? "bg-green-100 text-green-800"
                            : app.status === "rejected"
                              ? "bg-red-100 text-red-800"
                              : app.status === "offer"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {app.status}
                    </span>
                    <p className="text-xs text-muted-foreground mt-1">
                      {app.submittedAt
                        ? new Date(app.submittedAt).toLocaleDateString()
                        : "Not submitted"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No applications yet. Start the automation to begin applying!
            </div>
          )}
        </CardContent>
      </Card>

      {/* Automation Settings */}
      {automationQuery.data && (
        <Card>
          <CardHeader>
            <CardTitle>Automation Settings</CardTitle>
            <CardDescription>Current automation configuration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="text-lg font-semibold">
                  {automationQuery.data.isEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Daily Limit</p>
                <p className="text-lg font-semibold">
                  {automationQuery.data.dailyApplicationLimit} applications
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Delay Between Apps</p>
                <p className="text-lg font-semibold">
                  {automationQuery.data.delayBetweenApplications} seconds
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
