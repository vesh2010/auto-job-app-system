import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  upsertUser,
  getUserByOpenId,
  getUserProfile,
  upsertUserProfile,
  getJobPreferences,
  upsertJobPreferences,
  getApplicationStats,
  getAutomationSettings,
  upsertAutomationSettings,
} from "./db";

describe("Database Functions", () => {
  const testOpenId = `test-user-${Date.now()}`;
  const testUserId = 1; // This would be set after user creation in real scenario

  describe("User Management", () => {
    it("should upsert a user successfully", async () => {
      await upsertUser({
        openId: testOpenId,
        name: "Test User",
        email: "test@example.com",
        loginMethod: "manus",
      });

      const user = await getUserByOpenId(testOpenId);
      expect(user).toBeDefined();
      expect(user?.name).toBe("Test User");
      expect(user?.email).toBe("test@example.com");
    });

    it("should update an existing user", async () => {
      await upsertUser({
        openId: testOpenId,
        name: "Updated User",
        email: "updated@example.com",
      });

      const user = await getUserByOpenId(testOpenId);
      expect(user?.name).toBe("Updated User");
      expect(user?.email).toBe("updated@example.com");
    });
  });

  describe("User Profile Management", () => {
    it("should create a user profile", async () => {
      await upsertUserProfile(testUserId, {
        fullName: "Avesh Mishra",
        email: "avesh@example.com",
        phone: "9873108945",
        location: "Noida",
        currentCompany: "Cencora PharmaLex",
        currentRole: "Senior DevOps Engineer",
        yearsOfExperience: 5,
        skills: ["AWS", "Azure", "Kubernetes", "Docker", "Terraform"],
      });

      const profile = await getUserProfile(testUserId);
      expect(profile).toBeDefined();
      expect(profile?.fullName).toBe("Avesh Mishra");
      expect(profile?.yearsOfExperience).toBe(5);
    });

    it("should update a user profile", async () => {
      await upsertUserProfile(testUserId, {
        currentRole: "Principal DevOps Engineer",
        yearsOfExperience: 6,
      });

      const profile = await getUserProfile(testUserId);
      expect(profile?.currentRole).toBe("Principal DevOps Engineer");
      expect(profile?.yearsOfExperience).toBe(6);
    });
  });

  describe("Job Preferences Management", () => {
    it("should create job preferences", async () => {
      await upsertJobPreferences(testUserId, {
        jobTitles: ["DevOps Engineer", "Cloud Engineer", "SRE"],
        locations: ["Noida", "Remote"],
        minSalary: 16,
        maxSalary: 30,
        workArrangement: ["Remote", "Hybrid"],
        isActive: true,
      });

      const prefs = await getJobPreferences(testUserId);
      expect(prefs).toBeDefined();
      expect(prefs?.minSalary).toBe(16);
      expect(prefs?.maxSalary).toBe(30);
    });

    it("should update job preferences", async () => {
      await upsertJobPreferences(testUserId, {
        minSalary: 18,
        maxSalary: 35,
      });

      const prefs = await getJobPreferences(testUserId);
      expect(prefs?.minSalary).toBe(18);
      expect(prefs?.maxSalary).toBe(35);
    });
  });

  describe("Application Statistics", () => {
    it("should calculate application statistics", async () => {
      const stats = await getApplicationStats(testUserId);
      expect(stats).toBeDefined();
      expect(stats?.total).toBeGreaterThanOrEqual(0);
      expect(stats?.submitted).toBeGreaterThanOrEqual(0);
      expect(stats?.interview).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Automation Settings Management", () => {
    it("should create automation settings", async () => {
      await upsertAutomationSettings(testUserId, {
        isEnabled: true,
        dailyApplicationLimit: 50,
        delayBetweenApplications: 5,
        searchSchedule: "0 9 * * *", // 9 AM daily
      });

      const settings = await getAutomationSettings(testUserId);
      expect(settings).toBeDefined();
      expect(settings?.dailyApplicationLimit).toBe(50);
      expect(settings?.delayBetweenApplications).toBe(5);
    });

    it("should update automation settings", async () => {
      await upsertAutomationSettings(testUserId, {
        dailyApplicationLimit: 75,
        delayBetweenApplications: 10,
      });

      const settings = await getAutomationSettings(testUserId);
      expect(settings?.dailyApplicationLimit).toBe(75);
      expect(settings?.delayBetweenApplications).toBe(10);
    });
  });
});
