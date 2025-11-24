import { chromium, Browser, Page } from "playwright";
import { createApplicationLog } from "../db";

interface LinkedInJob {
  linkedinJobId: string;
  title: string;
  company: string;
  location: string;
  salary?: string;
  description: string;
  jobUrl: string;
  postedDate: Date;
  easyApplyAvailable: boolean;
}

interface SearchParams {
  keywords: string;
  locations: string[];
  minSalary?: number;
  maxSalary?: number;
  datePosted?: "past-24h" | "past-week" | "past-month";
}

class LinkedInScraper {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async initialize(): Promise<void> {
    try {
      this.browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
      // Create context with custom user agent
      const context = await this.browser.newContext({
        userAgent: this.getRandomUserAgent(),
      });
      this.page = await context.newPage();

      // Add delay to mimic human behavior
      await this.page.setDefaultNavigationTimeout(30000);
      await this.page.setDefaultTimeout(30000);
    } catch (error) {
      console.error("[LinkedInScraper] Failed to initialize browser:", error);
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.page) {
      await this.page.close();
    }
    if (this.browser) {
      await this.browser.close();
    }
  }

  async searchJobs(params: SearchParams): Promise<LinkedInJob[]> {
    if (!this.page) {
      throw new Error("Scraper not initialized");
    }

    const jobs: LinkedInJob[] = [];

    try {
      // Build LinkedIn Jobs URL
      const url = this.buildSearchUrl(params);

      console.log(`[LinkedInScraper] Searching for jobs: ${url}`);
      await this.page.goto(url, { waitUntil: "networkidle" });

      // Wait for job listings to load
      await this.page.waitForSelector('[data-job-id]', { timeout: 10000 }).catch(() => {
        console.warn("[LinkedInScraper] Job listings selector not found");
      });

      // Extract job listings
      const jobElements = await this.page.$$('[data-job-id]');
      console.log(`[LinkedInScraper] Found ${jobElements.length} job listings`);

      for (let i = 0; i < Math.min(jobElements.length, 50); i++) {
        try {
          const jobElement = jobElements[i];
          const jobId = await jobElement.getAttribute("data-job-id");

          if (!jobId) continue;

          // Click on job to load details
          await jobElement.click();
          await this.page.waitForTimeout(1000); // Wait for details to load

          const jobData = await this.extractJobDetails(jobId);
          if (jobData) {
            jobs.push(jobData);
          }

          // Add random delay to avoid detection
          await this.page.waitForTimeout(this.getRandomDelay(500, 1500));
        } catch (error) {
          console.error(`[LinkedInScraper] Error extracting job ${i}:`, error);
          continue;
        }
      }

      console.log(`[LinkedInScraper] Successfully extracted ${jobs.length} jobs`);
    } catch (error) {
      console.error("[LinkedInScraper] Error searching jobs:", error);
      throw error;
    }

    return jobs;
  }

  private async extractJobDetails(jobId: string): Promise<LinkedInJob | null> {
    if (!this.page) return null;

    try {
      // Extract job title
      const title = await this.page
        .locator(".show-more-less-html__markup")
        .first()
        .evaluate((el) => {
          const titleEl = el.closest("[data-job-id]")?.querySelector("h2");
          return titleEl?.textContent?.trim() || "";
        })
        .catch(() => "");

      // Extract company name
      const company = await this.page
        .locator("a[data-tracking-control-name*='company']")
        .first()
        .textContent()
        .catch(() => "");

      // Extract location
      const location = await this.page
        .locator(".description__job-criteria-item")
        .first()
        .textContent()
        .catch(() => "");

      // Extract job description
      const description = await this.page
        .locator(".show-more-less-html__markup")
        .first()
        .textContent()
        .catch(() => "");

      // Check for Easy Apply button
      const easyApplyButton = await this.page
        .locator("button:has-text('Easy Apply')")
        .first()
        .isVisible()
        .catch(() => false);

      // Extract salary if available
      const salary = await this.page
        .locator(".description__job-criteria-item:has-text('₹')")
        .first()
        .textContent()
        .catch(() => undefined);

      // Build job URL
      const jobUrl = `https://www.linkedin.com/jobs/view/${jobId}`;

      if (!title || !company) {
        return null;
      }

      return {
        linkedinJobId: jobId,
        title: title.trim(),
        company: company?.trim() || "Unknown",
        location: location?.trim() || "Unknown",
        salary: salary?.trim(),
        description: description?.trim() || "",
        jobUrl,
        postedDate: new Date(),
        easyApplyAvailable: easyApplyButton,
      };
    } catch (error) {
      console.error(`[LinkedInScraper] Error extracting details for job ${jobId}:`, error);
      return null;
    }
  }

  async applyToJob(jobId: string, userId: number): Promise<boolean> {
    if (!this.page) {
      throw new Error("Scraper not initialized");
    }

    try {
      console.log(`[LinkedInScraper] Applying to job ${jobId}`);

      // Navigate to job page
      const jobUrl = `https://www.linkedin.com/jobs/view/${jobId}`;
      await this.page.goto(jobUrl, { waitUntil: "networkidle" });

      // Wait for Easy Apply button
      const easyApplyButton = await this.page
        .locator("button:has-text('Easy Apply')")
        .first()
        .isVisible({ timeout: 5000 })
        .catch(() => false);

      if (!easyApplyButton) {
        await createApplicationLog({
          userId,
          linkedinJobId: jobId,
          action: "apply",
          status: "skipped",
          message: "Easy Apply button not found",
        });
        return false;
      }

      // Click Easy Apply button
      await this.page.locator("button:has-text('Easy Apply')").first().click();
      await this.page.waitForTimeout(1000);

      // Handle application form
      let applicationComplete = false;

      // Try to submit the application (handle various form types)
      const submitButton = await this.page
        .locator("button:has-text('Submit application')")
        .first()
        .isVisible({ timeout: 5000 })
        .catch(() => false);

      if (submitButton) {
        await this.page.locator("button:has-text('Submit application')").first().click();
        await this.page.waitForTimeout(2000);
        applicationComplete = true;
      } else {
        // Try alternative submit button text
        const nextButton = await this.page
          .locator("button:has-text('Next')")
          .first()
          .isVisible({ timeout: 5000 })
          .catch(() => false);

        if (nextButton) {
          // Click through form pages
          while (true) {
            const nextBtn = await this.page
              .locator("button:has-text('Next')")
              .first()
              .isVisible({ timeout: 3000 })
              .catch(() => false);

            if (!nextBtn) break;

            await this.page.locator("button:has-text('Next')").first().click();
            await this.page.waitForTimeout(1000);
          }

          // Submit final form
          const finalSubmit = await this.page
            .locator("button:has-text('Submit application')")
            .first()
            .isVisible({ timeout: 5000 })
            .catch(() => false);

          if (finalSubmit) {
            await this.page.locator("button:has-text('Submit application')").first().click();
            await this.page.waitForTimeout(2000);
            applicationComplete = true;
          }
        }
      }

      if (applicationComplete) {
        console.log(`[LinkedInScraper] Successfully applied to job ${jobId}`);
        await createApplicationLog({
          userId,
          linkedinJobId: jobId,
          action: "apply",
          status: "success",
          message: "Application submitted successfully",
        });
        return true;
      } else {
        await createApplicationLog({
          userId,
          linkedinJobId: jobId,
          action: "apply",
          status: "failed",
          message: "Could not find submit button",
        });
        return false;
      }
    } catch (error) {
      console.error(`[LinkedInScraper] Error applying to job ${jobId}:`, error);
      await createApplicationLog({
        userId,
        linkedinJobId: jobId,
        action: "apply",
        status: "failed",
        errorDetails: String(error),
      });
      return false;
    }
  }

  private buildSearchUrl(params: SearchParams): string {
    const baseUrl = "https://www.linkedin.com/jobs/search";
    const searchParams = new URLSearchParams();

    // Add keywords
    searchParams.append("keywords", params.keywords);

    // Add locations
    if (params.locations.length > 0) {
      searchParams.append("location", params.locations.join(","));
    }

    // Add date filter
    if (params.datePosted) {
      const dateMap: Record<string, string> = {
        "past-24h": "r86400",
        "past-week": "r604800",
        "past-month": "r2592000",
      };
      searchParams.append("f_TPR", dateMap[params.datePosted]);
    }

    // Filter for Easy Apply
    searchParams.append("f_LF", "f_AL"); // Easy Apply filter

    return `${baseUrl}?${searchParams.toString()}`;
  }

  private getRandomUserAgent(): string {
    const userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15",
    ];
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }

  private getRandomDelay(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}

export default LinkedInScraper;
