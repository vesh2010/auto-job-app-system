# JobAutoBot - Automated Job Application System

An intelligent job application automation system that automatically finds and applies to jobs on LinkedIn based on your preferences, resume, and profile information.

## Features

- **Automated Job Search**: Daily automated job search on LinkedIn for roles matching your preferences
- **Smart Job Matching**: Intelligent scoring system that matches jobs based on title, location, salary, and work arrangement
- **Easy Apply Integration**: Automatically applies to LinkedIn jobs with Easy Apply feature
- **Application Tracking**: Complete dashboard to track all applications, responses, and interview invitations
- **User Profile Management**: Secure storage of resume, skills, and professional information
- **Customizable Preferences**: Configure job titles, locations, salary ranges, work arrangements, and exclusions
- **Rate Limiting**: Built-in delays and randomization to avoid detection
- **Comprehensive Logging**: Detailed logs of all automation activities for debugging and monitoring

## System Architecture

### Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui
- **Backend**: Express.js + tRPC + Node.js
- **Database**: MySQL/TiDB with Drizzle ORM
- **Browser Automation**: Playwright
- **Job Scraping**: Cheerio + Axios
- **Scheduling**: node-cron
- **Authentication**: Manus OAuth

### Project Structure

```
auto_job_app_system/
├── client/                    # React frontend
│   ├── src/
│   │   ├── pages/            # Page components
│   │   │   ├── Home.tsx      # Landing page
│   │   │   ├── Dashboard.tsx # Application dashboard
│   │   │   ├── ProfileSetup.tsx # User profile setup
│   │   │   └── JobPreferences.tsx # Job preferences config
│   │   ├── components/       # Reusable UI components
│   │   ├── lib/trpc.ts       # tRPC client setup
│   │   └── App.tsx           # Main app component
│   └── index.html            # HTML entry point
├── server/                    # Express backend
│   ├── services/             # Business logic
│   │   ├── linkedinScraper.ts # LinkedIn job scraping
│   │   ├── jobMatcher.ts     # Job matching algorithm
│   │   └── automationScheduler.ts # Cron job scheduler
│   ├── routers.ts            # tRPC procedure definitions
│   ├── db.ts                 # Database query helpers
│   └── _core/                # Framework plumbing
├── drizzle/                  # Database schema & migrations
│   └── schema.ts             # Table definitions
├── shared/                   # Shared types & constants
└── package.json              # Dependencies
```

## Installation & Setup

### Prerequisites

- Node.js 22.x or higher
- pnpm package manager
- MySQL/TiDB database
- LinkedIn account (for testing)

### 1. Install Dependencies

```bash
cd auto_job_app_system
pnpm install
```

### 2. Configure Environment Variables

The system uses pre-configured environment variables from the Manus platform:

- `DATABASE_URL`: MySQL/TiDB connection string
- `JWT_SECRET`: Session cookie signing secret
- `VITE_APP_ID`: Manus OAuth application ID
- `OAUTH_SERVER_URL`: Manus OAuth backend URL
- `VITE_OAUTH_PORTAL_URL`: Manus login portal URL

### 3. Initialize Database

```bash
pnpm db:push
```

This creates all necessary tables:
- `users`: User accounts
- `userProfiles`: User profile information
- `jobPreferences`: Job search preferences
- `jobListings`: Cached job listings
- `applications`: Application history
- `applicationLogs`: Detailed activity logs
- `automationSettings`: Automation configuration

### 4. Run Development Server

```bash
pnpm dev
```

The application will be available at `http://localhost:3000`

## Usage Guide

### 1. Setup Your Profile

1. Log in with your Manus account
2. Go to **Profile** page
3. Fill in your professional information:
   - Full name, email, phone
   - Current company and role
   - Years of experience
   - Professional summary
4. Upload your resume (PDF or Word format)
5. Click **Save Profile**

### 2. Configure Job Preferences

1. Go to **Preferences** page
2. Add desired job titles (e.g., "DevOps Engineer", "Cloud Engineer")
3. Add preferred locations (e.g., "Noida", "Remote")
4. Set salary range (in LPA - Lakhs Per Annum)
5. Select work arrangements (Remote, Hybrid, On-site)
6. (Optional) Add companies to exclude
7. Click **Save Preferences**

### 3. Start Automation

1. Go to **Dashboard**
2. Click **Start Automation** button
3. The system will:
   - Search for matching jobs daily (default: 9 AM)
   - Apply to up to 50 jobs per day
   - Track all applications and responses

### 4. Monitor Applications

1. View **Dashboard** for statistics:
   - Total applications sent
   - Applications viewed by recruiters
   - Interview invitations
   - Job offers received
2. View **Recent Applications** list with status
3. Check **Application Logs** for detailed activity

## Job Matching Algorithm

The system uses an intelligent scoring system (0-100) to match jobs:

| Criterion | Points | Description |
|-----------|--------|-------------|
| Title Match | 30 | Job title contains preferred keywords |
| Location Match | 25 | Job location matches preferences |
| Salary Match | 20 | Salary falls within preferred range |
| Easy Apply | 15 | LinkedIn Easy Apply feature available |
| Work Arrangement | 10 | Remote/Hybrid/On-site matches preference |

**Minimum Score**: 40 (jobs below this score are not applied to)

### Exclusion Criteria

Jobs are automatically excluded if they:
- Match any excluded company names
- Contain excluded keywords in title or description
- Have salary below minimum preference
- Don't match any preferred job titles (if specified)

## API Endpoints

### User Profile

```typescript
// Get user profile
trpc.profile.get.useQuery()

// Update profile
trpc.profile.update.useMutation({
  fullName, email, phone, location, currentCompany, 
  currentRole, yearsOfExperience, summary, skills
})

// Update resume
trpc.profile.resume.update.useMutation({
  resumeUrl, resumeFileName
})
```

### Job Preferences

```typescript
// Get preferences
trpc.preferences.get.useQuery()

// Update preferences
trpc.preferences.update.useMutation({
  jobTitles, locations, minSalary, maxSalary,
  workArrangement, excludedCompanies, excludedKeywords
})
```

### Applications

```typescript
// List applications
trpc.applications.list.useQuery({ limit, offset })

// Get statistics
trpc.applications.stats.useQuery()

// Submit application
trpc.applications.submit.useMutation({
  linkedinJobId, company, jobTitle
})

// Update application status
trpc.applications.updateStatus.useMutation({
  applicationId, status
})
```

### Automation

```typescript
// Get automation settings
trpc.automation.getSettings.useQuery()

// Update settings
trpc.automation.updateSettings.useMutation({
  isEnabled, dailyApplicationLimit, delayBetweenApplications
})

// Get activity logs
trpc.automation.getLogs.useQuery({ limit })
```

## Database Schema

### Users Table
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
```sql
CREATE TABLE userProfiles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL UNIQUE,
  fullName VARCHAR(255),
  email VARCHAR(320),
  phone VARCHAR(20),
  location VARCHAR(255),
  currentCompany VARCHAR(255),
  currentRole VARCHAR(255),
  yearsOfExperience INT,
  summary TEXT,
  skills JSON,
  resumeUrl TEXT,
  resumeFileName VARCHAR(255),
  linkedinUrl VARCHAR(500),
  linkedinUsername VARCHAR(255),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### Job Preferences Table
```sql
CREATE TABLE jobPreferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL UNIQUE,
  jobTitles JSON,
  locations JSON,
  minSalary INT,
  maxSalary INT,
  jobTypes JSON,
  experienceLevels JSON,
  industries JSON,
  companySize JSON,
  workArrangement JSON,
  excludedCompanies JSON,
  excludedKeywords JSON,
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### Applications Table
```sql
CREATE TABLE applications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  jobListingId INT,
  linkedinJobId VARCHAR(255),
  company VARCHAR(255),
  jobTitle VARCHAR(255),
  status ENUM('pending', 'submitted', 'viewed', 'rejected', 'interview', 'offer', 'withdrawn') DEFAULT 'pending',
  submittedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (jobListingId) REFERENCES jobListings(id),
  INDEX (userId, linkedinJobId)
);
```

## Testing

Run all tests:

```bash
pnpm test
```

Run tests in watch mode:

```bash
pnpm test:watch
```

Run specific test file:

```bash
pnpm test server/db.test.ts
```

## Important Notes & Disclaimers

### LinkedIn Terms of Service

**⚠️ Important**: LinkedIn's Terms of Service explicitly prohibit automated job applications. This system uses browser automation with the following safeguards:

- **Rate Limiting**: 5-10 second delays between applications
- **User Agent Rotation**: Randomized user agents to avoid detection
- **Duplicate Prevention**: Tracks all applied jobs to avoid reapplying
- **Activity Logging**: Detailed logs for monitoring and debugging

**Use at your own risk**. The system is designed to mimic human behavior, but LinkedIn may detect and restrict your account. Consider:

1. Starting with a small number of applications (5-10 per day) to test
2. Monitoring your LinkedIn account for any warnings
3. Being prepared to use the system manually if needed
4. Reviewing all applications before they're submitted (manual approval mode can be implemented)

### Data Privacy

- Your resume and personal information are stored securely in the database
- Passwords and sensitive data are never logged
- All API communications use HTTPS
- Application logs contain activity details but not personal data

### Performance Considerations

- LinkedIn job scraping may take 5-15 minutes depending on network speed
- Browser automation requires significant memory (Playwright uses Chromium)
- Database queries are optimized with proper indexing
- Consider running automation during off-peak hours

## Troubleshooting

### LinkedIn Login Issues

If the scraper can't log in:
1. Check your LinkedIn credentials
2. Verify LinkedIn isn't blocking automated access
3. Check browser console for error messages
4. Review application logs for details

### No Jobs Found

If no jobs are being found:
1. Verify job preferences are set correctly
2. Check if LinkedIn has jobs matching your criteria
3. Review application logs for scraping errors
4. Try broadening your search criteria (add more locations/titles)

### Applications Not Submitting

If applications aren't being submitted:
1. Check if Easy Apply button is available on the job
2. Verify form fields are being filled correctly
3. Check application logs for specific errors
4. Manually test the job application on LinkedIn

### Database Connection Issues

If database connection fails:
1. Verify `DATABASE_URL` environment variable is set
2. Check database server is running
3. Verify credentials have correct permissions
4. Check database logs for errors

## Development

### Adding New Features

1. Update database schema in `drizzle/schema.ts`
2. Run `pnpm db:push` to migrate
3. Add query helpers in `server/db.ts`
4. Create tRPC procedures in `server/routers.ts`
5. Build frontend components in `client/src/pages/`
6. Write tests in `*.test.ts` files
7. Run `pnpm test` to verify

### Code Style

- Use TypeScript for type safety
- Follow existing code patterns
- Write tests for new features
- Use Tailwind CSS for styling
- Keep components small and focused

## Support & Contributing

For issues, questions, or feature requests:

1. Check existing issues and documentation
2. Review application logs for error details
3. Test with a small number of applications first
4. Document any issues with reproduction steps

## License

This project is provided as-is for educational and personal use.

## Changelog

### v1.0.0 (Initial Release)

- ✅ User profile management
- ✅ Job preferences configuration
- ✅ LinkedIn job scraping
- ✅ Automated Easy Apply
- ✅ Application tracking dashboard
- ✅ Job matching algorithm
- ✅ Daily automation scheduler
- ✅ Comprehensive logging
- ✅ Unit tests for core features

## Future Enhancements

- [ ] Support for additional job boards (Indeed, Glassdoor, etc.)
- [ ] Manual approval workflow before applying
- [ ] Email notifications for interview invitations
- [ ] Advanced job filtering and customization
- [ ] Resume parsing and skill extraction
- [ ] Cover letter customization per job
- [ ] Interview scheduling integration
- [ ] Analytics and reporting dashboard
- [ ] Multi-user support with team features
- [ ] API for third-party integrations

---

**Built with ❤️ to help you land your dream job!**
