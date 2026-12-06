# Sahayak AI
### Intelligent Government Schemes & Benefits Assistant

**Making Government Benefits Accessible to Everyone.**

Sahayak AI is an AI-powered web application designed to help citizens discover government welfare schemes, understand eligibility requirements, and track their applications through a simple and user-friendly platform.

The application provides multilingual assistance and uses verified government scheme information to help users make informed decisions.

## Key Features

### User Features
- User Registration and Secure Login
- Government Scheme Finder
- Scheme Search and Category Filtering
- AI-Based Eligibility Checker
- AI Assistant for Scheme-Related Queries
- Voice Assistant with English, Telugu, and Hindi support
- Document Checklist
- Application Submission and Tracking
- User Profile Management

### Admin Features
- Admin Dashboard
- User Management
- Add and Manage Government Schemes
- Activate and Deactivate Schemes
- View and Manage Applications
- Update Application Status

## Technology Stack

**Frontend**
- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- React Router

**Backend**
- Node.js
- Express.js
- REST APIs
- JWT Authentication

**Database**
- PostgreSQL

**AI and Voice**
- Google Gemini API
- Speech Recognition
- Text-to-Speech (TTS)

## Project Structure

```text
SahayakAI/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   └── pages/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following before running the application:

- Node.js
- npm
- PostgreSQL
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/Sahayak-AI.git
cd Sahayak-AI
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Configure your backend environment variables in a `.env` file.

Add the database credentials, JWT secret, Gemini API key, and other configuration values required by the backend.

**Important:** Never upload your actual `.env` file or API keys to GitHub.

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend in your browser:

```text
http://localhost:5173
```

The backend runs on:

```text
http://localhost:5000
```

## Application Highlights

- Simple and user-friendly interface.
- Multilingual AI assistance.
- Secure authentication and role-based access.
- Government scheme discovery and eligibility support.
- Application tracking and administration.
- Organized backend architecture using controllers, routes, and middleware.

## Project Objective

The main objective of Sahayak AI is to make government welfare information easier to access and understand.

By combining AI assistance, eligibility checking, multilingual support, and application tracking, the platform aims to simplify the process of discovering relevant government benefits.

## Important Note

Scheme information and eligibility requirements should always be verified against the respective official government portals. Eligibility results are informational and do not guarantee approval or benefits.

## Author

Developed as a full-stack AI-powered web application project.

---

**Sahayak AI — Making Government Benefits Accessible to Everyone.**
## Application Screenshots

### User Interface

**1. Login Page**

![Login Page](screenshots/01-login.png)

**2. User Dashboard**

![User Dashboard](screenshots/02-user-dashboard.png)

**3. Government Scheme Finder**

![Scheme Finder](screenshots/03-scheme-finder.png)

**4. Eligibility Checker**

![Eligibility Checker](screenshots/04-eligibility-checker.png)

**5. AI Assistant**

![AI Assistant](screenshots/05-ai-assistant.png)

### Admin Interface

**6. Admin Dashboard**

![Admin Dashboard](screenshots/06-admin-dashboard.png)