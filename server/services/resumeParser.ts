const pdfParse = require("pdf-parse");

interface ParsedResume {
  text: string;
  skills: string[];
  experience: Array<{
    company: string;
    position: string;
    duration: string;
    description: string;
  }>;
  education: Array<{
    school: string;
    degree: string;
    field: string;
  }>;
  certifications: string[];
}

// Common DevOps and Cloud skills
const DEVOPS_SKILLS = [
  "AWS",
  "Azure",
  "GCP",
  "Docker",
  "Kubernetes",
  "Jenkins",
  "GitLab CI",
  "GitHub Actions",
  "Terraform",
  "Ansible",
  "CloudFormation",
  "Helm",
  "Prometheus",
  "Grafana",
  "ELK Stack",
  "Datadog",
  "New Relic",
  "Linux",
  "Python",
  "Bash",
  "Go",
  "Java",
  "Node.js",
  "Git",
  "SVN",
  "Jira",
  "Confluence",
  "Nginx",
  "Apache",
  "MySQL",
  "PostgreSQL",
  "MongoDB",
  "Redis",
  "RabbitMQ",
  "Kafka",
  "CI/CD",
  "DevOps",
  "Infrastructure as Code",
  "Cloud Architecture",
  "Microservices",
  "Containerization",
  "Orchestration",
  "Monitoring",
  "Logging",
  "Security",
  "Compliance",
  "Agile",
  "Scrum",
  "Kanban",
];

export class ResumeParser {
  /**
   * Parse a PDF resume and extract skills, experience, and education
   */
  static async parseResume(pdfBuffer: Buffer): Promise<ParsedResume> {
    try {
      // Parse PDF to extract text
      const data = await pdfParse.default(pdfBuffer);
      const text = data.text;

      // Extract skills
      const skills = this.extractSkills(text);

      // Extract experience
      const experience = this.extractExperience(text);

      // Extract education
      const education = this.extractEducation(text);

      // Extract certifications
      const certifications = this.extractCertifications(text);

      return {
        text,
        skills,
        experience,
        education,
        certifications,
      };
    } catch (error) {
      console.error("[ResumeParser] Failed to parse resume:", error);
      throw new Error("Failed to parse resume PDF");
    }
  }

  /**
   * Extract skills from resume text
   */
  private static extractSkills(text: string): string[] {
    const foundSkills: string[] = [];
    const lowerText = text.toLowerCase();

    // Check for each known skill
    for (const skill of DEVOPS_SKILLS) {
      const skillRegex = new RegExp(`\\b${skill.toLowerCase()}\\b`, "gi");
      if (skillRegex.test(lowerText)) {
        foundSkills.push(skill);
      }
    }

    // Remove duplicates and sort
    return Array.from(new Set(foundSkills)).sort();
  }

  /**
   * Extract work experience from resume text
   */
  private static extractExperience(
    text: string
  ): Array<{ company: string; position: string; duration: string; description: string }> {
    const experience: Array<{
      company: string;
      position: string;
      duration: string;
      description: string;
    }> = [];

    // Split text into lines
    const lines = text.split("\n");

    // Look for common job title patterns
    const jobTitlePatterns = [
      /(?:Senior\s+)?(?:DevOps|Cloud|Infrastructure|Platform|Site Reliability|SRE)\s+(?:Engineer|Developer|Architect)/i,
      /(?:Senior\s+)?Software\s+(?:Engineer|Developer)/i,
      /(?:Senior\s+)?Systems?\s+(?:Administrator|Engineer)/i,
      /(?:Senior\s+)?Solutions?\s+(?:Architect|Engineer)/i,
      /Technical\s+Lead/i,
      /Engineering\s+Manager/i,
    ];

    let currentExperience: {
      company: string;
      position: string;
      duration: string;
      description: string;
    } | null = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Check if line contains a job title
      for (const pattern of jobTitlePatterns) {
        if (pattern.test(line)) {
          // Save previous experience if exists
          if (currentExperience && currentExperience.company) {
            experience.push(currentExperience);
          }

          // Start new experience
          currentExperience = {
            position: line,
            company: "",
            duration: "",
            description: "",
          };

          // Look for company and duration in nearby lines
          for (let j = Math.max(0, i - 2); j < Math.min(lines.length, i + 3); j++) {
            const nearbyLine = lines[j].trim();

            // Try to extract company (usually before or after position)
            if (j !== i && nearbyLine && !jobTitlePatterns.some((p) => p.test(nearbyLine))) {
              if (!currentExperience.company && nearbyLine.length < 50) {
                currentExperience.company = nearbyLine;
              }

              // Try to extract duration (look for date patterns)
              const datePattern = /(\d{4}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i;
              if (datePattern.test(nearbyLine)) {
                currentExperience.duration = nearbyLine;
              }
            }
          }

          break;
        }
      }
    }

    // Add last experience if exists
    if (currentExperience && currentExperience.company) {
      experience.push(currentExperience);
    }

    return experience.slice(0, 10); // Return top 10 experiences
  }

  /**
   * Extract education from resume text
   */
  private static extractEducation(
    text: string
  ): Array<{ school: string; degree: string; field: string }> {
    const education: Array<{ school: string; degree: string; field: string }> = [];

    const degreePatterns = [
      /(?:Bachelor|B\.?S\.?|B\.?A\.?)\s+(?:in|of)?\s+([^,\n]+)/i,
      /(?:Master|M\.?S\.?|M\.?A\.?|MBA)\s+(?:in|of)?\s+([^,\n]+)/i,
      /(?:Ph\.?D\.?|Doctorate)\s+(?:in|of)?\s+([^,\n]+)/i,
    ];

    const lines = text.split("\n");

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      for (const pattern of degreePatterns) {
        const match = line.match(pattern);
        if (match) {
          const field = match[1] || "Computer Science";
          const degree = line.split(/\s+in\s+/i)[0].trim();

          // Try to find school name in nearby lines
          let school = "";
          for (let j = Math.max(0, i - 1); j < Math.min(lines.length, i + 2); j++) {
            const nearbyLine = lines[j].trim();
            if (j !== i && nearbyLine && nearbyLine.length < 100 && !degreePatterns.some((p) => p.test(nearbyLine))) {
              school = nearbyLine;
              break;
            }
          }

          education.push({
            school: school || "University",
            degree,
            field,
          });

          break;
        }
      }
    }

    return education.slice(0, 5); // Return top 5 educations
  }

  /**
   * Extract certifications from resume text
   */
  private static extractCertifications(text: string): string[] {
    const certifications: string[] = [];

    const certPatterns = [
      /(?:AWS|Amazon Web Services)\s+(?:Certified\s+)?([^,\n]+)/gi,
      /(?:Azure|Microsoft)\s+(?:Certified\s+)?([^,\n]+)/gi,
      /(?:Google Cloud|GCP)\s+(?:Certified\s+)?([^,\n]+)/gi,
      /(?:Kubernetes|CKA|CKAD)\s+([^,\n]+)?/gi,
      /(?:Docker|DCA)\s+(?:Certified\s+)?([^,\n]+)?/gi,
      /(?:HashiCorp|Terraform)\s+(?:Certified\s+)?([^,\n]+)/gi,
      /(?:Certified\s+)?([^,\n]*?)\s+(?:Certification|Certificate|Certified)/gi,
    ];

    for (const pattern of certPatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const cert = match[1] || match[0];
        if (cert && cert.length < 100 && cert.length > 3) {
          certifications.push(cert.trim());
        }
      }
    }

    // Remove duplicates
    return Array.from(new Set(certifications)).slice(0, 10);
  }

  /**
   * Score a job based on extracted resume data
   */
  static scoreJobMatch(
    jobDescription: string,
    extractedSkills: string[],
    jobTitle: string
  ): number {
    let score = 0;
    const jobDescLower = jobDescription.toLowerCase();
    const jobTitleLower = jobTitle.toLowerCase();

    // Check for skill matches (40% weight)
    let skillMatches = 0;
    for (const skill of extractedSkills) {
      if (jobDescLower.includes(skill.toLowerCase())) {
        skillMatches++;
      }
    }
    const skillScore = (skillMatches / Math.max(extractedSkills.length, 1)) * 40;
    score += skillScore;

    // Check for DevOps/Cloud keywords (30% weight)
    const devopsKeywords = [
      "devops",
      "cloud",
      "kubernetes",
      "docker",
      "aws",
      "azure",
      "infrastructure",
      "automation",
      "ci/cd",
      "deployment",
    ];
    let keywordMatches = 0;
    for (const keyword of devopsKeywords) {
      if (jobDescLower.includes(keyword)) {
        keywordMatches++;
      }
    }
    const keywordScore = (keywordMatches / devopsKeywords.length) * 30;
    score += keywordScore;

    // Check for job title match (30% weight)
    const titleKeywords = ["devops", "cloud", "engineer", "architect", "senior"];
    let titleMatches = 0;
    for (const keyword of titleKeywords) {
      if (jobTitleLower.includes(keyword)) {
        titleMatches++;
      }
    }
    const titleScore = (titleMatches / titleKeywords.length) * 30;
    score += titleScore;

    return Math.min(100, Math.round(score));
  }
}

export default ResumeParser;
