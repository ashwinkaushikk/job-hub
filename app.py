import os
import uuid
from functools import wraps
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

from db import get_db, init_db

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("JOBHUB_SECRET", "jobhub-dev-secret-key-2026")
app.config["UPLOAD_FOLDER"] = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5MB max resume size

ALLOWED_EXTENSIONS = {"pdf", "doc", "docx", "txt"}

CORS(app, resources={r"/api/*": {"origins": "*"}})
os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
init_db()

serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"])


def create_token(user_id, role):
    return serializer.dumps({"user_id": user_id, "role": role})


def decode_token(token):
    try:
        return serializer.loads(token, max_age=60 * 60 * 24 * 7)  # 7 days
    except (BadSignature, SignatureExpired):
        return None


def get_current_user():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    data = decode_token(token)
    if not data:
        return None
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (data["user_id"],)).fetchone()
    conn.close()
    return dict(user) if user else None


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Authentication required"}), 401
        return f(user, *args, **kwargs)

    return decorated


def employer_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Authentication required"}), 401
        if user["role"] != "employer":
            return jsonify({"error": "Employer account required"}), 403
        return f(user, *args, **kwargs)

    return decorated


def sanitize_user(user):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "company_name": user["company_name"] or "",
        "headline": user["headline"] or "",
        "skills": user["skills"] or "",
        "bio": user["bio"] or "",
        "location": user["location"] or "",
        "resume_url": user["resume_url"] or "",
        "created_at": user["created_at"],
    }


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "JobHub API"})


# -------------------- AUTH & PROFILE --------------------


@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "seeker").strip().lower()
    company_name = (data.get("company_name") or "").strip()

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    if role not in ("seeker", "employer"):
        return jsonify({"error": "Role must be 'seeker' or 'employer'"}), 400
    if role == "employer" and not company_name:
        return jsonify({"error": "Company name is required for employer accounts"}), 400

    conn = get_db()
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({"error": "An account with this email already exists"}), 409

    pw_hash = generate_password_hash(password)
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO users (name, email, password_hash, role, company_name)
        VALUES (?, ?, ?, ?, ?)
        """,
        (name, email, pw_hash, role, company_name),
    )
    user_id = cur.lastrowid
    conn.commit()
    user = dict(conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())
    conn.close()

    token = create_token(user_id, role)
    return jsonify({"token": token, "user": sanitize_user(user)}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password"}), 401

    token = create_token(user["id"], user["role"])
    return jsonify({"token": token, "user": sanitize_user(dict(user))})


@app.route("/api/auth/me", methods=["GET"])
@login_required
def me(user):
    return jsonify({"user": sanitize_user(user)})


@app.route("/api/profile", methods=["PUT"])
@login_required
def update_profile(user):
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or user["name"]).strip()
    headline = (data.get("headline") if data.get("headline") is not None else user["headline"] or "").strip()
    skills = (data.get("skills") if data.get("skills") is not None else user["skills"] or "").strip()
    bio = (data.get("bio") if data.get("bio") is not None else user["bio"] or "").strip()
    location = (data.get("location") if data.get("location") is not None else user["location"] or "").strip()
    company_name = (
        data.get("company_name") if data.get("company_name") is not None else user["company_name"] or ""
    ).strip()

    if not name:
        return jsonify({"error": "Name cannot be empty"}), 400

    conn = get_db()
    conn.execute(
        """
        UPDATE users
        SET name = ?, headline = ?, skills = ?, bio = ?, location = ?, company_name = ?
        WHERE id = ?
        """,
        (name, headline, skills, bio, location, company_name, user["id"]),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())
    conn.close()
    return jsonify({"user": sanitize_user(updated)})


# -------------------- JOBS --------------------


@app.route("/api/jobs", methods=["GET"])
def list_jobs():
    q = (request.args.get("q") or "").strip().lower()
    job_type = (request.args.get("job_type") or "").strip()
    experience = (request.args.get("experience") or "").strip()
    category = (request.args.get("category") or "").strip()
    location = (request.args.get("location") or "").strip().lower()
    featured = request.args.get("featured")
    sort = request.args.get("sort", "newest")

    query = "SELECT * FROM jobs WHERE 1=1"
    params = []

    if q:
        query += " AND (LOWER(title) LIKE ? OR LOWER(company) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?)"
        like_q = f"%{q}%"
        params.extend([like_q, like_q, like_q, like_q])
    if job_type:
        query += " AND job_type = ?"
        params.append(job_type)
    if experience:
        query += " AND experience = ?"
        params.append(experience)
    if category:
        query += " AND category = ?"
        params.append(category)
    if location:
        query += " AND LOWER(location) LIKE ?"
        params.append(f"%{location}%")
    if featured == "1":
        query += " AND is_featured = 1"

    if sort == "salary_high":
        query += " ORDER BY salary_max DESC, created_at DESC"
    elif sort == "salary_low":
        query += " ORDER BY salary_min ASC, created_at DESC"
    else:
        query += " ORDER BY is_featured DESC, created_at DESC, id DESC"

    conn = get_db()
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return jsonify({"jobs": [dict(r) for r in rows]})


@app.route("/api/jobs/<int:job_id>", methods=["GET"])
def get_job(job_id):
    conn = get_db()
    job = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    conn.close()
    if not job:
        return jsonify({"error": "Job not found"}), 404
    return jsonify({"job": dict(job)})


@app.route("/api/jobs", methods=["POST"])
@employer_required
def create_job(user):
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    company = (data.get("company") or user["company_name"] or "").strip()
    location = (data.get("location") or "").strip()
    job_type = (data.get("job_type") or "Full-time").strip()
    experience = (data.get("experience") or "Mid Level").strip()
    category = (data.get("category") or "Engineering").strip()
    description = (data.get("description") or "").strip()
    requirements = (data.get("requirements") or "").strip()
    is_featured = 1 if data.get("is_featured") else 0

    try:
        salary_min = int(data.get("salary_min") or 0)
        salary_max = int(data.get("salary_max") or 0)
    except (TypeError, ValueError):
        return jsonify({"error": "Salary min and max must be valid numbers"}), 400

    if not title or not company or not location or not description:
        return jsonify({"error": "Title, company, location, and description are required"}), 400
    if salary_min <= 0 or salary_max < salary_min:
        return jsonify({"error": "Please provide a valid salary range"}), 400

    salary_display = f"${salary_min // 1000}k - ${salary_max // 1000}k"

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO jobs (
            employer_id, title, company, location, salary_min, salary_max,
            salary_display, job_type, experience, category, description, requirements, is_featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user["id"],
            title,
            company,
            location,
            salary_min,
            salary_max,
            salary_display,
            job_type,
            experience,
            category,
            description,
            requirements,
            is_featured,
        ),
    )
    job_id = cur.lastrowid
    conn.commit()
    job = dict(conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone())
    conn.close()
    return jsonify({"job": job}), 201


@app.route("/api/jobs/<int:job_id>", methods=["PUT"])
@employer_required
def update_job(user, job_id):
    conn = get_db()
    existing = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Job not found"}), 404
    if existing["employer_id"] != user["id"]:
        conn.close()
        return jsonify({"error": "You can only edit your own job postings"}), 403

    data = request.get_json(silent=True) or {}
    title = (data.get("title") or existing["title"]).strip()
    company = (data.get("company") or existing["company"]).strip()
    location = (data.get("location") or existing["location"]).strip()
    job_type = (data.get("job_type") or existing["job_type"]).strip()
    experience = (data.get("experience") or existing["experience"]).strip()
    category = (data.get("category") or existing["category"]).strip()
    description = (data.get("description") or existing["description"]).strip()
    requirements = (data.get("requirements") if data.get("requirements") is not None else existing["requirements"]).strip()

    try:
        salary_min = int(data.get("salary_min") if data.get("salary_min") is not None else existing["salary_min"])
        salary_max = int(data.get("salary_max") if data.get("salary_max") is not None else existing["salary_max"])
    except (TypeError, ValueError):
        conn.close()
        return jsonify({"error": "Salary min and max must be valid numbers"}), 400

    if salary_min <= 0 or salary_max < salary_min:
        conn.close()
        return jsonify({"error": "Please provide a valid salary range"}), 400

    salary_display = f"${salary_min // 1000}k - ${salary_max // 1000}k"

    conn.execute(
        """
        UPDATE jobs
        SET title = ?, company = ?, location = ?, salary_min = ?, salary_max = ?,
            salary_display = ?, job_type = ?, experience = ?, category = ?,
            description = ?, requirements = ?
        WHERE id = ?
        """,
        (
            title,
            company,
            location,
            salary_min,
            salary_max,
            salary_display,
            job_type,
            experience,
            category,
            description,
            requirements,
            job_id,
        ),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone())
    conn.close()
    return jsonify({"job": updated})


@app.route("/api/jobs/<int:job_id>", methods=["DELETE"])
@employer_required
def delete_job(user, job_id):
    conn = get_db()
    existing = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if not existing:
        conn.close()
        return jsonify({"error": "Job not found"}), 404
    if existing["employer_id"] != user["id"]:
        conn.close()
        return jsonify({"error": "You can only delete your own job postings"}), 403

    conn.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Job deleted successfully"})


# -------------------- FAVORITES --------------------


@app.route("/api/favorites", methods=["GET"])
@login_required
def get_favorites(user):
    conn = get_db()
    rows = conn.execute(
        """
        SELECT j.* FROM jobs j
        INNER JOIN favorites f ON f.job_id = j.id
        WHERE f.user_id = ?
        ORDER BY f.created_at DESC
        """,
        (user["id"],),
    ).fetchall()
    conn.close()
    return jsonify({"favorites": [dict(r) for r in rows]})


@app.route("/api/favorites/<int:job_id>", methods=["POST"])
@login_required
def add_favorite(user, job_id):
    conn = get_db()
    job = conn.execute("SELECT id FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if not job:
        conn.close()
        return jsonify({"error": "Job not found"}), 404

    conn.execute(
        "INSERT OR IGNORE INTO favorites (user_id, job_id) VALUES (?, ?)",
        (user["id"], job_id),
    )
    conn.commit()
    conn.close()
    return jsonify({"message": "Job saved to favorites", "job_id": job_id}), 201


@app.route("/api/favorites/<int:job_id>", methods=["DELETE"])
@login_required
def remove_favorite(user, job_id):
    conn = get_db()
    conn.execute("DELETE FROM favorites WHERE user_id = ? AND job_id = ?", (user["id"], job_id))
    conn.commit()
    conn.close()
    return jsonify({"message": "Job removed from favorites", "job_id": job_id})


# -------------------- APPLICATIONS --------------------


@app.route("/api/jobs/<int:job_id>/apply", methods=["POST"])
def apply_to_job(job_id):
    user = get_current_user()
    conn = get_db()
    job = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if not job:
        conn.close()
        return jsonify({"error": "Job not found"}), 404

    if request.content_type and "multipart/form-data" in request.content_type:
        applicant_name = (request.form.get("applicant_name") or "").strip()
        applicant_email = (request.form.get("applicant_email") or "").strip()
        phone = (request.form.get("phone") or "").strip()
        cover_letter = (request.form.get("cover_letter") or "").strip()
        file = request.files.get("resume")
    else:
        data = request.get_json(silent=True) or {}
        applicant_name = (data.get("applicant_name") or "").strip()
        applicant_email = (data.get("applicant_email") or "").strip()
        phone = (data.get("phone") or "").strip()
        cover_letter = (data.get("cover_letter") or "").strip()
        file = None

    if not applicant_name or not applicant_email:
        conn.close()
        return jsonify({"error": "Full name and email are required"}), 400

    resume_filename = ""
    if file and file.filename:
        if not allowed_file(file.filename):
            conn.close()
            return jsonify({"error": "Resume must be PDF, DOC, DOCX, or TXT"}), 400
        safe_name = secure_filename(file.filename)
        unique_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
        file.save(os.path.join(app.config["UPLOAD_FOLDER"], unique_name))
        resume_filename = unique_name

    seeker_id = user["id"] if user else None
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO applications (
            job_id, seeker_id, applicant_name, applicant_email, phone, cover_letter, resume_filename
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (job_id, seeker_id, applicant_name, applicant_email, phone, cover_letter, resume_filename),
    )
    app_id = cur.lastrowid
    conn.commit()
    created = dict(conn.execute("SELECT * FROM applications WHERE id = ?", (app_id,)).fetchone())
    conn.close()
    return jsonify({"application": created, "message": "Application submitted successfully!"}), 201


@app.route("/api/applications/mine", methods=["GET"])
@login_required
def my_applications(user):
    conn = get_db()
    rows = conn.execute(
        """
        SELECT a.*, j.title AS job_title, j.company AS company, j.location AS location
        FROM applications a
        INNER JOIN jobs j ON j.id = a.job_id
        WHERE a.seeker_id = ?
        ORDER BY a.created_at DESC
        """,
        (user["id"],),
    ).fetchall()
    conn.close()
    return jsonify({"applications": [dict(r) for r in rows]})


@app.route("/api/employer/jobs", methods=["GET"])
@employer_required
def employer_jobs(user):
    conn = get_db()
    rows = conn.execute(
        """
        SELECT j.*,
               (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS application_count
        FROM jobs j
        WHERE j.employer_id = ?
        ORDER BY j.created_at DESC, j.id DESC
        """,
        (user["id"],),
    ).fetchall()
    conn.close()
    return jsonify({"jobs": [dict(r) for r in rows]})


@app.route("/api/employer/applications", methods=["GET"])
@employer_required
def employer_applications(user):
    conn = get_db()
    rows = conn.execute(
        """
        SELECT a.*, j.title AS job_title, j.company AS company
        FROM applications a
        INNER JOIN jobs j ON j.id = a.job_id
        WHERE j.employer_id = ?
        ORDER BY a.created_at DESC
        """,
        (user["id"],),
    ).fetchall()
    conn.close()
    return jsonify({"applications": [dict(r) for r in rows]})


@app.route("/api/applications/<int:app_id>/status", methods=["PUT"])
@employer_required
def update_application_status(user, app_id):
    data = request.get_json(silent=True) or {}
    status = (data.get("status") or "").strip()
    if status not in ("Pending", "Reviewed", "Shortlisted", "Rejected"):
        return jsonify({"error": "Invalid status"}), 400

    conn = get_db()
    row = conn.execute(
        """
        SELECT a.*, j.employer_id
        FROM applications a
        INNER JOIN jobs j ON j.id = a.job_id
        WHERE a.id = ?
        """,
        (app_id,),
    ).fetchone()

    if not row:
        conn.close()
        return jsonify({"error": "Application not found"}), 404
    if row["employer_id"] != user["id"]:
        conn.close()
        return jsonify({"error": "Unauthorized"}), 403

    conn.execute("UPDATE applications SET status = ? WHERE id = ?", (status, app_id))
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM applications WHERE id = ?", (app_id,)).fetchone())
    conn.close()
    return jsonify({"application": updated})


@app.route("/api/uploads/<path:filename>", methods=["GET"])
def serve_upload(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
