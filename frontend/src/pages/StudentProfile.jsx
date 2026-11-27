import { useState, useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import './Profile.css';

const LEVEL_LABEL = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const safeUrl = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

// Read-only view of another student's profile.
const StudentProfile = () => {
  const { userId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [mySkills, setMySkills] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([api.get(`/profile/${userId}`), api.get('/profile/me')])
      .then(([theirs, mine]) => {
        if (cancelled) return;
        setStudent(theirs.data);
        setMySkills(new Set((mine.data.profile?.skills || []).map((s) => s.name.toLowerCase())));
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.status === 404 ? 'Student not found.' : 'Could not load this profile.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId]);

  if (user?.id === userId) return <Navigate to="/profile" replace />;

  const p = student?.profile || {};
  const github = safeUrl(p.github);
  const linkedin = safeUrl(p.linkedin);
  const skills = p.skills || [];

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="container" style={{ padding: '32px 24px' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 20 }}>
          ← Back
        </button>

        {loading ? (
          <div className="loading-wrap"><div className="spinner" /></div>
        ) : error ? (
          <div className="empty-state">
            <div className="icon">🫥</div>
            <h3>{error}</h3>
          </div>
        ) : (
          <div className="profile-layout">
            <section className="card profile-card">
              <div className="profile-identity">
                <div className="profile-avatar">{student.name.charAt(0).toUpperCase()}</div>
                <div>
                  <div className="profile-name">{student.name}</div>
                  <div className="profile-email">
                    {[p.department, p.year && `Year ${p.year}`].filter(Boolean).join(' · ') || 'Student'}
                  </div>
                </div>
              </div>

              <h2 className="section-title">About</h2>
              <p className="profile-bio">{p.bio || <span className="muted-hint">No bio added yet.</span>}</p>

              <div className="profile-contact">
                <a href={`mailto:${student.email}`}>📧 {student.email}</a>
                {github && <a href={github} target="_blank" rel="noopener noreferrer">🐙 GitHub ↗</a>}
                {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer">💼 LinkedIn ↗</a>}
              </div>
            </section>

            <section className="profile-side">
              <div className="card profile-card">
                <h2 className="section-title">⚡ Skills <span className="count">{skills.length}</span></h2>
                {skills.length === 0 ? (
                  <p className="muted-hint">This student hasn't added any skills yet.</p>
                ) : (
                  <ul className="skill-list">
                    {skills.map((s) => (
                      <li key={s.name} className={`skill-item level-${s.level}`}>
                        <span className="skill-name">{s.name}</span>
                        {mySkills.has(s.name.toLowerCase()) && <span className="chip chip-shared">You both know</span>}
                        <span className="skill-level">{LEVEL_LABEL[s.level] || s.level}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card profile-card">
                <h2 className="section-title">🔍 Looking for in teammates</h2>
                {(p.lookingFor || []).length === 0 ? (
                  <p className="muted-hint">Not specified.</p>
                ) : (
                  <div className="chip-row">
                    {p.lookingFor.map((w) => (
                      <span key={w} className={`chip ${mySkills.has(w.toLowerCase()) ? 'chip-wanted' : ''}`}
                        title={mySkills.has(w.toLowerCase()) ? 'You have this skill' : undefined}>
                        {mySkills.has(w.toLowerCase()) && '✓ '}{w}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentProfile;
