"""Student skill matching engine.

Pipeline
--------
1. Normalise each skill (aliases -> canonical name) and look up its category.
2. Turn every student into a bag of weighted tokens: one ``s:<skill>`` token
   and one ``c:<category>`` token per skill, repeated by proficiency level.
3. Fit a TF-IDF model over the student population. Rare skills get more weight
   than ones everyone has, and category tokens give partial credit to related
   skills (React ~ Vue).
4. Compress the TF-IDF matrix with Truncated SVD (Latent Semantic Analysis) to
   learn latent "skill themes" from co-occurrence across students.
5. Similar mode: blended cosine similarity in TF-IDF space and LSA space.
   Complementary mode: how much of the candidate's strength lies in categories
   where the user is weak, plus how well they cover the skills the user is
   looking for, plus a little shared ground so teams can actually collaborate.

The model is fitted per request on the current student population, which keeps
the service stateless and always up to date. That is cheap for campus-scale
data (a few thousand students); a larger deployment would cache the fit.
"""

from dataclasses import dataclass, field

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import normalize

from .taxonomy import (
    CATEGORY_LABELS,
    CATEGORY_NAMES,
    EVENT_KEYWORDS,
    normalize_skill,
    skill_category,
)

LEVEL_WEIGHT = {"beginner": 1, "intermediate": 2, "advanced": 3}
WEAK_CATEGORY_THRESHOLD = 0.34  # below this the user is considered weak in a category


@dataclass
class Student:
    id: str
    skills: dict = field(default_factory=dict)  # canonical -> level weight (1..3)
    display: dict = field(default_factory=dict)  # canonical -> name as the student typed it
    looking_for: list = field(default_factory=list)  # canonical skill names

    @classmethod
    def from_payload(cls, payload: dict) -> "Student":
        student = cls(id=str(payload.get("id", "")))
        for skill in payload.get("skills") or []:
            raw = (skill.get("name") or "").strip()
            canonical = normalize_skill(raw)
            if not canonical:
                continue
            weight = LEVEL_WEIGHT.get((skill.get("level") or "").lower(), 2)
            if weight > student.skills.get(canonical, 0):
                student.skills[canonical] = weight
                student.display[canonical] = raw
        student.looking_for = [
            s for s in dict.fromkeys(normalize_skill(x) for x in payload.get("lookingFor") or []) if s
        ]
        return student

    def tokens(self) -> list:
        toks = []
        for skill, weight in self.skills.items():
            toks.extend([f"s:{skill}"] * weight)
            category = skill_category(skill)
            if category:
                toks.extend([f"c:{category}"] * weight)
        return toks

    def category_profile(self) -> np.ndarray:
        """Strength per category in [0, 1]. One advanced skill (or three beginner) = 1."""
        profile = np.zeros(len(CATEGORY_NAMES))
        for skill, weight in self.skills.items():
            category = skill_category(skill)
            if category:
                profile[CATEGORY_NAMES.index(category)] += weight / 3
        return np.minimum(profile, 1.0)


def _identity(tokens):
    return tokens


def _semantic_similarity(user: Student, candidates: list) -> np.ndarray:
    """Cosine similarity of the user to each candidate, blending TF-IDF and LSA."""
    docs = [user.tokens()] + [c.tokens() for c in candidates]
    if not docs[0] or not any(docs[1:]):
        return np.zeros(len(candidates))

    vectorizer = TfidfVectorizer(
        analyzer=_identity, lowercase=False, sublinear_tf=True, norm="l2"
    )
    # Students with no skills give empty docs; give them a placeholder token so
    # the vectorizer accepts them (they end up with ~0 similarity).
    tfidf = vectorizer.fit_transform([d or ["__empty__"] for d in docs])
    tfidf_sim = cosine_similarity(tfidf[0], tfidf[1:]).ravel()

    n_docs, n_features = tfidf.shape
    n_components = min(32, n_docs - 1, n_features - 1)
    if n_components < 2:
        return np.clip(tfidf_sim, 0, 1)

    svd = TruncatedSVD(n_components=n_components, random_state=42)
    latent = normalize(svd.fit_transform(tfidf))
    lsa_sim = np.clip(latent[1:] @ latent[0], 0, 1)
    return np.clip(0.5 * tfidf_sim + 0.5 * lsa_sim, 0, 1)


def _coverage(wanted: list, have: Student) -> tuple:
    """How well `have` covers the `wanted` skills: exact = 1, same category = 0.5."""
    if not wanted:
        return 0.0, []
    have_categories = {skill_category(s) for s in have.skills} - {None}
    score, matched = 0.0, []
    for skill in wanted:
        if skill in have.skills:
            score += 1
            matched.append(have.display[skill])
        elif skill_category(skill) in have_categories:
            score += 0.5
    return score / len(wanted), matched


def _label(category: str) -> str:
    return CATEGORY_LABELS.get(category, category)


def match_students(user_payload: dict, candidate_payloads: list, mode: str = "similar", limit: int = 10):
    user = Student.from_payload(user_payload)
    candidates = [Student.from_payload(c) for c in candidate_payloads]
    candidates = [c for c in candidates if c.id != user.id and c.skills]
    if not candidates or not user.skills:
        return []

    semantic = _semantic_similarity(user, candidates)
    user_profile = user.category_profile()
    user_categories = {skill_category(s) for s in user.skills} - {None}
    weak = user_profile < WEAK_CATEGORY_THRESHOLD

    results = []
    for cand, sim in zip(candidates, semantic):
        cand_profile = cand.category_profile()
        shared = [cand.display[s] for s in cand.skills if s in user.skills]
        shared_categories = sorted(
            {skill_category(s) for s in cand.skills} & user_categories - {None}
        )
        complementary = [
            cand.display[s]
            for s in cand.skills
            if s not in user.skills
            and skill_category(s)
            and weak[CATEGORY_NAMES.index(skill_category(s))]
        ]
        want_score, wanted_matches = _coverage(user.looking_for, cand)
        mutual_score, _ = _coverage(cand.looking_for, user)

        if mode == "complementary":
            gap = np.maximum(0, cand_profile - user_profile)
            total = cand_profile.sum()
            # Share of the candidate's strength that is new to the user, and
            # breadth of the new coverage (two full new categories = max).
            gap_score = 0.5 * (gap.sum() / total if total else 0) + 0.5 * min(1.0, gap.sum() / 2)
            if user.looking_for:
                score = 0.5 * gap_score + 0.3 * want_score + 0.1 * mutual_score + 0.1 * sim
            else:
                score = 0.7 * gap_score + 0.1 * mutual_score + 0.2 * sim
            new_categories = [CATEGORY_NAMES[i] for i in np.argsort(-gap) if gap[i] >= 0.3][:3]
            if wanted_matches:
                reason = f"Has {', '.join(wanted_matches[:3])} that you're looking for"
            elif new_categories:
                reason = "Strong in " + ", ".join(_label(c) for c in new_categories) + " where you're lighter"
            else:
                reason = "Brings a different mix of skills"
        else:
            score = float(sim)
            if shared:
                reason = f"You both know {', '.join(shared[:3])}"
            elif shared_categories:
                reason = "Works in the same areas: " + ", ".join(_label(c) for c in shared_categories[:3])
            else:
                reason = "Loosely related skill set"

        results.append({
            "id": cand.id,
            "score": round(float(score), 4),
            "sharedSkills": shared,
            "complementarySkills": complementary,
            "wantedMatches": wanted_matches,
            "reason": reason,
        })

    results = [r for r in results if r["score"] > 0.01]
    results.sort(key=lambda r: r["score"], reverse=True)
    return results[:limit]


def _event_tokens(event: dict) -> list:
    words = f"{event.get('name', '')} {event.get('type', '')}".lower()
    words = "".join(ch if ch.isalnum() or ch in "+#." else " " for ch in words).split()
    tokens = []
    for word in words:
        for category in EVENT_KEYWORDS.get(word, []):
            tokens.append(f"c:{category}")
    # A skill named in the title ("Flutter Workshop", "Ethical Hacking Boot Camp")
    # is a strong signal. Try 3- and 2-word phrases first, then single words.
    i = 0
    while i < len(words):
        for n in (3, 2, 1):
            skill = normalize_skill(" ".join(words[i:i + n]))
            if i + n <= len(words) and skill_category(skill):
                tokens.extend([f"s:{skill}", f"s:{skill}", f"c:{skill_category(skill)}"])
                i += n
                break
        else:
            i += 1
    return tokens


def recommend_events(user_payload: dict, events: list):
    """Content-based event ranking: cosine similarity between the student's skill
    tokens and the skill/category tokens inferred from each event's name and type."""
    user = Student.from_payload(user_payload)
    if not events:
        return []
    event_docs = [_event_tokens(e) for e in events]
    # Only compare on tokens events can contain; skills never named in any event
    # title would otherwise dilute every score equally.
    event_vocab = {t for doc in event_docs for t in doc}
    user_doc = [t for t in user.tokens() if t in event_vocab]
    if not user_doc or not any(event_docs):
        return [{"id": str(e.get("id")), "score": 0.0, "matchedCategories": []} for e in events]

    vectorizer = TfidfVectorizer(analyzer=_identity, lowercase=False, sublinear_tf=True)
    matrix = vectorizer.fit_transform([user_doc] + [d or ["__empty__"] for d in event_docs])
    scores = cosine_similarity(matrix[0], matrix[1:]).ravel()

    user_categories = {skill_category(s) for s in user.skills} - {None}
    results = []
    for event, doc, score in zip(events, event_docs, scores):
        event_categories = {t[2:] for t in doc if t.startswith("c:")}
        matched = sorted(event_categories & user_categories)
        results.append({
            "id": str(event.get("id")),
            "score": round(float(score), 4),
            "matchedCategories": [_label(c) for c in matched],
        })
    return results
