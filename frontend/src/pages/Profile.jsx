import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import { SKILL_SUGGESTIONS, SKILL_LEVELS } from '../data/skills';
import './Profile.css';

const EMPTY = { bio: '', department: '', year: '', skills: [], lookingFor: [], github: '', linkedin: '' };

const Profile = () => {
  const [form, setForm] = useState(EMPTY);
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState('intermediate');
  const [wanted, setWanted] = useState('');

  useEffect(() => {
    api.get('/profile/me')
      .then(({ data }) => {
        setAccount({ name: data.name, email: data.email });
        const p = data.profile || {};
        setForm({
          bio: p.bio || '',
          department: p.department || '',
          year: p.year || '',
          skills: p.skills || [],
          lookingFor: p.lookingFor || [],
          github: p.github || '',
          linkedin: p.linkedin || ''
        });
      })
      .catch(() => setAlert({ type: 'error', text: 'Could not load your profile.' }))
      .finally(() => setLoading(false));
  }, []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const addSkill = (e) => {
    e.preventDefault();
    const name = skillName.trim();
    if (!name) return;
    if (form.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      setAlert({ type: 'error', text: `"${name}" is already in your skills.` });
      return;
    }
    setForm({ ...form, skills: [...form.skills, { name, level: skillLevel }] });
    setSkillName('');
    setAlert(null);
  };

  const setLevel = (name, level) =>
    setForm({ ...form, skills: form.skills.map((s) => (s.name === name ? { ...s, level } : s)) });

  const removeSkill = (name) => setForm({ ...form, skills: form.skills.filter((s) => s.name !== name) });

  const addWanted = (e) => {
    e.preventDefault();
    const name = wanted.trim();
    if (!name || form.lookingFor.some((w) => w.toLowerCase() === name.toLowerCase())) return;
    setForm({ ...form, lookingFor: [...form.lookingFor, name] });
    setWanted('');
  };

  const removeWanted = (name) => setForm({ ...form, lookingFor: form.lookingFor.filter((w) => w !== name) });

  const save = async () => {
    setSaving(true);
    setAlert(null);
    try {
      await api.put('/profile/me', { ...form, year: form.year ? Number(form.year) : null });
      setAlert({ type: 'success', text: 'Profile saved! Your Explore matches are now up to date.' });
    } catch (err) {
      const errors = err.response?.data?.errors;
      setAlert({
        type: 'error',
        text: errors ? errors.map((x) => x.msg).join(' · ') : err.response?.data?.message || 'Could not save profile.'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <Navbar />
        <div className="loading-wrap"><div className="spinner" /></div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="container" style={{ padding: '32px 24px' }}>
        <div className="page-header profile-header">
          <div>
            <h1>My Profile 🧑‍💻</h1>
            <p>Add your skills so CampusBuddy can match you with the right teammates and events.</p>
          </div>
          <button className="btn btn-primary" onClick={save} disabled={saving} id="save-profile-btn">
            {saving ? 'Saving…' : '💾 Save Profile'}
          </button>
        </div>

        {alert && <div className={`alert alert-${alert.type}`}>{alert.text}</div>}

        <div className="profile-layout">
          {/* About */}
          <section className="card profile-card">
            <div className="profile-identity">
              <div className="profile-avatar">{account?.name?.charAt(0).toUpperCase()}</div>
              <div>
                <div className="profile-name">{account?.name}</div>
                <div className="profile-email">{account?.email}</div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="bio">Bio</label>
              <textarea id="bio" rows={4} maxLength={500} value={form.bio} onChange={update('bio')}
                placeholder="What do you like building? What are you hoping to work on?" />
            </div>
            <div className="profile-row">
              <div className="form-group">
                <label htmlFor="department">Department</label>
                <input id="department" maxLength={80} value={form.department} onChange={update('department')} placeholder="e.g. CSE" />
              </div>
              <div className="form-group">
                <label htmlFor="year">Year</label>
                <select id="year" value={form.year} onChange={update('year')}>
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>Year {y}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="github">GitHub URL</label>
              <input id="github" type="url" value={form.github} onChange={update('github')} placeholder="https://github.com/username" />
            </div>
            <div className="form-group">
              <label htmlFor="linkedin">LinkedIn URL</label>
              <input id="linkedin" type="url" value={form.linkedin} onChange={update('linkedin')} placeholder="https://linkedin.com/in/username" />
            </div>
          </section>

          {/* Skills */}
          <section className="profile-side">
            <div className="card profile-card">
              <h2 className="section-title">⚡ My Skills <span className="count">{form.skills.length}/30</span></h2>
              <form className="skill-add" onSubmit={addSkill}>
                <input list="skill-suggestions" value={skillName} onChange={(e) => setSkillName(e.target.value)}
                  placeholder="Add a skill, e.g. React" maxLength={60} id="skill-input" aria-label="Skill name" />
                <select value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} aria-label="Skill level">
                  {SKILL_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
                <button type="submit" className="btn btn-outline btn-sm" disabled={form.skills.length >= 30}>Add</button>
              </form>
              <datalist id="skill-suggestions">
                {SKILL_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
              </datalist>

              {form.skills.length === 0 ? (
                <p className="muted-hint">No skills yet. Add a few so we can find your matches.</p>
              ) : (
                <ul className="skill-list">
                  {form.skills.map((s) => (
                    <li key={s.name} className={`skill-item level-${s.level}`}>
                      <span className="skill-name">{s.name}</span>
                      <select value={s.level} onChange={(e) => setLevel(s.name, e.target.value)} aria-label={`${s.name} level`}>
                        {SKILL_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                      </select>
                      <button className="chip-remove" onClick={() => removeSkill(s.name)} aria-label={`Remove ${s.name}`}>×</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card profile-card">
              <h2 className="section-title">🔍 Looking for in teammates</h2>
              <p className="muted-hint" style={{ marginTop: 0 }}>
                Skills you'd like teammates to have. These boost complementary matches on <Link to="/explore">Explore</Link>.
              </p>
              <form className="skill-add" onSubmit={addWanted}>
                <input list="skill-suggestions" value={wanted} onChange={(e) => setWanted(e.target.value)}
                  placeholder="e.g. UI/UX Design" maxLength={60} aria-label="Skill you're looking for" />
                <button type="submit" className="btn btn-outline btn-sm" disabled={form.lookingFor.length >= 15}>Add</button>
              </form>
              <div className="chip-row">
                {form.lookingFor.map((w) => (
                  <span key={w} className="chip chip-wanted">
                    {w}
                    <button className="chip-remove" onClick={() => removeWanted(w)} aria-label={`Remove ${w}`}>×</button>
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Profile;
