import { JobListing, JobPreference } from "../../drizzle/schema";

interface MatchResult {
  job: JobListing;
  score: number;
  reasons: string[];
}

class JobMatcher {
  /**
   * Calculate match score between a job and user preferences
   * Returns score between 0-100
   */
  static calculateMatchScore(job: JobListing, preferences: JobPreference): MatchResult {
    let score = 0;
    const reasons: string[] = [];

    // Check if job should be excluded
    if (this.shouldExcludeJob(job, preferences)) {
      return { job, score: 0, reasons: ["Job matches exclusion criteria"] };
    }

    // Title matching (30 points)
    const titleMatch = this.matchJobTitle(job.title || "", preferences.jobTitles as string[]);
    if (titleMatch) {
      score += 30;
      reasons.push(`Job title matches: ${job.title}`);
    }

    // Location matching (25 points)
    const locationMatch = this.matchLocation(job.location || "", preferences.locations as string[]);
    if (locationMatch) {
      score += 25;
      reasons.push(`Location matches: ${job.location}`);
    }

    // Salary matching (20 points)
    const salaryMatch = this.matchSalary(
      job.salary || undefined,
      preferences.minSalary || undefined,
      preferences.maxSalary || undefined
    );
    if (salaryMatch) {
      score += 20;
      reasons.push(`Salary within range`);
    } else if (job.salary) {
      reasons.push(`Salary may be outside range: ${job.salary}`);
    }

    // Easy Apply bonus (15 points)
    if (job.easyApplyAvailable) {
      score += 15;
      reasons.push("Easy Apply available");
    }

    // Work arrangement bonus (10 points)
    const workArrangementMatch = this.matchWorkArrangement(
      job.location || "",
      preferences.workArrangement as string[]
    );
    if (workArrangementMatch) {
      score += 10;
      reasons.push("Work arrangement matches preference");
    }

    return { job, score: Math.min(score, 100), reasons };
  }

  /**
   * Filter jobs based on user preferences
   */
  static filterJobs(
    jobs: JobListing[],
    preferences: JobPreference,
    minScore: number = 40
  ): MatchResult[] {
    return jobs
      .map((job) => this.calculateMatchScore(job, preferences))
      .filter((result) => result.score >= minScore)
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Check if job should be excluded based on user preferences
   */
  private static shouldExcludeJob(job: JobListing, preferences: JobPreference): boolean {
    const excludedCompanies = (preferences.excludedCompanies as string[]) || [];
    const excludedKeywords = (preferences.excludedKeywords as string[]) || [];

    // Check excluded companies
    if (
      job.company &&
      excludedCompanies.some((company) =>
        job.company!.toLowerCase().includes(company.toLowerCase())
      )
    ) {
      return true;
    }

    // Check excluded keywords in title or description
    const jobText = `${job.title} ${job.description}`.toLowerCase();
    if (excludedKeywords.some((keyword) => jobText.includes(keyword.toLowerCase()))) {
      return true;
    }

    return false;
  }

  /**
   * Match job title against user preferences
   */
  private static matchJobTitle(jobTitle: string, preferredTitles: string[]): boolean {
    if (!preferredTitles || preferredTitles.length === 0) {
      return true; // Accept all if no preferences set
    }

    const jobTitleLower = jobTitle.toLowerCase();
    return preferredTitles.some((title) => jobTitleLower.includes(title.toLowerCase()));
  }

  /**
   * Match job location against user preferences
   */
  private static matchLocation(jobLocation: string, preferredLocations: string[]): boolean {
    if (!preferredLocations || preferredLocations.length === 0) {
      return true;
    }

    const locationLower = jobLocation.toLowerCase();
    return preferredLocations.some((location) => locationLower.includes(location.toLowerCase()));
  }

  /**
   * Match salary against user preferences
   */
  private static matchSalary(salary: string | undefined, minSalary?: number, maxSalary?: number): boolean {
    if (!salary || (!minSalary && !maxSalary)) {
      return true; // Accept if no salary info or no preferences
    }

    // Extract salary range from string (e.g., "₹16 - ₹30 LPA")
    const salaryMatch = salary.match(/₹?(\d+)\s*-\s*₹?(\d+)/);
    if (!salaryMatch) {
      return true; // Accept if can't parse salary
    }

    const jobMinSalary = parseInt(salaryMatch[1]);
    const jobMaxSalary = parseInt(salaryMatch[2]);

    // Check if job salary overlaps with user preference
    if (minSalary && jobMaxSalary < minSalary) {
      return false; // Job max is below user min
    }

    if (maxSalary && jobMinSalary > maxSalary) {
      return false; // Job min is above user max
    }

    return true;
  }

  /**
   * Match work arrangement (Remote, Hybrid, On-site)
   */
  private static matchWorkArrangement(
    jobLocation: string,
    preferredArrangements: string[]
  ): boolean {
    if (!preferredArrangements || preferredArrangements.length === 0) {
      return true;
    }

    const locationLower = jobLocation.toLowerCase();

    // Check for remote
    if (
      preferredArrangements.includes("Remote") &&
      (locationLower.includes("remote") || locationLower.includes("work from home"))
    ) {
      return true;
    }

    // Check for hybrid
    if (preferredArrangements.includes("Hybrid") && locationLower.includes("hybrid")) {
      return true;
    }

    // Check for on-site
    if (
      preferredArrangements.includes("On-site") &&
      !locationLower.includes("remote") &&
      !locationLower.includes("hybrid")
    ) {
      return true;
    }

    return false;
  }
}

export default JobMatcher;
