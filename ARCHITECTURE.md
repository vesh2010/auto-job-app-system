# Automated Job Application System - Architecture Design

## System Overview

The Automated Job Application System is a full-stack web application designed to automate job applications on LinkedIn for DevOps and Cloud Engineer roles. The system discovers relevant job listings, filters them based on user preferences, and automatically submits applications with minimal user intervention.

## Architecture Components

### Frontend (React + Tailwind CSS)
The frontend provides a user-friendly dashboard for managing job preferences, uploading resumes, and tracking application history.

**Key Pages:**
- **Dashboard**: Overview of application statistics, recent applications, and quick actions
- **Profile Setup**: Upload resume, manage personal information, and skills
- **Job Preferences**: Configure job title preferences, locations, salary range, and other filters
- **Application History**: View all submitted applications, responses, and interview invitations
- **Settings**: Configure automation schedule, rate limits, and notification preferences

### Backend (Express + tRPC)
The backend handles all business logic including job scraping, filtering, application submission, and data persistence.

**Key Services:**
- **User Management**: Handle user profiles, resume storage, and preferences
- **Job Discovery**: Scrape LinkedIn job listings based on user criteria
- **Job Filtering**: Filter jobs by title, location, salary, and other preferences
- **Application Engine**: Automate form filling and submission
- **Tracking Service**: Monitor application status and responses
- **Scheduler**: Run daily job searches and applications

### Database (MySQL)
Persistent storage for user data, job listings, applications, and system logs.

## Database Schema

### Users Table
Stores user profile information and authentication data.

```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  openId VARCHAR(64) UNIQUE NOT NULL,
  name TEXT,
  email VARCHAR(320),
  loginMethod VARCHAR(64),
  role ENUM('user', 'admin') DEFAULT 'user',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  lastSignedIn TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### User Profiles Table
Extended user information including resume and professional details.

```sql
CREATE TABLE userProfiles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL UNIQUE,
  resumeUrl VARCHAR(500),
  resumeFileName VARCHAR(255),
  fullName VARCHAR(255),
  email VARCHAR(320),
  phone VARCHAR(20),
  location VARCHAR(255),
  currentCompany VARCHAR(255),
  currentRole VARCHAR(255),
  yearsOfExperience INT,
  summary TEXT,
  skills TEXT, -- JSON array of skills
  certifications TEXT, -- JSON array
  linkedinUrl VARCHAR(500),
  linkedinUsername VARCHAR(255),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### Job Preferences Table
Stores user's job search preferences and filters.

```sql
CREATE TABLE jobPreferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL UNIQUE,
  jobTitles TEXT, -- JSON array: ["DevOps Engineer", "Cloud Engineer", "SRE"]
  locations TEXT, -- JSON array: ["Noida", "Remote", "Bangalore"]
  minSalary INT, -- in LPA
  maxSalary INT,
  jobTypes TEXT, -- JSON array: ["Full-time", "Contract"]
  experienceLevels TEXT, -- JSON array: ["Mid-level", "Senior"]
  industries TEXT, -- JSON array of preferred industries
  companySize TEXT, -- JSON array: ["Startup", "Mid-size", "Enterprise"]
  workArrangement TEXT, -- JSON array: ["Remote", "Hybrid", "On-site"]
  excludedCompanies TEXT, -- JSON array of companies to skip
  excludedKeywords TEXT, -- JSON array of keywords to avoid
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### Job Listings Table
Caches discovered job listings from LinkedIn.

```sql
CREATE TABLE jobListings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  linkedinJobId VARCHAR(255) UNIQUE,
  userId INT NOT NULL,
  title VARCHAR(255),
  company VARCHAR(255),
  location VARCHAR(255),
  salary VARCHAR(100),
  description TEXT,
  jobUrl VARCHAR(500),
  postedDate TIMESTAMP,
  easyApplyAvailable BOOLEAN DEFAULT FALSE,
  matchScore FLOAT, -- 0-100 based on user preferences
  discoveredAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiresAt TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id),
  INDEX (userId, discoveredAt),
  INDEX (linkedinJobId)
);
```

### Applications Table
Tracks all job applications submitted by the system.

```sql
CREATE TABLE applications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  jobListingId INT NOT NULL,
  linkedinJobId VARCHAR(255),
  company VARCHAR(255),
  jobTitle VARCHAR(255),
  status ENUM('pending', 'submitted', 'viewed', 'rejected', 'interview', 'offer', 'withdrawn') DEFAULT 'pending',
  submittedAt TIMESTAMP,
  lastCheckedAt TIMESTAMP,
  responseAt TIMESTAMP,
  responseType VARCHAR(100), -- 'rejection', 'interview_invite', 'offer', etc.
  notes TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (jobListingId) REFERENCES jobListings(id),
  INDEX (userId, submittedAt),
  INDEX (status)
);
```

### Application Logs Table
Detailed logs for debugging and monitoring application submissions.

```sql
CREATE TABLE applicationLogs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  applicationId INT,
  linkedinJobId VARCHAR(255),
  action VARCHAR(100), -- 'scrape', 'filter', 'form_fill', 'submit', 'error'
  status VARCHAR(50), -- 'success', 'failed', 'skipped'
  message TEXT,
  errorDetails TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (applicationId) REFERENCES applications(id),
  INDEX (userId, timestamp)
);
```

### Automation Settings Table
Stores user's automation preferences and schedule.

```sql
CREATE TABLE automationSettings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL UNIQUE,
  isEnabled BOOLEAN DEFAULT TRUE,
  dailyApplicationLimit INT DEFAULT 50,
  delayBetweenApplications INT DEFAULT 5, -- in seconds
  searchSchedule VARCHAR(100), -- cron expression
  lastRunAt TIMESTAMP,
  nextRunAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

## API Endpoints (tRPC Procedures)

### User Profile
- `user.profile.get()` - Get user profile
- `user.profile.update(data)` - Update profile information
- `user.resume.upload(file)` - Upload resume
- `user.resume.get()` - Get resume URL

### Job Preferences
- `preferences.get()` - Get job preferences
- `preferences.update(data)` - Update preferences
- `preferences.validate()` - Validate preference settings

### Job Discovery
- `jobs.search()` - Trigger job search
- `jobs.list()` - Get discovered jobs with filters
- `jobs.getDetails(jobId)` - Get detailed job information
- `jobs.getMatches()` - Get jobs matching user preferences

### Applications
- `applications.list()` - Get application history
- `applications.getStats()` - Get application statistics
- `applications.submit(jobId)` - Manually submit application
- `applications.updateStatus(applicationId, status)` - Update application status
- `applications.getHistory()` - Get detailed application history

### Automation
- `automation.start()` - Start daily automation
- `automation.stop()` - Stop automation
- `automation.getSettings()` - Get automation settings
- `automation.updateSettings(data)` - Update settings
- `automation.getLogs()` - Get recent automation logs

## Technical Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React 19, Tailwind CSS 4, TypeScript |
| Backend | Express 4, tRPC 11, Node.js |
| Database | MySQL 8.0 |
| Browser Automation | Puppeteer or Playwright |
| Job Scraping | Cheerio, Axios |
| Scheduling | node-cron |
| Authentication | Manus OAuth |
| File Storage | S3 (for resume storage) |

## Data Flow

### Daily Job Search & Application Flow

1. **Scheduler Trigger**: At configured time (e.g., 9 AM daily), the scheduler triggers job search
2. **Job Discovery**: LinkedIn job search is executed with user's filters
3. **Job Filtering**: Discovered jobs are filtered based on user preferences and match score
4. **Duplicate Check**: System checks if job was already applied to
5. **Application Submission**: For each matching job, system:
   - Opens LinkedIn in browser automation
   - Navigates to job listing
   - Detects Easy Apply availability
   - Fills out application form
   - Submits application
   - Records submission in database
6. **Rate Limiting**: Implements delays between applications (5-10 seconds)
7. **Status Tracking**: Periodically checks application status
8. **Notifications**: Sends user notifications on successful submissions and responses

## Security Considerations

1. **Resume Storage**: Resumes are uploaded to S3 with encryption at rest
2. **Credential Management**: LinkedIn credentials are NOT stored; browser automation uses user's existing session
3. **Rate Limiting**: Implemented to avoid LinkedIn detection and blocking
4. **User Agent Rotation**: Randomize user agents to avoid pattern detection
5. **Session Management**: Maintain separate browser sessions per user
6. **Data Encryption**: Sensitive data encrypted in database
7. **Access Control**: All endpoints require user authentication via Manus OAuth

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                          │
│                  (Dashboard, Settings, History)              │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/tRPC
┌──────────────────────▼──────────────────────────────────────┐
│                  Backend (Express + tRPC)                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  API Handlers, Business Logic, Scheduler             │   │
│  │  - Job Discovery Service                             │   │
│  │  - Application Engine                                │   │
│  │  - Automation Scheduler                              │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
    ┌───▼────┐    ┌───▼────┐    ┌───▼────┐
    │ MySQL  │    │   S3   │    │Browser │
    │Database│    │Storage │    │Automation
    └────────┘    └────────┘    └────────┘
```

## Performance Considerations

1. **Job Caching**: Cache discovered jobs to reduce API calls
2. **Batch Processing**: Process multiple jobs in batches with delays
3. **Database Indexing**: Index frequently queried columns (userId, jobId, status)
4. **Connection Pooling**: Use connection pooling for database
5. **Async Processing**: Use async/await for non-blocking operations
6. **Rate Limiting**: Implement exponential backoff for failed requests

## Monitoring & Logging

1. **Application Logs**: Detailed logs for each application submission
2. **Error Tracking**: Capture and log all errors
3. **Performance Metrics**: Track job search time, application submission time
4. **User Analytics**: Track daily applications, success rates, response rates
5. **System Health**: Monitor database, API, and scheduler health

## Future Enhancements

1. **Multi-Platform Support**: Extend to Indeed, Glassdoor, ZipRecruiter
2. **AI-Powered Matching**: Use ML to improve job matching
3. **Custom Cover Letters**: Generate personalized cover letters per job
4. **Interview Scheduling**: Auto-schedule interviews when invitations received
5. **Email Integration**: Monitor email for interview invitations
6. **Analytics Dashboard**: Advanced analytics and reporting
7. **Team Collaboration**: Support for multiple team members
