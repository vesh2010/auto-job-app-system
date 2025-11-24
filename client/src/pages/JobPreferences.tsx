import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";

export default function JobPreferences() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const preferencesQuery = trpc.preferences.get.useQuery();
  const preferencesMutation = trpc.preferences.update.useMutation();

  const [formData, setFormData] = useState({
    jobTitles: [] as string[],
    locations: [] as string[],
    minSalary: 16,
    maxSalary: 30,
    jobTypes: [] as string[],
    experienceLevels: [] as string[],
    workArrangement: [] as string[],
    excludedCompanies: [] as string[],
    excludedKeywords: [] as string[],
    isActive: true,
  });

  const [newJobTitle, setNewJobTitle] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newExcludedCompany, setNewExcludedCompany] = useState("");

  useEffect(() => {
    if (preferencesQuery.data) {
      setFormData({
        jobTitles: (preferencesQuery.data.jobTitles as string[]) || [],
        locations: (preferencesQuery.data.locations as string[]) || [],
        minSalary: preferencesQuery.data.minSalary || 16,
        maxSalary: preferencesQuery.data.maxSalary || 30,
        jobTypes: (preferencesQuery.data.jobTypes as string[]) || [],
        experienceLevels: (preferencesQuery.data.experienceLevels as string[]) || [],
        workArrangement: (preferencesQuery.data.workArrangement as string[]) || [],
        excludedCompanies: (preferencesQuery.data.excludedCompanies as string[]) || [],
        excludedKeywords: (preferencesQuery.data.excludedKeywords as string[]) || [],
        isActive: preferencesQuery.data.isActive ?? true,
      });
    }
  }, [preferencesQuery.data]);

  const handleAddJobTitle = () => {
    if (newJobTitle.trim() && !formData.jobTitles.includes(newJobTitle)) {
      setFormData((prev) => ({
        ...prev,
        jobTitles: [...prev.jobTitles, newJobTitle],
      }));
      setNewJobTitle("");
    }
  };

  const handleRemoveJobTitle = (title: string) => {
    setFormData((prev) => ({
      ...prev,
      jobTitles: prev.jobTitles.filter((t) => t !== title),
    }));
  };

  const handleAddLocation = () => {
    if (newLocation.trim() && !formData.locations.includes(newLocation)) {
      setFormData((prev) => ({
        ...prev,
        locations: [...prev.locations, newLocation],
      }));
      setNewLocation("");
    }
  };

  const handleRemoveLocation = (location: string) => {
    setFormData((prev) => ({
      ...prev,
      locations: prev.locations.filter((l) => l !== location),
    }));
  };

  const handleAddExcludedCompany = () => {
    if (newExcludedCompany.trim() && !formData.excludedCompanies.includes(newExcludedCompany)) {
      setFormData((prev) => ({
        ...prev,
        excludedCompanies: [...prev.excludedCompanies, newExcludedCompany],
      }));
      setNewExcludedCompany("");
    }
  };

  const handleRemoveExcludedCompany = (company: string) => {
    setFormData((prev) => ({
      ...prev,
      excludedCompanies: prev.excludedCompanies.filter((c) => c !== company),
    }));
  };

  const handleToggleWorkArrangement = (arrangement: string) => {
    setFormData((prev) => ({
      ...prev,
      workArrangement: prev.workArrangement.includes(arrangement)
        ? prev.workArrangement.filter((w) => w !== arrangement)
        : [...prev.workArrangement, arrangement],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await preferencesMutation.mutateAsync(formData);
      toast.success("Job preferences updated successfully!");
      preferencesQuery.refetch();
    } catch (error) {
      toast.error("Failed to update preferences. Please try again.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-4xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Job Preferences</h1>
        <p className="text-muted-foreground mt-2">
          Configure your job search preferences to find the best matches.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Job Titles */}
        <Card>
          <CardHeader>
            <CardTitle>Desired Job Titles</CardTitle>
            <CardDescription>Add the job titles you're interested in</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
                placeholder="e.g., DevOps Engineer"
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddJobTitle())}
              />
              <Button type="button" onClick={handleAddJobTitle} variant="outline">
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.jobTitles.map((title) => (
                <div
                  key={title}
                  className="bg-primary text-primary-foreground px-3 py-1 rounded-full flex items-center gap-2"
                >
                  {title}
                  <button
                    type="button"
                    onClick={() => handleRemoveJobTitle(title)}
                    className="hover:opacity-70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Locations */}
        <Card>
          <CardHeader>
            <CardTitle>Preferred Locations</CardTitle>
            <CardDescription>Add the locations you want to work in</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="e.g., Noida, Remote"
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddLocation())}
              />
              <Button type="button" onClick={handleAddLocation} variant="outline">
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.locations.map((location) => (
                <div
                  key={location}
                  className="bg-secondary text-secondary-foreground px-3 py-1 rounded-full flex items-center gap-2"
                >
                  {location}
                  <button
                    type="button"
                    onClick={() => handleRemoveLocation(location)}
                    className="hover:opacity-70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Salary Range */}
        <Card>
          <CardHeader>
            <CardTitle>Salary Range (LPA)</CardTitle>
            <CardDescription>Expected salary range in Lakhs Per Annum</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="minSalary">Minimum Salary</Label>
                <Input
                  id="minSalary"
                  type="number"
                  value={formData.minSalary}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      minSalary: parseInt(e.target.value),
                    }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="maxSalary">Maximum Salary</Label>
                <Input
                  id="maxSalary"
                  type="number"
                  value={formData.maxSalary}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      maxSalary: parseInt(e.target.value),
                    }))
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Work Arrangement */}
        <Card>
          <CardHeader>
            <CardTitle>Work Arrangement</CardTitle>
            <CardDescription>Select your preferred work arrangements</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {["Remote", "Hybrid", "On-site"].map((arrangement) => (
                <label key={arrangement} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.workArrangement.includes(arrangement)}
                    onChange={() => handleToggleWorkArrangement(arrangement)}
                    className="w-4 h-4"
                  />
                  <span>{arrangement}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Excluded Companies */}
        <Card>
          <CardHeader>
            <CardTitle>Companies to Exclude</CardTitle>
            <CardDescription>Companies you don't want to apply to</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newExcludedCompany}
                onChange={(e) => setNewExcludedCompany(e.target.value)}
                placeholder="e.g., Company Name"
                onKeyPress={(e) =>
                  e.key === "Enter" && (e.preventDefault(), handleAddExcludedCompany())
                }
              />
              <Button type="button" onClick={handleAddExcludedCompany} variant="outline">
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.excludedCompanies.map((company) => (
                <div
                  key={company}
                  className="bg-destructive/10 text-destructive px-3 py-1 rounded-full flex items-center gap-2"
                >
                  {company}
                  <button
                    type="button"
                    onClick={() => handleRemoveExcludedCompany(company)}
                    className="hover:opacity-70"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-4">
          <Button type="submit" disabled={isLoading} size="lg">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Preferences
          </Button>
        </div>
      </form>
    </div>
  );
}
