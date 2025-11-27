import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import ProfileSetup from "./pages/ProfileSetup";
import JobPreferences from "./pages/JobPreferences";
import JobApproval from "./pages/JobApproval";
import { useAuth } from "./_core/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Button } from "./components/ui/button";

function Navigation() {
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <nav className="border-b bg-background sticky top-0 z-50">
      <div className="container flex items-center justify-between h-16">
        <Link href="/" className="font-bold text-lg">
          JobAutoBot
        </Link>

        {isAuthenticated && user && (
          <div className="flex items-center gap-6">
            <Link href="/dashboard">
              <a className="text-sm hover:text-primary transition">Dashboard</a>
            </Link>
            <Link href="/profile">
              <a className="text-sm hover:text-primary transition">Profile</a>
            </Link>
            <Link href="/preferences">
              <a className="text-sm hover:text-primary transition">Preferences</a>
            </Link>
            <Link href="/jobs/approval">
              <a className="text-sm hover:text-primary transition">Review Jobs</a>
            </Link>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{user.name}</span>
              <Button variant="outline" size="sm" onClick={() => logout()}>
                Logout
              </Button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/" component={Home} />
      {isAuthenticated && (
        <>
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/profile" component={ProfileSetup} />
          <Route path="/preferences" component={JobPreferences} />
          <Route path="/jobs/approval" component={JobApproval} />
        </>
      )}
      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Navigation />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
