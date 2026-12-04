import sqlite3
import os
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "jobhub.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('seeker', 'employer')),
            company_name TEXT DEFAULT '',
            headline TEXT DEFAULT '',
            skills TEXT DEFAULT '',
            bio TEXT DEFAULT '',
            location TEXT DEFAULT '',
            resume_url TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employer_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            company TEXT NOT NULL,
            location TEXT NOT NULL,
            salary_min INTEGER NOT NULL,
            salary_max INTEGER NOT NULL,
            salary_display TEXT NOT NULL,
            job_type TEXT NOT NULL,
            experience TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'Engineering',
            description TEXT NOT NULL,
            requirements TEXT NOT NULL,
            is_featured INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS favorites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            job_id INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, job_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id INTEGER NOT NULL,
            seeker_id INTEGER,
            applicant_name TEXT NOT NULL,
            applicant_email TEXT NOT NULL,
            phone TEXT DEFAULT '',
            cover_letter TEXT DEFAULT '',
            resume_filename TEXT DEFAULT '',
            status TEXT DEFAULT 'Pending' CHECK(status IN ('Pending', 'Reviewed', 'Shortlisted', 'Rejected')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
            FOREIGN KEY (seeker_id) REFERENCES users(id) ON DELETE SET NULL
        );
        """
    )

    # Seed sample data if users table is empty
    existing = cur.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if existing == 0:
        employer_pw = generate_password_hash("password123")
        seeker_pw = generate_password_hash("password123")

        cur.execute(
            """
            INSERT INTO users (name, email, password_hash, role, company_name, headline, location, bio)
            VALUES (?, ?, ?, 'employer', ?, ?, ?, ?)
            """,
            (
                "Sarah Jenkins",
                "employer@jobhub.dev",
                employer_pw,
                "TechNova Solutions",
                "VP of Talent Acquisition",
                "San Francisco, CA",
                "Building high-impact engineering and product teams at TechNova Solutions.",
            ),
        )
        employer_id = cur.lastrowid

        cur.execute(
            """
            INSERT INTO users (name, email, password_hash, role, headline, skills, location, bio)
            VALUES (?, ?, ?, 'seeker', ?, ?, ?, ?)
            """,
            (
                "Alex Rivera",
                "seeker@jobhub.dev",
                seeker_pw,
                "Full-Stack Software Engineer",
                "React, TypeScript, Python, Flask, SQL, Tailwind CSS",
                "Austin, TX",
                "Passionate full-stack developer with 4 years of experience building scalable web applications.",
            ),
        )

        sample_jobs = [
            (
                employer_id,
                "Senior Frontend Engineer (React)",
                "TechNova Solutions",
                "San Francisco, CA (Hybrid)",
                140000,
                175000,
                "$140k - $175k",
                "Full-time",
                "Senior Level",
                "Engineering",
                "We are looking for a Senior Frontend Engineer to architect and build our next-generation customer dashboard using React, TypeScript, and Tailwind CSS. You will collaborate closely with product designers and backend engineers to deliver fast, accessible, and delightful user experiences.",
                "5+ years of experience with React and modern JavaScript/TypeScript\nDeep understanding of Tailwind CSS, responsive design, and web accessibility\nExperience with state management and RESTful APIs\nStrong mentoring and code review skills",
                1,
            ),
            (
                employer_id,
                "Product Designer (UI/UX)",
                "Lumina Studio",
                "New York, NY (Remote)",
                115000,
                145000,
                "$115k - $145k",
                "Remote",
                "Mid Level",
                "Design",
                "Join Lumina Studio to craft intuitive, human-centered digital products. You will own the end-to-end design process from user research and wireframing to high-fidelity prototypes and design system governance.",
                "3+ years of UI/UX design experience for SaaS or consumer web apps\nProficiency in Figma, prototyping tools, and design systems\nPortfolio demonstrating strong visual craft and problem-solving\nAbility to collaborate effectively with engineering teams",
                1,
            ),
            (
                employer_id,
                "Python Backend Developer",
                "CloudScale AI",
                "Austin, TX",
                120000,
                155000,
                "$120k - $155k",
                "Full-time",
                "Mid Level",
                "Engineering",
                "CloudScale AI is seeking a Python Backend Developer to build resilient microservices, REST APIs, and data pipelines powering our machine learning platform.",
                "3+ years of Python experience (Flask, FastAPI, or Django)\nStrong knowledge of SQL/SQLite/PostgreSQL and database optimization\nExperience with Docker, CI/CD, and cloud platforms (AWS/GCP)\nSolid understanding of API security and testing",
                1,
            ),
            (
                employer_id,
                "Data Scientist",
                "FinPulse Analytics",
                "Chicago, IL (Hybrid)",
                130000,
                165000,
                "$130k - $165k",
                "Full-time",
                "Senior Level",
                "Data",
                "Help shape financial forecasting models at FinPulse Analytics. You will analyze large-scale datasets, build predictive ML models, and communicate actionable insights to stakeholders.",
                "4+ years in Data Science or Quantitative Analysis\nProficiency in Python (pandas, scikit-learn, PyTorch) and SQL\nExperience deploying ML models to production\nStrong statistical modeling and communication skills",
                1,
            ),
            (
                employer_id,
                "Junior Full-Stack Developer",
                "StartUp Spark",
                "Remote",
                75000,
                95000,
                "$75k - $95k",
                "Full-time",
                "Entry Level",
                "Engineering",
                "An exciting opportunity for an early-career developer to grow rapidly in a supportive startup environment. You will work across our React frontend and Flask/Python backend.",
                "1+ year of experience or strong portfolio/internship projects\nFamiliarity with React, HTML/CSS, and Python\nEagerness to learn and ship features quickly\nGood communication and teamwork skills",
                0,
            ),
            (
                employer_id,
                "Product Manager",
                "Veloce Commerce",
                "Seattle, WA",
                135000,
                170000,
                "$135k - $170k",
                "Full-time",
                "Senior Level",
                "Product",
                "Lead the checkout and payments product squad at Veloce Commerce. Define product strategy, prioritize the roadmap, and drive measurable conversion improvements.",
                "4+ years of product management experience in e-commerce or fintech\nData-driven mindset with experience in A/B testing and analytics\nExcellent stakeholder management and written communication",
                0,
            ),
            (
                employer_id,
                "Growth Marketing Specialist",
                "BrightPath SaaS",
                "Remote",
                70000,
                90000,
                "$70k - $90k",
                "Contract",
                "Mid Level",
                "Marketing",
                "Drive user acquisition and lifecycle engagement through SEO, paid campaigns, and content marketing experiments.",
                "2+ years in B2B SaaS growth or digital marketing\nExperience with Google Analytics, HubSpot, and paid social\nStrong copywriting and analytical skills",
                0,
            ),
            (
                employer_id,
                "Software Engineering Intern",
                "TechNova Solutions",
                "San Francisco, CA",
                45000,
                55000,
                "$45k - $55k",
                "Internship",
                "Entry Level",
                "Engineering",
                "Join our 12-week summer internship program! You will be paired with a senior mentor and ship real production code.",
                "Currently pursuing a BS/MS in Computer Science or related field\nFamiliarity with at least one modern programming language\nStrong problem-solving skills and curiosity",
                0,
            ),
        ]

        cur.executemany(
            """
            INSERT INTO jobs (
                employer_id, title, company, location, salary_min, salary_max,
                salary_display, job_type, experience, category, description, requirements, is_featured
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            sample_jobs,
        )

    conn.commit()
    conn.close()
