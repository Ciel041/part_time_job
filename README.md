# TaskMatch - Local Jobs Marketplace MVP

TaskMatch is a modern, responsive website for a part-time work-from-home job marketplace. It connects homeowners with job seekers (students/individuals) for small tasks.

## Features
- **Role-based System**: Separate dashboards and flows for Homeowners and Job Seekers.
- **Mock Google Authentication**: Seamless sign-in experience (mocked for MVP).
- **Job Listings with Filters**: Advanced UI for browsing and searching jobs with filters.
- **Modern UI**: Clean, minimal design using Tailwind CSS and React.

## Folder Structure
```
job/
│
├── backend/                  # Node.js + Express + MongoDB backend
│   ├── models/               # Mongoose schemas (User, Job)
│   ├── routes/               # API endpoints (auth, jobs)
│   ├── server.js             # Main server entrypoint
│   └── package.json
│
└── frontend/                 # React + Vite + Tailwind frontend
    ├── src/
    │   ├── components/       # Reusable UI components (Navbar)
    │   ├── context/          # React Context (AuthContext)
    │   ├── pages/            # Page components (Home, Login, Dashboard, etc.)
    │   ├── App.jsx           # Main routing configuration
    │   └── main.jsx          # React DOM mounting
    ├── index.html
    ├── tailwind.config.js    # Tailwind configuration
    ├── postcss.config.js
    └── package.json
```

## Setup Instructions

### 1. Start the Backend
The backend runs on Express and uses MongoDB.
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Start the development server:
   ```bash
   node server.js
   ```

### 2. Start the Frontend
The frontend is built with React and Vite.
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```

## Using the MVP
1. Go to the frontend URL in your browser (usually `http://localhost:5173`).
2. Click **Log In**.
3. Click **Continue with Google** (this uses a mocked login).
4. You will be redirected to the **Role Selection** page:
   - Select **Homeowner** to see the homeowner dashboard.
   - Select **Job Seeker** to see the job seeker dashboard.
5. Click **Browse Jobs** to see the full UI for searching, filtering, and viewing mock jobs.
