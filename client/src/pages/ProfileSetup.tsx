import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { Upload, Loader2 } from "lucide-react";

export default function ProfileSetup() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const profileQuery = trpc.profile.get.useQuery();
  const profileMutation = trpc.profile.update.useMutation();
  const resumeMutation = trpc.profile.resume.update.useMutation();

  const [formData, setFormData] = useState({
    fullName: profileQuery.data?.fullName || "",
    email: profileQuery.data?.email || "",
    phone: profileQuery.data?.phone || "",
    location: profileQuery.data?.location || "",
    currentCompany: profileQuery.data?.currentCompany || "",
    currentRole: profileQuery.data?.currentRole || "",
    yearsOfExperience: profileQuery.data?.yearsOfExperience || 0,
    summary: profileQuery.data?.summary || "",
    linkedinUrl: profileQuery.data?.linkedinUrl || "",
    linkedinUsername: profileQuery.data?.linkedinUsername || "",
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "yearsOfExperience" ? parseInt(value) : value,
    }));
  };

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setResumeFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Update profile
      await profileMutation.mutateAsync(formData);

      // Upload resume if selected
      if (resumeFile) {
        // TODO: Implement resume upload to S3
        // For now, just store the filename
        await resumeMutation.mutateAsync({
          resumeUrl: `https://example.com/${resumeFile.name}`,
          resumeFileName: resumeFile.name,
        });
      }

      toast.success("Profile updated successfully!");
      profileQuery.refetch();
    } catch (error) {
      toast.error("Failed to update profile. Please try again.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-4xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Profile Setup</h1>
        <p className="text-muted-foreground mt-2">
          Complete your professional profile to help us find the best job matches for you.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Your basic professional details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="Avesh Mishra"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="avesh@example.com"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="9873108945"
                />
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="Noida, India"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle>Professional Information</CardTitle>
            <CardDescription>Your current role and experience</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="currentCompany">Current Company</Label>
                <Input
                  id="currentCompany"
                  name="currentCompany"
                  value={formData.currentCompany}
                  onChange={handleInputChange}
                  placeholder="Cencora PharmaLex"
                />
              </div>
              <div>
                <Label htmlFor="currentRole">Current Role</Label>
                <Input
                  id="currentRole"
                  name="currentRole"
                  value={formData.currentRole}
                  onChange={handleInputChange}
                  placeholder="Senior DevOps Engineer"
                />
              </div>
              <div>
                <Label htmlFor="yearsOfExperience">Years of Experience</Label>
                <Input
                  id="yearsOfExperience"
                  name="yearsOfExperience"
                  type="number"
                  value={formData.yearsOfExperience}
                  onChange={handleInputChange}
                  min="0"
                />
              </div>
              <div>
                <Label htmlFor="linkedinUsername">LinkedIn Username</Label>
                <Input
                  id="linkedinUsername"
                  name="linkedinUsername"
                  value={formData.linkedinUsername}
                  onChange={handleInputChange}
                  placeholder="avesh-mishra"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="linkedinUrl">LinkedIn Profile URL</Label>
              <Input
                id="linkedinUrl"
                name="linkedinUrl"
                value={formData.linkedinUrl}
                onChange={handleInputChange}
                placeholder="https://linkedin.com/in/avesh-mishra"
              />
            </div>
          </CardContent>
        </Card>

        {/* Professional Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Professional Summary</CardTitle>
            <CardDescription>Brief overview of your background and expertise</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              name="summary"
              value={formData.summary}
              onChange={handleInputChange}
              placeholder="DevOps Cloud Engineer with 5+ years of experience in cloud infrastructure, CI/CD pipelines, and containerization..."
              rows={5}
            />
          </CardContent>
        </Card>

        {/* Resume Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Resume</CardTitle>
            <CardDescription>Upload your resume (PDF or Word format)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
              <Label htmlFor="resume" className="cursor-pointer">
                <span className="text-sm font-medium">
                  {resumeFile ? resumeFile.name : "Click to upload or drag and drop"}
                </span>
                <Input
                  id="resume"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleResumeChange}
                  className="hidden"
                />
              </Label>
              <p className="text-xs text-muted-foreground mt-2">PDF or Word format, max 10MB</p>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-4">
          <Button type="submit" disabled={isLoading} size="lg">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  );
}
