# backend.py
from flask import Flask, request, jsonify
from flask_cors import CORS
import PyPDF2
import re
import spacy
from joblib import load
import nltk

# ----------------------------
# NLTK setup
# ----------------------------
nltk.download('stopwords')
nltk.download('wordnet')
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer

# ----------------------------
# Flask App Setup
# ----------------------------
app = Flask(__name__)
CORS(app)

# ----------------------------
# Load SpaCy NLP model
# ----------------------------
nlp = spacy.load("en_core_web_lg")

# ----------------------------
# Load trained ML model and vectorizer
# ----------------------------
MODEL_PATH = r"C:\Users\vkasw\OneDrive\Desktop\code_sense\trained_model.pkl"
VECTORIZER_PATH = r"C:\Users\vkasw\OneDrive\Desktop\code_sense\vectorizer.pkl"
model = load(MODEL_PATH)
vectorizer = load(VECTORIZER_PATH)

# ----------------------------
# Text Cleaning
# ----------------------------
def clean_resume(text):
    text = re.sub(r'http\S+', '', text)
    text = re.sub(r'[^a-zA-Z\s]', '', text)
    return text.lower()

# ----------------------------
# Skill Extraction
# ----------------------------
def extract_skills(text):
    skills_db = [
        "python", "java", "sql", "machine learning", "deep learning",
        "html", "css", "javascript", "react", "nlp",
        "excel", "tableau", "power bi", "ai", "tensorflow", "pytorch", "flask", "django"
    ]
    doc = nlp(text)
    found_skills = set()
    for token in doc:
        if token.text.lower() in skills_db:
            found_skills.add(token.text.lower())
    # Return as list of objects with name & strength (fake strength for demo)
    return [{"name": s, "strength": 80} for s in found_skills]

# ----------------------------
# Career Recommendation
# ----------------------------
def recommend_career(extracted_skills):
    career_map = {
        'Data Analyst': ['python', 'sql', 'excel', 'tableau', 'power bi', 'statistics'],
        'Machine Learning Engineer': ['python', 'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'data analysis'],
        'AI Developer': ['python', 'nlp', 'transformers', 'deep learning', 'tensorflow'],
        'Frontend Developer': ['html', 'css', 'javascript', 'react', 'bootstrap'],
        'Backend Developer': ['python', 'flask', 'django', 'api', 'mysql'],
        'Full Stack Developer': ['html', 'css', 'javascript', 'react', 'python', 'flask', 'mysql'],
        'Data Scientist': ['python', 'machine learning', 'data visualization', 'pandas', 'numpy', 'statistics'],
        'Business Analyst': ['excel', 'tableau', 'sql', 'business intelligence', 'reporting'],
        'AI Researcher': ['deep learning', 'nlp', 'research', 'transformers', 'python','flask','dialogflow','tensorflow'],
    }

    # Map skill name -> strength
    skill_strength_map = {s['name'].lower(): s['strength'] for s in extracted_skills}

    role_scores = {}
    for role, req_skills in career_map.items():
        score = 0
        for skill in req_skills:
            score += skill_strength_map.get(skill.lower(), 0) / 100  # weight by strength
        score = score / len(req_skills) * 100  # percentage
        if score > 0:
            role_scores[role] = round(score, 2)

    sorted_roles = dict(sorted(role_scores.items(), key=lambda x: x[1], reverse=True))
    predictions = []
    for role, match in sorted_roles.items():
        predictions.append({
            "role": role,
            "match": match,
            "description": f"{role} is suitable based on your skills."
        })
    return predictions

# ----------------------------
# Extract Text from PDF
# ----------------------------
def extract_text_from_pdf(file_stream):
    text = ""
    reader = PyPDF2.PdfReader(file_stream)
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text
    return text

# ----------------------------
# API Endpoints
# ----------------------------
@app.route('/analyze_resume', methods=['POST'])
def analyze_resume():
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files['file']
    if not file.filename.endswith('.pdf'):
        return jsonify({"error": "Only PDF files are allowed"}), 400

    resume_text = extract_text_from_pdf(file)
    cleaned_text = clean_resume(resume_text)

    skills = extract_skills(cleaned_text)
    category = model.predict(vectorizer.transform([cleaned_text]))[0]
    predictions = recommend_career(skills)

    return jsonify({
        "skills": skills,
        "category": category,
        "predictions": predictions
    })

# ----------------------------
# Run App
# ----------------------------
if __name__ == "__main__":
    app.run(debug=True, port=5000)
