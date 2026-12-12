# DON TECH ACADEMY

**Learn. Build. Innovate.**

DON TECH ACADEMY is a modern learning management platform for delivering professional technology education. The product is being developed as a mobile-responsive web application with distinct public, student, instructor, and administrator experiences.

## Product scope

- Public academy website and programme catalogue
- Secure student, instructor, and administrator accounts
- Course, module, lesson, and learning-resource management
- Video lessons, lesson notes, and progress tracking
- Quizzes, examinations, assignments, and grading
- Certificates with public verification
- Paystack payments and verified enrolments
- Announcements, notifications, and reporting

## Technology foundation

- Next.js App Router and React
- TypeScript
- Tailwind CSS
- PostgreSQL (provider to be configured)
- Authentication provider to be selected and configured
- Paystack for Nigerian payments
- External video hosting (Cloudflare Stream or Mux)

## Development status

The initial repository foundation and public landing page are being established. Authentication, database persistence, payments, file/video storage, and role-protected dashboards are **not yet implemented**. Integrations must not be treated as active until configured and tested with real credentials.

## Local development

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in only the credentials for services you have configured.
4. Run `npm run dev`.
5. Open http://localhost:3000.

Never commit secrets or production credentials.
