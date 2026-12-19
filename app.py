import os
import re
from flask import Flask, render_template, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
import pdfplumber
from docx import Document

app = Flask(__name__)
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # max 5 MB

SKILLS = [
    "python", "java", "javascript", "typescript", "php", "laravel", "flask",
    "django", "react", "node.js", "html", "css", "sql", "mysql", "mongodb",
    "git", "github", "docker", "rest api", "api", "bootstrap", "tailwind",
    "c++", "c#", "figma", "photoshop", "illustrator", "linux", "aws",
    "machine learning", "data analysis", "communication", "teamwork",
]

SECTIONS = {
    "education": ["education", "academic"],
    "skills": ["skills", "technical skills"],
    "experience": ["experience", "internship", "work history"],
    "projects": ["projects", "project"],
}

ACTION_VERBS = [
    "built", "developed", "designed", "created", "implemented", "led",
    "managed", "improved", "optimized", "launched", "analyzed", "delivered",
]


def extract_text(file):
    filename = secure_filename(file.filename)
    path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(path)
    text = ""
    try:
        if filename.lower().endswith(".pdf"):
            with pdfplumber.open(path) as pdf:
                for page in pdf.pages:
                    text += (page.extract_text() or "") + "\n"
        elif filename.lower().endswith(".docx"):
            doc = Document(path)
            text = "\n".join(p.text for p in doc.paragraphs)
        elif filename.lower().endswith(".txt"):
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
    finally:
        os.remove(path)
    return text


def has_word(text, word):
    pattern = r"(?<![a-z0-9])" + re.escape(word) + r"(?![a-z0-9])"
    return re.search(pattern, text) is not None


def analyze(text, job_desc=""):
    lower = text.lower()
    words = lower.split()
    score = 0
    suggestions = []

    # 1) Sections (30 points)
    points = {"education": 8, "skills": 8, "experience": 7, "projects": 7}
    found_sections = []
    for name, keys in SECTIONS.items():
        if any(has_word(lower, k) for k in keys):
            found_sections.append(name)
            score += points[name]
        else:
            suggestions.append(f"Add a '{name.title()}' section.")

    # 2) Contact info (20 points)
    has_email = re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", text)
    has_phone = re.search(r"\+?\d[\d\s\-]{8,}\d", text)
    has_link = "linkedin" in lower or "github" in lower
    if has_email:
        score += 7
    else:
        suggestions.append("Add your email address.")
    if has_phone:
        score += 6
    else:
        suggestions.append("Add your phone number.")
    if has_link:
        score += 7
    else:
        suggestions.append("Add a LinkedIn or GitHub link.")

    # 3) Skills (25 points)
    found_skills = [s for s in SKILLS if has_word(lower, s)]
    score += min(len(found_skills) * 2.5, 25)
    if len(found_skills) < 8:
        suggestions.append("Mention more relevant skills.")

    # 4) Action verbs (10 points)
    verbs_used = [v for v in ACTION_VERBS if has_word(lower, v)]
    score += min(len(verbs_used) * 2, 10)
    if len(verbs_used) < 5:
        suggestions.append("Use action verbs (built, developed, designed...).")

    # 5) Length (15 points)
    count = len(words)
    if 250 <= count <= 900:
        score += 15
    elif count < 250:
        score += 7
        suggestions.append("Your resume is too short. Add more detail.")
    else:
        score += 8
        suggestions.append("Your resume is too long. Keep it to 1-2 pages.")

    # Job description match (optional)
    match = None
    if job_desc.strip():
        jd = job_desc.lower()
        needed = [s for s in SKILLS if has_word(jd, s)]
        have = [s for s in needed if s in found_skills]
        missing = [s for s in needed if s not in found_skills]
        percent = round(len(have) / len(needed) * 100) if needed else 0
        match = {"percent": percent, "missing": missing}

    return {
        "score": round(min(score, 100)),
        "sections": found_sections,
        "skills": found_skills,
        "word_count": count,
        "suggestions": suggestions,
        "match": match,
    }


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/logo.jpg")
def project_logo():
    return send_from_directory(os.path.join(app.root_path, "image"), "logo.jpg")


@app.route("/analyze", methods=["POST"])
def analyze_route():
    text = request.form.get("text", "").strip()
    job_desc = request.form.get("job_desc", "")
    file = request.files.get("file")

    if file and file.filename:
        text = extract_text(file)

    if not text.strip():
        return jsonify({"error": "Please upload a resume file or paste your text."}), 400

    return jsonify(analyze(text, job_desc))


if __name__ == "__main__":
    app.run(debug=True, port=5001)