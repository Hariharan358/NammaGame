import React, { useState } from 'react';
import { api } from '../api';
import Charts from '../components/Charts';

export default function AdminView({
  tournaments = [],
  teams = [],
  players = [],
  users = [],
  matches = [],
  onRefreshGlobalState
}) {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'create' | 'scoring' | 'checkin' | 'organizers'
  const [selectedTour, setSelectedTour] = useState(null);
  const [scoringMatch, setScoringMatch] = useState(null);

  // Form states for creating tournament
  const [name, setName] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [format, setFormat] = useState('knockout');
  const [teamLimit, setTeamLimit] = useState(8);
  const [fee, setFee] = useState(100);
  const [startDate, setStartDate] = useState('');
  const [posterFile, setPosterFile] = useState(null);
  const [posterPreview, setPosterPreview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Scorer states
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [matchStatus, setMatchStatus] = useState('live');

  // QR Checkin state
  const [qrInput, setQrInput] = useState('');
  const [checkinMessage, setCheckinMessage] = useState({ text: '', type: '' });

  // Filter pending tournaments & approved tournaments
  const pendingTournaments = tournaments.filter(t => !t.approved);
  const approvedTournaments = tournaments.filter(t => t.approved);
  const organizerUsers = users.filter(u => u.role === 'organizer');

  // Analytics helper
  const getAnalyticsData = () => {
    const sportsCount = { Cricket: 0, Kabaddi: 0, Volleyball: 0, Football: 0 };
    approvedTournaments.forEach(t => {
      if (sportsCount[t.sport] !== undefined) {
        sportsCount[t.sport] += 1;
      }
    });

    const monthlyRegistrations = [
      { month: 'Jan', count: Math.floor(players.length * 0.15) || 10 },
      { month: 'Feb', count: Math.floor(players.length * 0.30) || 20 },
      { month: 'Mar', count: Math.floor(players.length * 0.50) || 35 },
      { month: 'Apr', count: Math.floor(players.length * 0.70) || 55 },
      { month: 'May', count: Math.floor(players.length * 0.90) || 75 },
      { month: 'Jun', count: players.length || 95 }
    ];

    return { sportsCount, monthlyRegistrations };
  };

  const analyticsData = getAnalyticsData();

  // Create Event / Tournament handler
  const handleCreateTournament = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('sport', sport);
      formData.append('format', format);
      formData.append('teamLimit', teamLimit);
      formData.append('registrationFee', fee);
      formData.append('startDate', startDate);
      formData.append('organizerId', 'u_admin');
      if (posterFile) {
        formData.append('poster', posterFile);
      }

      await api.createTournament(formData);

      setName('');
      setStartDate('');
      setPosterFile(null);
      setPosterPreview('');
      setActiveTab('scoring'); // Redirect to scoring/management
      if (onRefreshGlobalState) onRefreshGlobalState();
      alert('🏆 Event Posted & Published successfully!');
    } catch (err) {
      setFormError(err.message || 'Failed to post event');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate Fixtures
  const handleGenerateFixtures = async (tourId) => {
    try {
      await api.generateFixtures(tourId);
      if (onRefreshGlobalState) onRefreshGlobalState();
      alert('Fixtures and match brackets scaffolded successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to generate fixtures: ' + err.message);
    }
  };

  const handleSelectScoringMatch = (match) => {
    setScoringMatch(match);
    setScoreA(match.teamA.score);
    setScoreB(match.teamB.score);
    setMatchStatus(match.status);
  };

  // Update Score
  const handleUpdateScore = async (e) => {
    e.preventDefault();
    try {
      const time = new Date().toLocaleTimeString().slice(0, 5);
      const isCompleted = matchStatus === 'completed';
      
      const scoreData = {
        teamAScore: parseInt(scoreA),
        teamBScore: parseInt(scoreB),
        status: matchStatus,
        events: [
          ...(scoringMatch.events || []),
          { time, message: `Scores updated by admin: ${scoringMatch.teamA.name} ${scoreA} - ${scoreB} ${scoringMatch.teamB.name}` }
        ]
      };

      if (isCompleted) {
        let winnerId = 'draw';
        if (parseInt(scoreA) > parseInt(scoreB)) winnerId = scoringMatch.teamA.id;
        else if (parseInt(scoreB) > parseInt(scoreA)) winnerId = scoringMatch.teamB.id;

        await api.updateMatchScore(scoringMatch._id, scoreData);
        await api.endMatch(scoringMatch._id, winnerId);
      } else {
        await api.updateMatchScore(scoringMatch._id, scoreData);
      }

      setScoringMatch(null);
      if (onRefreshGlobalState) onRefreshGlobalState();
      alert('Score updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to update score');
    }
  };

  const adjustScore = (team, amount) => {
    if (team === 'A') {
      setScoreA(prev => Math.max(0, prev + amount));
    } else {
      setScoreB(prev => Math.max(0, prev + amount));
    }
  };

  // QR Checkin handler
  const handleQrCheckin = async (e) => {
    e.preventDefault();
    setCheckinMessage({ text: '', type: '' });
    if (!qrInput) return;

    try {
      const result = await api.checkInPlayer(qrInput);
      setCheckinMessage({ text: `Success! Checked in player ${result.player.name}.`, type: 'success' });
      setQrInput('');
      if (onRefreshGlobalState) onRefreshGlobalState();
    } catch (err) {
      setCheckinMessage({ text: err.message || 'Check-in failed', type: 'error' });
    }
  };

  const handleApproveTournament = async (tourId) => {
    try {
      await api.approveTournament(tourId);
      if (onRefreshGlobalState) onRefreshGlobalState();
      alert('Tournament approved and published successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to approve tournament');
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      
      {/* Sub tabs navigation */}
      <div className="flex gap-2 border-b border-slate-900 pb-2">
        {[
          { id: 'dashboard', label: 'Analytics Dashboard', icon: '📊' },
          { id: 'create', label: 'Post New Event', icon: '🏆' },
          { id: 'scoring', label: 'Schedules & Scoring', icon: '🏏' },
          { id: 'checkin', label: 'Venue Check-in', icon: '📱' },
          { id: 'organizers', label: 'Registered Organizers', icon: '👥' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setSelectedTour(null);
              setScoringMatch(null);
            }}
            className={`px-5 py-3 rounded-xl text-xs font-bold transition-all duration-200 active:scale-95 border flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold shadow-md shadow-amber-500/5'
                : 'bg-slate-950/40 border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. Analytics Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: 'Total Tournaments', value: tournaments.length, icon: '🏆', color: 'text-amber-500 border-amber-500/20' },
              { label: 'Registered Organizers', value: organizerUsers.length, icon: '👥', color: 'text-emerald-500 border-emerald-500/20' },
              { label: 'Registered Players', value: players.length, icon: '🏃‍♂️', color: 'text-indigo-400 border-indigo-500/20' },
              { label: 'Platform Teams', value: teams.length, icon: '🛡️', color: 'text-cyan-400 border-cyan-500/20' }
            ].map((item, idx) => (
              <div key={idx} className={`glass-panel border ${item.color.split(' ')[1]} rounded-3xl p-5 flex items-center justify-between`}>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">{item.label}</span>
                  <span className={`text-2xl font-extrabold font-mono mt-1 ${item.color.split(' ')[0]}`}>{item.value}</span>
                </div>
                <span className="text-2xl bg-slate-950/30 p-2 rounded-xl border border-slate-900">{item.icon}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="font-extrabold text-sm text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2">
              Platform Metrics & Growth
            </h3>
            <div className="glass-panel border border-slate-900 rounded-3xl p-5 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
              <Charts data={analyticsData} />
            </div>
          </div>
        </div>
      )}

      {/* 2. Post New Event (Host Tournament) */}
      {activeTab === 'create' && (
        <div className="glass-panel border border-slate-800 rounded-3xl p-6 max-w-2xl mx-auto w-full bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
          <h3 className="font-extrabold text-base text-slate-200 mb-6 flex items-center gap-2 border-b border-slate-900 pb-3">
            <span>🏆 Host New Panchayat Sports Event</span>
          </h3>

          <form onSubmit={handleCreateTournament} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Tournament Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Dangal Panchayat Championship 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Sport Type</label>
                <select
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="Cricket">Cricket</option>
                  <option value="Kabaddi">Kabaddi</option>
                  <option value="Volleyball">Volleyball</option>
                  <option value="Football">Football</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Tournament Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="knockout">Knockout format (Bracket)</option>
                  <option value="league">League format (Round Robin)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Max Teams Limit</label>
                <input
                  type="number"
                  required
                  min="2"
                  max="16"
                  value={teamLimit}
                  onChange={(e) => setTeamLimit(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Entry Fee (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Start Date</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-300 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 text-left">
              <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Tournament Poster / Banner (Optional)</label>
              <div className="flex items-center gap-4">
                <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-amber-500/50 rounded-2xl p-6 cursor-pointer bg-slate-955/40 transition-colors group">
                  <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">🖼️</span>
                  <span className="text-xs text-slate-400 font-medium">Click to upload poster image</span>
                  <span className="text-[10px] text-slate-600 mt-1 font-mono">PNG, JPG, JPEG, WEBP up to 5MB</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        setPosterFile(file);
                        setPosterPreview(URL.createObjectURL(file));
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {posterPreview && (
                  <div className="w-24 h-24 rounded-2xl border border-slate-800 overflow-hidden relative group shrink-0">
                    <img src={posterPreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setPosterFile(null); setPosterPreview(''); }}
                      className="absolute inset-0 bg-black/60 flex items-center justify-center text-[10px] text-red-400 opacity-0 group-hover:opacity-100 transition-opacity font-bold animate-in fade-in"
                    >
                      Remove ✕
                    </button>
                  </div>
                )}
              </div>
            </div>

            {formError && <p className="text-red-400 text-xs font-semibold">{formError}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold py-3 rounded-xl transition-all duration-200 text-xs active:scale-95 mt-2"
            >
              {isSubmitting ? 'Publishing Event...' : '📢 Host & Publish Tournament'}
            </button>
          </form>
        </div>
      )}

      {/* 3. Schedules & Scoring */}
      {activeTab === 'scoring' && !selectedTour && !scoringMatch && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tournaments.map(tour => {
            const tourTeams = teams.filter(t => t.tournaments && t.tournaments.includes(tour._id));
            const registeredCount = tourTeams.length;
            
            const statusBadge = {
              registration_open: { text: 'Open', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
              active: { text: 'Ongoing', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse' },
              completed: { text: 'Finished', color: 'bg-slate-850 text-slate-400' }
            }[tour.status] || { text: 'Draft', color: 'bg-slate-800 text-slate-400' };

            return (
              <div key={tour._id} className="glass-panel rounded-3xl border border-slate-850 p-5 flex flex-col justify-between bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-200 leading-snug">{tour.name}</h4>
                      <span className={`sport-tag sport-tag-${tour.sport.toLowerCase()} mt-2.5 inline-block`}>
                        {tour.sport}
                      </span>
                    </div>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${statusBadge.color}`}>
                      {statusBadge.text}
                    </span>
                  </div>

                  {!tour.approved && (
                    <p className="text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded px-2.5 py-1 mt-2.5 mb-3 font-semibold">
                      ⚠️ Pending administrator approval before showing on public landing.
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3.5 text-xs text-slate-400 mt-4 bg-slate-950/40 p-4 rounded-2xl border border-slate-900">
                    <div>Format: <strong className="text-slate-300 capitalize font-semibold">{tour.format}</strong></div>
                    <div>Registered Teams: <strong className="text-slate-300 font-mono font-semibold">{registeredCount} / {tour.teamLimit}</strong></div>
                    <div>Date: <strong className="text-slate-300 font-semibold">{tour.startDate}</strong></div>
                    <div>Entry Fee: <strong className="text-slate-300 font-mono font-semibold">₹{tour.registrationFee}</strong></div>
                  </div>
                </div>

                <div className="mt-5 flex gap-2.5 justify-end">
                  <button
                    onClick={() => setSelectedTour(tour)}
                    className="bg-slate-900 border border-slate-850 hover:border-slate-800 text-slate-300 font-bold py-2 px-4 rounded-xl text-xs transition-colors"
                  >
                    Manage Matches
                  </button>
                  {tour.status === 'registration_open' && tour.approved && registeredCount >= 2 && (
                    <button
                      onClick={() => handleGenerateFixtures(tour._id)}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-colors active:scale-95 animate-pulse"
                    >
                      Generate Brackets
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3b. Selected Tournament Manage Console */}
      {selectedTour && (
        <div className="glass-panel border border-slate-800 rounded-3xl p-6 animate-in fade-in duration-200 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
          <div className="flex justify-between items-center mb-6 border-b border-slate-900 pb-4">
            <div>
              <button onClick={() => setSelectedTour(null)} className="text-amber-500 hover:underline text-xs flex items-center gap-1 font-bold">
                ← Back to List
              </button>
              <h3 className="font-extrabold text-base text-slate-200 mt-2">{selectedTour.name} Console</h3>
            </div>
            <span className={`sport-tag sport-tag-${selectedTour.sport.toLowerCase()}`}>{selectedTour.sport}</span>
          </div>

          {selectedTour.status === 'active' || selectedTour.status === 'completed' ? (
            <div className="flex flex-col gap-4">
              <h4 className="font-bold text-xs text-slate-400 tracking-wider uppercase border-b border-slate-900 pb-2.5">
                Scoring Matches
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matches.filter(m => m.tournamentId === selectedTour._id).map(match => (
                  <div key={match._id} className="border border-slate-900 p-4.5 rounded-2xl bg-[#060a12]/30 flex flex-col justify-between gap-4">
                    <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
                      <span>Round {match.round}</span>
                      <span className={`uppercase font-bold ${match.status === 'live' ? 'text-red-400 animate-pulse' : 'text-slate-500'}`}>
                        {match.status}
                      </span>
                    </div>

                    <div className="flex justify-between items-center px-2">
                      <div className="text-center flex-1">
                        <span className="text-xs font-bold text-slate-200 block truncate">{match.teamA.name}</span>
                        <span className="text-xl font-extrabold font-mono text-slate-400 block mt-1.5">{match.teamA.score}</span>
                      </div>
                      <span className="text-slate-700 font-black text-xs italic px-3 select-none">VS</span>
                      <div className="text-center flex-1">
                        <span className="text-xs font-bold text-slate-200 block truncate">{match.teamB.name}</span>
                        <span className="text-xl font-extrabold font-mono text-slate-400 block mt-1.5">{match.teamB.score}</span>
                      </div>
                    </div>

                    {match.status !== 'completed' && match.teamB.id !== 'bye' && (
                      <button
                        onClick={() => handleSelectScoringMatch(match)}
                        className="w-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-bold py-2 rounded-xl text-[10px] tracking-wide transition-colors"
                      >
                        Enter Scoreboard Console
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs border border-dashed border-slate-850 rounded-2xl">
              This tournament is not active yet. Back up and click "Generate Brackets" to kick it off.
            </div>
          )}
        </div>
      )}

      {/* Scorer overlay panel */}
      {scoringMatch && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl border border-slate-700/50 overflow-hidden shadow-2xl p-6 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
            <h3 className="font-extrabold text-base text-slate-200 mb-6 flex justify-between items-center border-b border-slate-900 pb-3">
              <span>Scoring Panel: {scoringMatch.teamA.name} vs {scoringMatch.teamB.name}</span>
              <button 
                onClick={() => setScoringMatch(null)} 
                className="text-slate-400 text-xs hover:text-white border border-slate-850 px-2 py-1 rounded-lg"
              >
                Close
              </button>
            </h3>

            <form onSubmit={handleUpdateScore} className="flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-4 bg-slate-950/40 p-5 border border-slate-900 rounded-2xl text-center">
                <div className="flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-slate-300 truncate w-full">{scoringMatch.teamA.name}</span>
                  <span className="text-4xl font-extrabold font-mono text-amber-400">{scoreA}</span>
                  <div className="flex gap-1.5 mt-2.5">
                    <button type="button" onClick={() => adjustScore('A', -1)} className="bg-slate-900 border border-slate-850 hover:border-slate-800 text-slate-400 px-2.5 py-1 text-xs rounded-lg font-bold">-1</button>
                    <button type="button" onClick={() => adjustScore('A', 1)} className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 text-xs rounded-lg font-bold">+1</button>
                    {scoringMatch.sport === 'Kabaddi' && (
                      <button type="button" onClick={() => adjustScore('A', 2)} className="bg-amber-500 text-slate-950 px-3 py-1 text-[10px] font-bold rounded-lg shadow-md">Raid+2</button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-slate-300 truncate w-full">{scoringMatch.teamB.name}</span>
                  <span className="text-4xl font-extrabold font-mono text-amber-400">{scoreB}</span>
                  <div className="flex gap-1.5 mt-2.5">
                    <button type="button" onClick={() => adjustScore('B', -1)} className="bg-slate-900 border border-slate-850 hover:border-slate-800 text-slate-400 px-2.5 py-1 text-xs rounded-lg font-bold">-1</button>
                    <button type="button" onClick={() => adjustScore('B', 1)} className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 text-xs rounded-lg font-bold">+1</button>
                    {scoringMatch.sport === 'Kabaddi' && (
                      <button type="button" onClick={() => adjustScore('B', 2)} className="bg-amber-500 text-slate-950 px-3 py-1 text-[10px] font-bold rounded-lg shadow-md">Raid+2</button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Match Status</label>
                  <select
                    value={matchStatus}
                    onChange={(e) => setMatchStatus(e.target.value)}
                    className="bg-[#0c0f18] border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="live">Live</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 rounded-xl transition-all duration-200 text-xs active:scale-95 shadow-md shadow-amber-500/10"
              >
                Submit Score Update
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 4. Venue QR Check-in Desk */}
      {activeTab === 'checkin' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 glass-panel border border-slate-800 rounded-3xl p-6 flex flex-col items-center text-center justify-center bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
            <span className="text-4xl mb-4 bg-slate-950/40 p-3.5 rounded-2xl border border-slate-900">📱</span>
            <h4 className="font-extrabold text-slate-200 text-base mb-2">QR Code Check-in</h4>
            <p className="text-slate-400 text-[10px] mb-6 max-w-[190px] leading-relaxed">
              Type in or click a player to load their verification code, verifying their venue check-in.
            </p>

            <form onSubmit={handleQrCheckin} className="w-full flex flex-col gap-4">
              <input
                type="text"
                required
                placeholder="e.g. KHEL-QR-RAHUL-102"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-855 rounded-xl py-2.5 px-4 text-center text-xs font-mono text-slate-200 focus:outline-none"
              />
              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition-colors"
              >
                Verify Code
              </button>
            </form>

            {checkinMessage.text && (
              <div className={`mt-4 px-3 py-2 rounded-xl text-xs border w-full font-semibold ${
                checkinMessage.type === 'success' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-red-500/10 text-red-400 border-red-500/20'
              }`}>
                {checkinMessage.text}
              </div>
            )}
          </div>

          <div className="md:col-span-2 glass-panel border border-slate-800 rounded-3xl p-6 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
            <h4 className="font-extrabold text-sm text-slate-300 mb-4 uppercase tracking-widest border-b border-slate-900 pb-2">
              Registered Players List
            </h4>
            <p className="text-slate-500 text-[10px] mb-4">
              List of player credentials on NammaOoruGame. Click "Copy Code" on any player to simulate verification.
            </p>

            <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-2">
              {players.map(player => (
                <div key={player._id} className="flex items-center justify-between bg-slate-950/40 border border-slate-900/60 p-3 rounded-xl hover:border-slate-800 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className={`w-2.5 h-2.5 rounded-full ${player.checkedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`} />
                    <div className="text-left">
                      <span className="text-xs font-bold text-slate-200 block">{player.name}</span>
                      <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{player.qrString}</span>
                    </div>
                  </div>
                  {!player.checkedIn ? (
                    <button
                      onClick={() => setQrInput(player.qrString)}
                      className="bg-slate-900 border border-slate-850 hover:border-slate-800 text-slate-300 px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold transition-all duration-150"
                    >
                      Copy Code
                    </button>
                  ) : (
                    <span className="text-[10px] text-emerald-400 font-extrabold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Verified Check-in ✅</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. Registered Organizers Directory */}
      {activeTab === 'organizers' && (
        <div className="max-w-4xl mx-auto w-full text-left">
          <div className="glass-panel border border-slate-800 rounded-3xl p-6 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
            <h4 className="font-extrabold text-sm text-slate-200 mb-4 flex items-center gap-2 border-b border-slate-900 pb-2">
              👥 Registered Organizers Directory
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
              {organizerUsers.length > 0 ? (
                organizerUsers.map(org => (
                  <div key={org._id} className="flex items-center justify-between bg-slate-950/40 border border-slate-900/60 p-4 rounded-2xl hover:border-slate-850 transition-colors">
                    <div className="flex items-center gap-3 text-left">
                      <div className="w-10 h-10 rounded-full bg-slate-850 border border-slate-800 flex items-center justify-center text-amber-500 font-bold font-mono text-sm">
                        {org.name ? org.name.slice(0, 2).toUpperCase() : 'OR'}
                      </div>
                      <div className="text-left">
                        <span className="text-xs font-bold text-slate-200 block">{org.name}</span>
                        <span className="text-[9px] text-slate-500 block font-mono">@{org.username}</span>
                        <span className="text-[10px] text-slate-400 block font-mono mt-0.5">{org.email || 'No email registered'}</span>
                      </div>
                    </div>
                    <span className="text-[9px] font-bold text-amber-500 border border-amber-500/20 uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-500/5 select-none font-mono">
                      Organizer
                    </span>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-10 text-slate-500 text-xs italic">
                  No organizers registered on the platform.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
