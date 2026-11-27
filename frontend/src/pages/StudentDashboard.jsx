import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import EventCard from '../components/EventCard';
import './StudentDashboard.css';

const PastEventCard = ({ event }) => {
  const TYPE_ICONS = { Technical: '💻', Cultural: '🎭', Sports: '⚽', Workshop: '🛠️' };

  const first = event.winners?.firstPlace;
  const second = event.winners?.secondPlace;
  const third = event.winners?.thirdPlace;

  // The backend computes each winner's team name for this event.
  const firstTeam = first?.teamName || '';
  const secondTeam = second?.teamName || '';
  const thirdTeam = third?.teamName || '';

  const hasAnyWinner = first || second || third;

  return (
    <div className="event-card past-event-card">
      <div className="event-card-header">
        <span className={`badge badge-${event.type.toLowerCase()}`}>
          {TYPE_ICONS[event.type]} {event.type}
        </span>
        <span className="badge badge-completed">Completed</span>
      </div>

      <h3 className="event-title">{event.eventName}</h3>

      <div className="event-meta" style={{ marginBottom: '16px' }}>
        <div className="meta-item">
          <span className="meta-icon">📅</span>
          <span>
            {new Date(event.date).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })}
          </span>
        </div>
        <div className="meta-item">
          <span className="meta-icon">📍</span>
          <span>{event.location}</span>
        </div>
      </div>

      <div className="winners-section">
        <h4 className="winners-title">🏆 Event Winners</h4>
        {hasAnyWinner ? (
          <div className="podium-list">
            {first && (
              <div className="podium-place first-place">
                <span className="medal-icon">🥇 1st Place</span>
                <div className="winner-details">
                  <span className="winner-name">{first.name}</span>
                  {firstTeam && <span className="winner-team">Team: {firstTeam}</span>}
                </div>
              </div>
            )}
            {second && (
              <div className="podium-place second-place">
                <span className="medal-icon">🥈 2nd Place</span>
                <div className="winner-details">
                  <span className="winner-name">{second.name}</span>
                  {secondTeam && <span className="winner-team">Team: {secondTeam}</span>}
                </div>
              </div>
            )}
            {third && (
              <div className="podium-place third-place">
                <span className="medal-icon">🥉 3rd Place</span>
                <div className="winner-details">
                  <span className="winner-name">{third.name}</span>
                  {thirdTeam && <span className="winner-team">Team: {thirdTeam}</span>}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="no-winners">
            <span className="no-winners-icon">🏅</span>
            <p>Results will be announced soon!</p>
          </div>
        )}
      </div>
    </div>
  );
};

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [myInterests, setMyInterests] = useState([]); // [{eventId, hasTeam}]
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [filter, setFilter] = useState('All');
  const [message, setMessage] = useState('');

  const EVENT_TYPES = ['All', 'Technical', 'Cultural', 'Sports', 'Workshop'];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Load each list independently so one failing request doesn't blank the others.
      const [eventsRes, interestsRes, pastRes] = await Promise.allSettled([
        api.get('/events'),
        api.get('/events/my-interests'),
        api.get('/events/past')
      ]);
      if (eventsRes.status === 'fulfilled') setEvents(eventsRes.value.data);
      else console.error(eventsRes.reason);
      if (interestsRes.status === 'fulfilled') setMyInterests(interestsRes.value.data);
      else console.error(interestsRes.reason);
      if (pastRes.status === 'fulfilled') setPastEvents(pastRes.value.data);
      else console.error(pastRes.reason);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const isInterested = (eventId) =>
    myInterests.some((i) => i.eventId === eventId);

  const getMyInterest = (eventId) =>
    myInterests.find((i) => i.eventId === eventId);

  const handleInterestToggle = async (eventId) => {
    setLoadingId(eventId);
    try {
      const { data } = await api.post(`/events/interest/${eventId}`);
      if (data.interested) {
        setMyInterests((prev) => [...prev, { eventId, hasTeam: false }]);
        showMessage('✅ Marked as interested!');
      } else {
        setMyInterests((prev) => prev.filter((i) => i.eventId !== eventId));
        showMessage('Removed interest.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingId(null);
    }
  };

  // teamName undefined means "keep the saved name" (the backend leaves it unchanged).
  const handleTeamStatusChange = async (eventId, hasTeam, teamName) => {
    try {
      const { data } = await api.post(`/events/team-status/${eventId}`, { hasTeam, teamName });
      teamName = data?.teamName ?? '';
      setMyInterests((prev) =>
        prev.map((i) => i.eventId === eventId ? { ...i, hasTeam, teamName } : i)
      );
      showMessage(
        hasTeam 
          ? `🤝 Team status: Has Team ${teamName ? `(${teamName})` : ''}` 
          : '🔍 Team status: Looking for team'
      );
    } catch (err) {
      console.error(err);
    }
  };

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const currentEventsList = activeTab === 'upcoming' ? events : pastEvents;

  const filteredEvents = filter === 'All'
    ? currentEventsList
    : currentEventsList.filter((e) => e.type === filter);

  const interestedCount = myInterests.length;

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="container" style={{ padding: '32px 24px' }}>

        {/* Welcome Banner */}
        <div className="welcome-banner">
          <div className="welcome-text">
            <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
            <p>Discover events, mark your interest, and find the perfect team.</p>
          </div>
          <div className="welcome-stats">
            <div className="stat-pill">
              <span className="stat-num">{events.length}</span>
              <span className="stat-label">Events</span>
            </div>
            <div className="stat-pill">
              <span className="stat-num">{interestedCount}</span>
              <span className="stat-label">Interested</span>
            </div>
          </div>
        </div>

        {message && <div className="alert alert-success" style={{ marginBottom: 0 }}>{message}</div>}

        {/* Dashboard Tabs */}
        <div className="dashboard-tabs">
          <button
            id="tab-upcoming"
            className={`dashboard-tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => { setActiveTab('upcoming'); setFilter('All'); }}
          >
            📅 Upcoming Events
          </button>
          <button
            id="tab-past"
            className={`dashboard-tab-btn ${activeTab === 'past' ? 'active' : ''}`}
            onClick={() => { setActiveTab('past'); setFilter('All'); }}
          >
            🏆 Completed & Winners
          </button>
        </div>

        {/* Filters */}
        <div className="filter-bar">
          {EVENT_TYPES.map((type) => (
            <button
              key={type}
              id={`filter-${type.toLowerCase()}`}
              className={`filter-btn ${filter === type ? 'active' : ''}`}
              onClick={() => setFilter(type)}
            >
              {type}
            </button>
          ))}
          {activeTab === 'upcoming' && (
            <button
              id="find-teammates-shortcut"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/teammates')}
              style={{ marginLeft: 'auto' }}
            >
              👥 Find Teammates
            </button>
          )}
        </div>

        {/* Events Grid */}
        {loading ? (
          <div className="loading-wrap">
            <div className="spinner" />
            <p style={{ color: 'var(--text-muted)' }}>Loading events...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📭</div>
            <h3>No events found</h3>
            <p>Check back later for {activeTab === 'upcoming' ? 'upcoming' : 'completed'} events.</p>
          </div>
        ) : (
          <div className="events-grid">
            {filteredEvents.map((event) => (
              activeTab === 'upcoming' ? (
                <EventCard
                  key={event._id}
                  event={event}
                  isInterested={isInterested(event._id)}
                  onInterestToggle={handleInterestToggle}
                  onViewTeammates={() => navigate('/teammates', { state: { selectedEvent: event } })}
                  myInterest={getMyInterest(event._id)}
                  onTeamStatusChange={isInterested(event._id) ? handleTeamStatusChange : null}
                  loadingId={loadingId}
                />
              ) : (
                <PastEventCard
                  key={event._id}
                  event={event}
                />
              )
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
