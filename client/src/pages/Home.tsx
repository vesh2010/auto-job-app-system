import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { CheckCircle2, Zap, BarChart3, Shield } from "lucide-react";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* Hero Section */}
      <section className="container py-20 text-center space-y-6">
        <h1 className="text-5xl font-bold tracking-tight">
          Automate Your Job Search
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Apply to hundreds of jobs automatically. Let our system find and apply to jobs that match your profile while you focus on what matters.
        </p>

        {isAuthenticated ? (
          <Link href="/dashboard">
            <a>
              <Button size="lg" className="mt-4">
                Go to Dashboard
              </Button>
            </a>
          </Link>
        ) : (
          <Button size="lg" className="mt-4">
            Get Started
          </Button>
        )}
      </section>

      {/* Features Section */}
      <section className="container py-16 space-y-8">
        <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-lg">1. Setup Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Upload your resume and configure your professional profile with your skills and experience.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-lg">2. Set Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Define your job preferences: titles, locations, salary range, and work arrangements.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-lg">3. Automate Search</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Our system searches LinkedIn daily and applies to matching jobs automatically.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-lg">4. Track Results</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Monitor all applications, responses, and interview invitations in one dashboard.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="container py-16 space-y-8">
        <h2 className="text-3xl font-bold text-center mb-12">Why Choose JobAutoBot?</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Save Hours Every Week
            </h3>
            <p className="text-muted-foreground">
              No more manual job searching and applying. Our system handles it all automatically, freeing up your time for interviews and skill development.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Apply to More Jobs
            </h3>
            <p className="text-muted-foreground">
              Apply to 50+ jobs daily with precision targeting. Increase your chances of getting interviews by reaching more relevant opportunities.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Smart Matching
            </h3>
            <p className="text-muted-foreground">
              Our system intelligently matches jobs based on your profile, skills, and preferences. Only relevant opportunities are applied to.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Full Control
            </h3>
            <p className="text-muted-foreground">
              You're always in control. View all applications, update preferences anytime, and pause automation whenever you need.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-16 text-center space-y-6 bg-primary/5 rounded-lg p-12">
        <h2 className="text-3xl font-bold">Ready to Automate Your Job Search?</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Join hundreds of job seekers who are saving time and landing more interviews with JobAutoBot.
        </p>

        {isAuthenticated ? (
          <Link href="/dashboard">
            <a>
              <Button size="lg">
                Go to Dashboard
              </Button>
            </a>
          </Link>
        ) : (
          <Button size="lg">
            Start Free Today
          </Button>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-muted-foreground">
        <p>&copy; 2025 JobAutoBot. Automate your job search, land your dream job.</p>
      </footer>
    </div>
  );
}
