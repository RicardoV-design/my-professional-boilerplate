# Professional Boilerplate API

## Live Demo
- API: https://it-312-app-api.onrender.com
- Health Check: https://it-312-app-api.onrender.com/health

## Features
- JWT Authentication
- Email Verification
- Password Reset
- User CRUD Operations
- Rate Limiting
- Request Validation
- Structured Logging

## Tech Stack
- Node.js + TypeScript
- Express.js
- MySQL + TypeORM
- JWT for authentication
- Nodemailer for emails
- Winston for logging

## API Endpoints
### Authentication
- POST /api/auth/register - Register new user
- POST /api/auth/login - Login
- GET /api/auth/verify-email - Verify email
- POST /api/auth/forgot-password - Request password reset
- POST /api/auth/reset-password - Reset password

### Users (Protected)
- GET /api/users - Get all users
- GET /api/users/:id - Get user by ID
- PUT /api/users/:id - Update user
- DELETE /api/users/:id - Delete user

## Setup Instructions
1. Clone repository
2. Install dependencies: `npm install`
3. Create `.env` file (see `.env.example`)
4. Run migrations: `npm run migration:run`
5. Start development server: `npm run dev`

## Environment Variables
See `.env.example` for required variables

NODE_ENV=
PORT=3000

# Database
DB_HOST=
DB_PORT=3306
DB_USERNAME=
DB_PASSWORD=
DB_DATABASE=
DB_SSL=

# Frontend URL for CORS
FRONTEND_URL=http://localhost:4200

# JWT Configuration
JWT_SECRET=
JWT_EXPIRES_IN=24h

# Email Configuration (Ethereal for testing)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=

GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite

## Deployment
- Backend deployed on Render
- Database hosted on Hostinger cloud MySQL server
- Email service: Brevo

Adding this line for testing12345