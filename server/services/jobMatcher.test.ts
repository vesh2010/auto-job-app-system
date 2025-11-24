import { describe, it, expect } from "vitest";
import JobMatcher from "./jobMatcher";
import { JobListing, JobPreference } from "../../drizzle/schema";

// Mock data
const mockJob: JobListing = {
  id: 1,
  userId: 1,
  linkedinJobId: "job-123",
  title: "Senior DevOps Engineer",
  company: "Tech Company",
  location: "Noida, Remote",
  salary: "₹16 - ₹25 LPA",
  description: "Looking for a DevOps engineer with AWS and Kubernetes experience",
  jobUrl: "https://linkedin.com/jobs/view/123",
  postedDate: new Date(),
  easyApplyAvailable: true,
  matchScore: 0,
  discoveredAt: new Date(),
  expiresAt: null,
};

const mockPreferences: JobPreference = {
  id: 1,
  userId: 1,
  jobTitles: ["DevOps Engineer", "Cloud Engineer"],
  locations: ["Noida", "Remote"],
  minSalary: 16,
  maxSalary: 30,
  jobTypes: null,
  experienceLevels: null,
  industries: null,
  companySize: null,
  workArrangement: ["Remote", "Hybrid"],
  excludedCompanies: null,
  excludedKeywords: null,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("JobMatcher", () => {
  describe("calculateMatchScore", () => {
    it("should calculate high score for matching job", () => {
      const result = JobMatcher.calculateMatchScore(mockJob, mockPreferences);

      expect(result.score).toBeGreaterThan(50);
      expect(result.reasons.length).toBeGreaterThan(0);
    });

    it("should match job title", () => {
      const result = JobMatcher.calculateMatchScore(mockJob, mockPreferences);

      expect(result.reasons.some((r) => r.includes("title matches"))).toBe(true);
    });

    it("should match location", () => {
      const result = JobMatcher.calculateMatchScore(mockJob, mockPreferences);

      expect(result.reasons.some((r) => r.includes("Location matches"))).toBe(true);
    });

    it("should match salary range", () => {
      const result = JobMatcher.calculateMatchScore(mockJob, mockPreferences);

      expect(result.reasons.some((r) => r.includes("Salary within range"))).toBe(true);
    });

    it("should give bonus for Easy Apply", () => {
      const result = JobMatcher.calculateMatchScore(mockJob, mockPreferences);

      expect(result.reasons.some((r) => r.includes("Easy Apply"))).toBe(true);
    });

    it("should exclude jobs with excluded keywords", () => {
      const prefsWithExcluded: JobPreference = {
        ...mockPreferences,
        excludedKeywords: ["contract", "temporary"],
      };

      const jobWithExcluded: JobListing = {
        ...mockJob,
        description: "Contract position for DevOps Engineer",
      };

      const result = JobMatcher.calculateMatchScore(jobWithExcluded, prefsWithExcluded);

      expect(result.score).toBe(0);
      expect(result.reasons[0]).toContain("exclusion");
    });

    it("should exclude jobs from excluded companies", () => {
      const prefsWithExcluded: JobPreference = {
        ...mockPreferences,
        excludedCompanies: ["Tech Company"],
      };

      const result = JobMatcher.calculateMatchScore(mockJob, prefsWithExcluded);

      expect(result.score).toBe(0);
    });

    it("should handle jobs without salary info", () => {
      const jobNoSalary: JobListing = {
        ...mockJob,
        salary: null,
      };

      const result = JobMatcher.calculateMatchScore(jobNoSalary, mockPreferences);

      expect(result.score).toBeGreaterThan(0);
    });

    it("should reject jobs outside salary range", () => {
      const lowSalaryJob: JobListing = {
        ...mockJob,
        salary: "₹10 - ₹12 LPA",
      };

      const result = JobMatcher.calculateMatchScore(lowSalaryJob, mockPreferences);

      expect(result.reasons.some((r) => r.includes("outside range"))).toBe(true);
    });
  });

  describe("filterJobs", () => {
    it("should filter jobs by minimum score", () => {
      const jobs: JobListing[] = [
        mockJob,
        {
          ...mockJob,
          id: 2,
          linkedinJobId: "job-456",
          title: "Java Developer",
          company: "Another Company",
        },
      ];

      const results = JobMatcher.filterJobs(jobs, mockPreferences, 40);

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].score).toBeGreaterThanOrEqual(40);
    });

    it("should sort results by score descending", () => {
      const jobs: JobListing[] = [
        mockJob,
        {
          ...mockJob,
          id: 2,
          linkedinJobId: "job-456",
          title: "Senior DevOps Engineer",
          company: "Another Company",
        },
      ];

      const results = JobMatcher.filterJobs(jobs, mockPreferences, 0);

      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].score).toBeGreaterThanOrEqual(results[i + 1].score);
      }
    });

    it("should return empty array when no jobs match minimum score", () => {
      const jobs: JobListing[] = [
        {
          ...mockJob,
          title: "Java Developer",
          company: "Excluded Company",
        },
      ];

      const prefsWithExcluded: JobPreference = {
        ...mockPreferences,
        excludedCompanies: ["Excluded Company"],
      };

      const results = JobMatcher.filterJobs(jobs, prefsWithExcluded, 40);

      expect(results.length).toBe(0);
    });
  });
});
