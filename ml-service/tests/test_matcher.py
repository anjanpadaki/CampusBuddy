from fastapi.testclient import TestClient

from app.main import app
from app.matcher import match_students, recommend_events
from app.taxonomy import normalize_skill

client = TestClient(app)


def student(id_, skills, looking_for=None):
    return {
        "id": id_,
        "skills": [{"name": n, "level": lvl} for n, lvl in skills],
        "lookingFor": looking_for or [],
    }


ME = student("me", [("React", "advanced"), ("JavaScript", "advanced"), ("CSS", "intermediate")],
             ["Machine Learning"])
FRONTEND_TWIN = student("twin", [("ReactJS", "advanced"), ("JS", "intermediate"), ("HTML", "advanced")])
VUE_DEV = student("vue", [("Vue", "advanced"), ("Tailwind", "intermediate")])
ML_DEV = student("ml", [("PyTorch", "advanced"), ("ML", "advanced"), ("Pandas", "intermediate")])
DESIGNER = student("design", [("Figma", "advanced"), ("UI/UX", "advanced")])
POOL = [FRONTEND_TWIN, VUE_DEV, ML_DEV, DESIGNER]


def test_aliases_normalise():
    assert normalize_skill("  ReactJS ") == "react"
    assert normalize_skill("ML") == "machine learning"
    assert normalize_skill("Some Niche Tool") == "some niche tool"


def test_similar_ranks_frontend_peers_first():
    ids = [m["id"] for m in match_students(ME, POOL, mode="similar")]
    assert ids[0] == "twin"
    # Vue dev shares no exact skill but the same category, so beats the ML dev.
    assert "vue" in ids
    if "ml" in ids:
        assert ids.index("vue") < ids.index("ml")


def test_complementary_prefers_what_user_is_looking_for():
    matches = match_students(ME, POOL, mode="complementary")
    assert matches[0]["id"] == "ml"
    assert "ML" in matches[0]["wantedMatches"]
    assert matches[-1]["id"] != "ml"


def test_excludes_self_and_empty_profiles():
    pool = POOL + [ME, student("empty", [])]
    ids = {m["id"] for m in match_students(ME, pool)}
    assert "me" not in ids and "empty" not in ids


def test_user_without_skills_gets_no_matches():
    assert match_students(student("me", []), POOL) == []


def test_event_recommendation():
    events = [
        {"id": "1", "name": "AI Hackathon 2026", "type": "Technical"},
        {"id": "2", "name": "Annual Dance Fest", "type": "Cultural"},
    ]
    scores = {e["id"]: e["score"] for e in recommend_events(ML_DEV, events)}
    assert scores["1"] > scores["2"]


def test_ctf_not_recommended_to_pure_frontend_dev():
    events = [
        {"id": "ctf", "name": "Capture The Flag (CTF)", "type": "Technical"},
        {"id": "web", "name": "Web Dev Hackathon", "type": "Technical"},
    ]
    scores = {e["id"]: e for e in recommend_events(ME, events)}
    assert scores["ctf"]["score"] == 0
    assert scores["web"]["score"] > 0 and "Frontend" in scores["web"]["matchedCategories"]


def test_api_endpoints():
    assert client.get("/health").json() == {"status": "ok"}
    res = client.post("/match", json={"user": ME, "candidates": POOL, "mode": "complementary", "limit": 2})
    assert res.status_code == 200
    assert len(res.json()["matches"]) == 2
    bad = client.post("/match", json={"user": ME, "candidates": POOL, "mode": "random"})
    assert bad.status_code == 422
