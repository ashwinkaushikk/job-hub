# JobHub — Modern Job Portal

A full-stack job portal built with **React.js**, **Tailwind CSS**, **Python Flask**, and **SQLite**.

## Features
- **Job Seekers**: Search, filter, and sort jobs, save favorites, manage profile, and apply with resume upload.
- **Employers**: Create accounts, post/edit/delete job listings, and review/update application statuses.
- **UI**: Responsive design with Dark/Light mode toggle.

## Local Development

### 1. Backend (Flask + SQLite)
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### 2. Frontend (React + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run dev
```

## Deployment (GitHub + Vercel)
1. Push this repository to GitHub.
2. Deploy the **backend** (`backend/`) to a Python host (e.g., Render, Railway, or PythonAnywhere) and note its URL.
3. Import the GitHub repository in **Vercel**:
   - Set **Root Directory** to `frontend`.
   - Set **Build Command** to `npm run build` and **Output Directory** to `dist`.
   - Add environment variable `VITE_API_BASE` pointing to `https://your-backend-url/api`.
