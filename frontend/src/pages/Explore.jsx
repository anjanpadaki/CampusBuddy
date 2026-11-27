import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import './Profile.css';
import './FindTeammates.css';
import './Explore.css';

const RECOMMENDED_THRESHOLD = 0.2;

const safeUrl = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const EventsTab = ({ events, sort, setSort, onToggleInterest, onFindTeam }) => {
  const sorted = useMemo(() => {
    const list = [...events];
    if (sort === 'match') list.sort((a, b) => b.relevance - a.relevance || new Date(a.date) - new Date(b.date));
    return list;
  }, [events, sort]);

  if (events.length === 0) {
    return (
      <div className="empty-state">
        <div className="icon">📭</div>
        <h3>No upcoming events</h3>
        <p>Check back soon. New events are added by the admins.</p>
      </div>
    );
  }

  return (
    <>
      <div className="explore-toolbar">
        <span className="toolbar-label">Sort by</span>
        <div className="segmented">
          <button className={sort === 'match' ? 'active' : ''} onClick={() => setSort('match')}>✨ Best match</button>
          <button className={sort === 'date' ? 'active' : ''} onClick={() => setSort('date')}>📅 Soonest</button>
        </div>
      </div>
      <div className="events-grid">
        {sorted.map((e) => (
          <div key={e._id} className={`card explore-event ${e.relevance >= RECOMMENDED_THRESHOLD ? 'recommended' : ''}`}>
            <div className="ee-top">
              <span className={`badge badge-${e.type.toLowerCase()}`}>{e.type}</span>
              {e.relevance >= RECOMMENDED_THRESHOLD && (
                <span className="rec-badge">✨ {Math.round(e.relevance * 100)}% match</span>
              )}
            </div>
            <h3 className="ee-name">{e.eventName}</h3>
            <div className="ee-meta">📅 {formatDate(e.date)}</div>
            <div className="ee-meta">📍 {e.location}</div>
            <div className="ee-meta">👥 {e.interestedCount} interested</div>
            {e.matchedCategories.length > 0 && (
              <div className="chip-row" style={{ marginTop: 10 }}>
                {e.matchedCategories.map((c) => <span key={c} className="chip">Fits your {c}</span>)}
              </div>
            )}
            <div className="ee-actions">
              <button
                className={`btn btn-sm ${e.isInterested ? 'btn-success' : 'btn-outline'}`}
                onClick={() => onToggleInterest(e._id)}
              >
                {e.isInterested ? '✓ Interested' : '☆ Interested'}
              </button>
              <button className="btn btn-sm btn-secondary" onClick={() => onFindTeam(e._id)}>
                🤝 Find teammates
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

const StudentCard = ({ m, mode }) => {
  const pct = Math.round(m.score * 100);
  const highlight = new Set([...(mode === 'complementary' ? m.complementarySkills : m.sharedSkills), ...m.wantedMatches]);
  const github = safeUrl(m.github);
  const linkedin = safeUrl(m.linkedin);
  return (
    <div className="card student-card">
      <div className="sc-head">
        <div className="tm-avatar">{m.name.charAt(0).toUpperCase()}</div>
        <div className="sc-id">
          <Link to={`/students/${m.id}`} className="sc-name">{m.name}</Link>
          <div className="sc-sub">
            {[m.department, m.year && `Year ${m.year}`].filter(Boolean).join(' · ') || 'Student'}
          </div>
        </div>
        {m.hasTeam !== undefined && (
          <span className={`status-badge ${m.hasTeam ? 'has-team' : 'looking'}`}>
            {m.hasTeam ? '🤝 Has team' : '🔍 Looking'}
          </span>
        )}
      </div>

      <div className="sc-score">
        <div className="sc-bar"><div className={`sc-fill ${mode}`} style={{ width: `${Math.max(pct, 4)}%` }} /></div>
        <span className="sc-pct">{pct}%</span>
      </div>
      <p className="sc-reason">💡 {m.reason}</p>
      {m.bio && <p className="sc-bio">{m.bio}</p>}

      <div className="chip-row">
        {m.skills.map((s) => (
          <span key={s.name} className={`chip ${highlight.has(s.name) ? (mode === 'complementary' ? 'chip-wanted' : 'chip-shared') : 'chip-plain'}`}
            title={s.level}>
            {s.name}
          </span>
        ))}
      </div>

      <div className="sc-links">
        <Link to={`/students/${m.id}`} className="sc-view">View profile →</Link>
        <a href={`mailto:${m.email}`}>📧 {m.email}</a>
        {github && <a href={github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
        {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}
      </div>
    </div>
  );
};

const PeopleTab = ({ events, mode, setMode, eventId, setEventId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api.get('/explore/students', { params: { mode, eventId: eventId || undefined, limit: 24 } })
      .then(({ data }) => { if (!cancelled) setData(data); })
      .catch(() => { if (!cancelled) setError('Could not load matches. Please try again.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [mode, eventId]);

  return (
    <>
      <div className="explore-toolbar">
        <div className="segmented">
          <button className={mode === 'similar' ? 'active' : ''} onClick={() => setMode('similar')}>🧬 Similar skills</button>
          <button className={mode === 'complementary' ? 'active' : ''} onClick={() => setMode('complementary')}>🧩 Complementary skills</button>
        </div>
        <select className="explore-select" value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="Filter by event">
          <option value="">All students</option>
          {events.map((e) => <option key={e._id} value={e._id}>Interested in: {e.eventName}</option>)}
        </select>
      </div>

      <p className="mode-hint">
        {mode === 'similar'
          ? 'Students whose skills overlap with yours. Great for study groups and learning together.'
          : 'Students strong in areas where you are lighter, and who have the skills you are looking for. Great for building a balanced team.'}
        {data?.engine === 'ml' && <span className="engine-tag">Ranked by CampusBuddy ML</span>}
        {data?.engine === 'fallback' && <span className="engine-tag offline">Basic matching (ML service offline)</span>}
      </p>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /><p style={{ color: 'var(--text-muted)' }}>Finding your matches…</p></div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : data?.needsProfile ? (
        <div className="empty-state">
          <div className="icon">🧑‍💻</div>
          <h3>Add your skills first</h3>
          <p>We need to know what you're good at to find similar and complementary students.</p>
          <Link to="/profile" className="btn btn-primary" style={{ marginTop: 16 }}>Complete my profile</Link>
        </div>
      ) : data?.matches.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🫣</div>
          <h3>No matches yet</h3>
          <p>{eventId ? 'No interested students with skills listed for this event yet.' : 'Not enough students have added skills yet. Check back soon!'}</p>
        </div>
      ) : (
        <div className="students-grid">
          {data.matches.map((m) => <StudentCard key={m.id} m={m} mode={mode} />)}
        </div>
      )}
    </>
  );
};

const Explore = () => {
  const [tab, setTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('match');
  const [mode, setMode] = useState('complementary');
  const [eventId, setEventId] = useState('');

  const fetchEvents = useCallback(async () => {
    try {
      const { data } = await api.get('/explore/events');
      setEvents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const toggleInterest = async (id) => {
    try {
      const { data } = await api.post(`/events/interest/${id}`);
      setEvents((list) => list.map((e) => (e._id === id
        ? { ...e, isInterested: data.interested, interestedCount: e.interestedCount + (data.interested ? 1 : -1) }
        : e)));
    } catch (err) {
      console.error(err);
    }
  };

  const findTeam = (id) => {
    setEventId(id);
    setMode('complementary');
    setTab('people');
  };

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="container" style={{ padding: '32px 24px' }}>
        <div className="page-header">
          <h1>Explore 🧭</h1>
          <p>Discover events that fit your skills and find students to team up with.</p>
        </div>

        <div className="explore-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'events'} className={tab === 'events' ? 'active' : ''} onClick={() => setTab('events')}>
            🎉 Upcoming Events
          </button>
          <button role="tab" aria-selected={tab === 'people'} className={tab === 'people' ? 'active' : ''} onClick={() => setTab('people')}>
            👥 Find Students
          </button>
        </div>

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /></div>
        ) : tab === 'events' ? (
          <EventsTab events={events} sort={sort} setSort={setSort} onToggleInterest={toggleInterest} onFindTeam={findTeam} />
        ) : (
          <PeopleTab events={events} mode={mode} setMode={setMode} eventId={eventId} setEventId={setEventId} />
        )}
      </div>
    </div>
  );
};

export default Explore;
