"""Skill taxonomy: canonical skill names, aliases and skill categories.

Categories let the model see that e.g. "React" and "Vue" are related (both
frontend) even when two students list different exact skills, and they are the
basis for the complementary-skills score (a team usually needs coverage across
several categories).
"""

import re

CATEGORIES = {
    "frontend": [
        "html", "css", "javascript", "typescript", "react", "vue", "angular",
        "svelte", "next.js", "tailwind css", "redux",
    ],
    "backend": [
        "node.js", "express", "django", "flask", "fastapi", "spring boot",
        "java", "go", "rust", "php", "ruby on rails", "rest api", "graphql",
        "c#", ".net",
    ],
    "database": [
        "mongodb", "sql", "mysql", "postgresql", "redis", "firebase", "sqlite",
    ],
    "mobile": [
        "android", "kotlin", "swift", "ios", "flutter", "dart", "react native",
    ],
    "ai_ml": [
        "machine learning", "deep learning", "pytorch", "tensorflow",
        "scikit-learn", "nlp", "computer vision", "llms", "generative ai",
        "reinforcement learning", "keras", "opencv",
    ],
    "data": [
        "python", "data analysis", "pandas", "numpy", "statistics",
        "data visualization", "power bi", "tableau", "excel", "r",
        "big data", "spark",
    ],
    "devops_cloud": [
        "docker", "kubernetes", "aws", "azure", "gcp", "ci/cd", "linux",
        "terraform", "jenkins", "git", "github actions", "ansible",
    ],
    "security": [
        "cybersecurity", "ethical hacking", "network security", "cryptography",
        "penetration testing", "ctf", "devsecops",
    ],
    "design": [
        "ui/ux design", "figma", "graphic design", "adobe photoshop",
        "illustrator", "video editing", "3d modeling", "blender", "canva",
    ],
    "hardware_iot": [
        "arduino", "raspberry pi", "iot", "embedded systems", "c", "verilog",
        "robotics", "pcb design", "matlab",
    ],
    "programming": [
        "c++", "data structures", "algorithms", "competitive programming",
        "problem solving", "oop",
    ],
    "management": [
        "project management", "public speaking", "leadership",
        "content writing", "marketing", "event management", "photography",
        "music", "dance", "sports",
    ],
}

ALIASES = {
    "js": "javascript", "ts": "typescript", "reactjs": "react",
    "react.js": "react", "vuejs": "vue", "vue.js": "vue", "angularjs": "angular",
    "nextjs": "next.js", "tailwind": "tailwind css", "node": "node.js",
    "nodejs": "node.js", "expressjs": "express", "express.js": "express",
    "springboot": "spring boot", "spring": "spring boot", "golang": "go",
    "rails": "ruby on rails", "rest": "rest api", "restful api": "rest api",
    "mongo": "mongodb", "postgres": "postgresql", "psql": "postgresql",
    "ml": "machine learning", "dl": "deep learning", "ai": "machine learning",
    "artificial intelligence": "machine learning", "sklearn": "scikit-learn",
    "tf": "tensorflow", "cv": "computer vision",
    "natural language processing": "nlp", "llm": "llms", "genai": "generative ai",
    "gen ai": "generative ai", "data science": "data analysis",
    "data analytics": "data analysis", "dataviz": "data visualization",
    "k8s": "kubernetes", "amazon web services": "aws",
    "google cloud": "gcp", "ci cd": "ci/cd", "cicd": "ci/cd", "github": "git",
    "cyber security": "cybersecurity", "infosec": "cybersecurity",
    "pentesting": "penetration testing", "ui/ux": "ui/ux design",
    "ui ux": "ui/ux design", "ux": "ui/ux design", "ui": "ui/ux design",
    "ui design": "ui/ux design", "ux design": "ui/ux design",
    "photoshop": "adobe photoshop", "cpp": "c++", "dsa": "data structures",
    "cp": "competitive programming", "embedded": "embedded systems",
    "rpi": "raspberry pi", "py": "python", "csharp": "c#", "dotnet": ".net",
}

SKILL_TO_CATEGORY = {
    skill: category for category, skills in CATEGORIES.items() for skill in skills
}

CATEGORY_NAMES = list(CATEGORIES.keys())

CATEGORY_LABELS = {
    "frontend": "Frontend", "backend": "Backend", "database": "Databases",
    "mobile": "Mobile", "ai_ml": "AI / ML", "data": "Data", "devops_cloud":
    "DevOps & Cloud", "security": "Security", "design": "Design",
    "hardware_iot": "Hardware & IoT", "programming": "Core Programming",
    "management": "Management & Creative",
}

# Words in an event's name/type that hint at which skill categories it needs.
EVENT_KEYWORDS = {
    "hackathon": ["frontend", "backend", "ai_ml", "design", "programming"],
    "ai": ["ai_ml", "data"], "ml": ["ai_ml", "data"],
    "machine": ["ai_ml"], "data": ["data", "ai_ml"], "web": ["frontend", "backend"],
    "app": ["mobile", "frontend"], "mobile": ["mobile"], "android": ["mobile"],
    "ctf": ["security"], "capture": ["security"], "security": ["security"],
    "cyber": ["security"], "hacking": ["security"], "cloud": ["devops_cloud"], "devops": ["devops_cloud"],
    "robot": ["hardware_iot"], "robotics": ["hardware_iot"], "iot": ["hardware_iot"],
    "design": ["design"], "ui": ["design"], "coding": ["programming"],
    "code": ["programming"], "programming": ["programming"],
    "technical": ["programming"],
    "workshop": ["programming"], "cultural": ["management"],
    "sports": ["management"], "music": ["management"], "dance": ["management"],
    "photography": ["management", "design"], "quiz": ["programming", "management"],
}

_WS = re.compile(r"\s+")


def normalize_skill(name: str) -> str:
    """Lower-case, trim and map aliases to a canonical skill name."""
    key = _WS.sub(" ", (name or "").strip().lower())
    return ALIASES.get(key, key)


def skill_category(skill: str):
    """Category of a canonical skill name, or None for unknown skills."""
    return SKILL_TO_CATEGORY.get(skill)
