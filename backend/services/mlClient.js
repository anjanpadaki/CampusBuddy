// Client for the Python ML service (ml-service/). If the service is down or
// slow, we fall back to a simple Jaccard overlap so Explore keeps working.

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const TIMEOUT_MS = 4000;

const toPayload = (user) => ({
  id: String(user._id),
  skills: (user.profile?.skills || []).map((s) => ({ name: s.name, level: s.level })),
  lookingFor: user.profile?.lookingFor || []
});

const post = async (path, body) => {
  const res = await fetch(`${ML_SERVICE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!res.ok) throw new Error(`ML service ${path} returned ${res.status}`);
  return res.json();
};

const norm = (s) => String(s || '').trim().toLowerCase();

const fallbackMatch = (user, candidates, mode, limit) => {
  const mine = new Set(user.skills.map((s) => norm(s.name)));
  const wanted = new Set(user.lookingFor.map(norm));
  return candidates
    .filter((c) => c.id !== user.id && c.skills.length)
    .map((c) => {
      const theirs = c.skills.map((s) => s.name);
      const shared = theirs.filter((n) => mine.has(norm(n)));
      const fresh = theirs.filter((n) => !mine.has(norm(n)));
      const wantedMatches = theirs.filter((n) => wanted.has(norm(n)));
      const union = new Set([...mine, ...theirs.map(norm)]).size || 1;
      const score = mode === 'complementary'
        ? 0.6 * (fresh.length / theirs.length) + 0.4 * (wanted.size ? wantedMatches.length / wanted.size : 0)
        : shared.length / union;
      return {
        id: c.id,
        score: Math.round(score * 10000) / 10000,
        sharedSkills: shared,
        complementarySkills: mode === 'complementary' ? fresh : [],
        wantedMatches,
        reason: mode === 'complementary'
          ? (wantedMatches.length ? `Has ${wantedMatches.slice(0, 3).join(', ')} that you're looking for` : 'Brings skills you don\'t have')
          : (shared.length ? `You both know ${shared.slice(0, 3).join(', ')}` : 'Loosely related skill set')
      };
    })
    .filter((m) => m.score > 0.01)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

const matchStudents = async (user, candidates, mode, limit) => {
  const body = { user: toPayload(user), candidates: candidates.map(toPayload), mode, limit };
  try {
    const data = await post('/match', body);
    return { engine: 'ml', matches: data.matches };
  } catch (err) {
    console.warn(`⚠️  ML service unavailable, using fallback matcher: ${err.message}`);
    return { engine: 'fallback', matches: fallbackMatch(body.user, body.candidates, mode, limit) };
  }
};

const recommendEvents = async (user, events) => {
  const body = {
    user: toPayload(user),
    events: events.map((e) => ({ id: String(e._id), name: e.eventName, type: e.type }))
  };
  try {
    const data = await post('/recommend-events', body);
    return data.events;
  } catch (err) {
    console.warn(`⚠️  ML service unavailable, skipping event recommendations: ${err.message}`);
    return [];
  }
};

module.exports = { matchStudents, recommendEvents, fallbackMatch };
