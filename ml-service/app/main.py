"""CampusBuddy ML service: skill-based student matching and event recommendation.

Internal service: only the backend calls it (it is not published on a host
port in docker-compose). Request sizes are capped to bound CPU per request.
"""

from typing import List, Literal, Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field

from .matcher import match_students, recommend_events

app = FastAPI(title="CampusBuddy ML Service", version="1.0.0")


class Skill(BaseModel):
    name: str = Field(..., max_length=60)
    level: Optional[str] = Field("intermediate", max_length=20)


class StudentIn(BaseModel):
    id: str = Field(..., max_length=64)
    skills: List[Skill] = Field(default_factory=list, max_length=50)
    lookingFor: List[str] = Field(default_factory=list, max_length=30)


class MatchRequest(BaseModel):
    user: StudentIn
    candidates: List[StudentIn] = Field(default_factory=list, max_length=5000)
    mode: Literal["similar", "complementary"] = "similar"
    limit: int = Field(10, ge=1, le=50)


class EventIn(BaseModel):
    id: str = Field(..., max_length=64)
    name: str = Field("", max_length=200)
    type: str = Field("", max_length=40)


class EventRequest(BaseModel):
    user: StudentIn
    events: List[EventIn] = Field(default_factory=list, max_length=1000)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/match")
def match(req: MatchRequest):
    matches = match_students(
        req.user.model_dump(),
        [c.model_dump() for c in req.candidates],
        mode=req.mode,
        limit=req.limit,
    )
    return {"mode": req.mode, "matches": matches}


@app.post("/recommend-events")
def recommend(req: EventRequest):
    return {"events": recommend_events(req.user.model_dump(), [e.model_dump() for e in req.events])}
