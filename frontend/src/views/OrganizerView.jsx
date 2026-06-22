import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from '../api';

export default function OrganizerView({ user, tournaments = [], teams = [], matches = [], players = [], onRefreshGlobalState }) {
  const location = useLocation();

  const handleGenerateFixtures = async (tourId) => {
    try {
      await api.generateFixtures(tourId);
      if (onRefreshGlobalState) onRefreshGlobalState();
      alert('Fixtures generated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to generate fixtures: ' + err.message);
    }
  };

  const getTabClass = (path) => {
    const isTabActive = location.pathname === path || (path === '/organizer' && (location.pathname === '/organizer/' || location.pathname === '/organizer'));
    return `px-6 py-3.5 text-xs font-bold transition-all border-b-2 active:scale-95 ${
      isTabActive
        ? 'border-amber-500 text-amber-500 font-bold'
        : 'border-transparent text-slate-400 hover:text-slate-200'
    }`;
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      
      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800">
        <Link to="/organizer" className={getTabClass('/organizer')}>
          My Tournaments
        </Link>
        <Link to="/organizer/create" className={getTabClass('/organizer/create')}>
          Create Tournament
        </Link>
        <Link to="/organizer/checkin" className={getTabClass('/organizer/checkin')}>
          Venue Check-in Desk
        </Link>
      </div>

      {/* Routes */}
      <Routes>
        <Route path="/" element={
          <MyTournamentsList 
            user={user} 
            tournaments={tournaments} 
            teams={teams} 
            onGenerateFixtures={handleGenerateFixtures} 
          />
        } />
        <Route path="/create" element={
          <CreateTournamentForm 
            user={user} 
            onRefreshGlobalState={onRefreshGlobalState} 
          />
        } />
        <Route path="/checkin" element={
          <VenueCheckinDesk 
            players={players} 
            onRefreshGlobalState={onRefreshGlobalState} 
          />
        } />
        <Route path="/manage/:tourId" element={
          <ManageTournamentPage 
            tournaments={tournaments} 
            teams={teams} 
            matches={matches} 
            onGenerateFixtures={handleGenerateFixtures} 
          />
        } />
        <Route path="/score/:matchId" element={
          <MatchScorerPage 
            matches={matches} 
            onRefreshGlobalState={onRefreshGlobalState} 
          />
        } />
      </Routes>

    </div>
  );
}

// ==========================================
// SUBCOMPONENTS
// ==========================================

function MyTournamentsList({ user, tournaments, teams, onGenerateFixtures }) {
  const navigate = useNavigate();
  const myTournaments = tournaments.filter(t => t.organizerId === user._id);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
      {myTournaments.length > 0 ? (
        myTournaments.map(tour => {
          const tourTeams = teams.filter(t => t.tournaments && t.tournaments.includes(tour._id));
          const registeredCount = tourTeams.length;
          
          const statusBadge = {
            registration_open: { text: 'Open', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
            active: { text: 'Ongoing', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse' },
            completed: { text: 'Finished', color: 'bg-slate-850 text-slate-400' }
          }[tour.status] || { text: 'Draft', color: 'bg-slate-800 text-slate-400' };

          return (
            <div key={tour._id} className="glass-panel rounded-2xl border border-slate-850 p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-200">{tour.name}</h4>
                    <span className={`sport-tag sport-tag-${tour.sport.toLowerCase()} mt-2 inline-block`}>
                      {tour.sport}
                    </span>
                  </div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${statusBadge.color}`}>
                    {statusBadge.text}
                  </span>
                </div>


                <div className="grid grid-cols-2 gap-3 text-xs text-slate-400 mt-4 bg-slate-950/20 p-3 rounded-xl border border-slate-850">
                  <div>Format: <strong className="text-slate-300 capitalize">{tour.format}</strong></div>
                  <div>Registered Teams: <strong className="text-slate-300 font-mono">{registeredCount} / {tour.teamLimit}</strong></div>
                  <div>Date: <strong className="text-slate-300">{tour.startDate}</strong></div>
                  <div>Entry Fee: <strong className="text-slate-300 font-mono">₹{tour.registrationFee}</strong></div>
                </div>
              </div>

              <div className="mt-5 flex gap-2 justify-end">
                <button
                  onClick={() => navigate(`/organizer/manage/${tour._id}`)}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold py-1.5 px-3 rounded-lg text-xs transition-colors cursor-pointer"
                >
                  Manage Panel
                </button>
                {tour.status === 'registration_open' && tour.approved && registeredCount >= 2 && (
                  <button
                    onClick={() => onGenerateFixtures(tour._id)}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-1.5 px-3.5 rounded-lg text-xs transition-colors active:scale-95 animate-bounce cursor-pointer"
                  >
                    Generate Fixtures
                  </button>
                )}
              </div>
            </div>
          );
        })
      ) : (
        <div className="col-span-full text-center py-12 glass-panel border border-slate-800 rounded-2xl">
          <span className="text-3xl block mb-2">🏆</span>
          <p className="text-slate-400 text-xs">No tournaments created by you yet.</p>
        </div>
      )}
    </div>
  );
}

function CreateTournamentForm({ user, onRefreshGlobalState }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [format, setFormat] = useState('knockout');
  const [teamLimit, setTeamLimit] = useState(4);
  const [fee, setFee] = useState(100);
  const [startDate, setStartDate] = useState('');
  const [posterFile, setPosterFile] = useState(null);
  const [posterPreview, setPosterPreview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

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
      formData.append('organizerId', user._id);
      if (posterFile) {
        formData.append('poster', posterFile);
      }

      await api.createTournament(formData);
      setName('');
      setStartDate('');
      setPosterFile(null);
      setPosterPreview('');
      if (onRefreshGlobalState) onRefreshGlobalState();
      navigate('/organizer');
    } catch (err) {
      setFormError(err.message || 'Failed to create tournament');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="glass-panel border border-slate-800 rounded-3xl p-6 max-w-2xl mx-auto w-full text-left">
      <h3 className="font-extrabold text-base text-slate-200 mb-6">Host New Sports Tournament</h3>

      <form onSubmit={handleCreateTournament} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-slate-400 font-semibold">Tournament Name</label>
          <input
            type="text"
            required
            placeholder="e.g. Dangal Panchayat Tournament 2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold">Sport Type</label>
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
            >
              <option value="Cricket">Cricket</option>
              <option value="Kabaddi">Kabaddi</option>
              <option value="Volleyball">Volleyball</option>
              <option value="Football">Football</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold">Tournament Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
            >
              <option value="knockout">Knockout format (Bracket)</option>
              <option value="league">League format (Round Robin)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold">Max Teams Limit</label>
            <input
              type="number"
              required
              min="2"
              max="16"
              value={teamLimit}
              onChange={(e) => setTeamLimit(e.target.value)}
              className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold">Entry Registration Fee (₹)</label>
            <input
              type="number"
              required
              min="0"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold">Start Date</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-slate-400 font-semibold">Tournament Poster / Banner (Optional)</label>
          <div className="flex items-center gap-4">
            <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-amber-500/50 rounded-2xl p-6 cursor-pointer bg-slate-900/40 transition-colors group">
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
          className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl transition-all duration-200 text-xs active:scale-95 mt-2 cursor-pointer"
        >
          {isSubmitting ? 'Hosting...' : 'Host Tournament'}
        </button>
      </form>
    </div>
  );
}

function VenueCheckinDesk({ players = [], onRefreshGlobalState }) {
  const [qrInput, setQrInput] = useState('');
  const [checkinMessage, setCheckinMessage] = useState({ text: '', type: '' });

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

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
      <div className="md:col-span-1 glass-panel border border-slate-800 rounded-3xl p-6 flex flex-col items-center text-center justify-center">
        <span className="text-4xl mb-4">📱</span>
        <h4 className="font-extrabold text-slate-200 text-base mb-2">QR Code Check-in</h4>
        <p className="text-slate-400 text-[10px] mb-6 max-w-[180px]">
          Type in or scan the player's QR Check-in code string to instantly validate venue arrival.
        </p>

        <form onSubmit={handleQrCheckin} className="w-full flex flex-col gap-4">
          <input
            type="text"
            required
            placeholder="e.g. KHEL-QR-RHUL-102"
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            className="w-full bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-center text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
          />
          <button
            type="submit"
            className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-colors cursor-pointer"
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

      <div className="md:col-span-2 glass-panel border border-slate-800 rounded-3xl p-6">
        <h4 className="font-extrabold text-sm text-slate-300 mb-4 uppercase tracking-wider">Registered Players List</h4>
        <p className="text-slate-500 text-[10px] mb-4">
          Below are registered players in NammaOoruGame. Click "Scan Code" on any player to simulate check-in.
        </p>

        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-2">
          {players.map(player => (
            <div key={player._id} className="flex items-center justify-between bg-slate-900/40 border border-slate-850 p-2.5 rounded-xl">
              <div className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${player.checkedIn ? 'bg-emerald-500' : 'bg-slate-700'}`} />
                <div className="text-left">
                  <span className="text-xs font-semibold text-slate-200 block">{player.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{player.qrString}</span>
                </div>
              </div>
              {!player.checkedIn ? (
                <button
                  onClick={() => setQrInput(player.qrString)}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 px-3 py-1 rounded-lg text-[10px] font-bold transition-all active:scale-95 cursor-pointer"
                >
                  Scan Code
                </button>
              ) : (
                <span className="text-[10px] text-emerald-400 font-bold">Verified ✅</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ManageTournamentPage({ tournaments = [], teams = [], matches = [], onGenerateFixtures }) {
  const { tourId } = useParams();
  const navigate = useNavigate();
  const tour = tournaments.find(t => t._id === tourId);

  if (!tour) {
    return (
      <div className="text-center py-12 glass-panel border border-slate-800 rounded-2xl text-left">
        <p className="text-slate-400 text-xs">Tournament not found.</p>
        <Link to="/organizer" className="text-amber-500 hover:underline text-xs mt-2 inline-block">← Back to Dashboard</Link>
      </div>
    );
  }

  const tourTeams = teams.filter(t => t.tournaments && t.tournaments.includes(tour._id));
  const registeredCount = tourTeams.length;

  return (
    <div className="glass-panel border border-slate-800 rounded-3xl p-6 animate-in fade-in duration-200 text-left">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button onClick={() => navigate('/organizer')} className="text-amber-500 hover:underline text-xs flex items-center gap-1 cursor-pointer">
            ← Back to List
          </button>
          <h3 className="font-extrabold text-base text-slate-200 mt-2">{tour.name} Console</h3>
        </div>
        <span className={`sport-tag sport-tag-${tour.sport.toLowerCase()}`}>{tour.sport}</span>
      </div>

      {tour.status === 'active' ? (
        <div className="flex flex-col gap-4 text-left">
          <h4 className="font-bold text-xs text-slate-400 tracking-wider uppercase border-b border-slate-800 pb-2">
            Scoring Matches
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.filter(m => m.tournamentId === tour._id).map(match => (
              <div key={match._id} className="border border-slate-850 p-4 rounded-2xl bg-slate-950/20 flex flex-col justify-between gap-4">
                <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                  <span>Round {match.round}</span>
                  <span className={`uppercase font-bold ${match.status === 'live' ? 'text-red-400 animate-pulse' : 'text-slate-500'}`}>
                    {match.status}
                  </span>
                </div>

                <div className="flex justify-between items-center px-2">
                  <div className="text-center flex-1">
                    <span className="text-xs font-semibold text-slate-200 block truncate">{match.teamA.name}</span>
                    <span className="text-lg font-extrabold font-mono text-slate-400 block mt-1">{match.teamA.score}</span>
                  </div>
                  <span className="text-slate-600 font-bold px-2">VS</span>
                  <div className="text-center flex-1">
                    <span className="text-xs font-semibold text-slate-200 block truncate">{match.teamB.name}</span>
                    <span className="text-lg font-extrabold font-mono text-slate-400 block mt-1">{match.teamB.score}</span>
                  </div>
                </div>

                {match.status !== 'completed' && match.teamB.id !== 'bye' && (
                  <button
                    onClick={() => navigate(`/organizer/score/${match._id}`)}
                    className="w-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-bold py-1.5 rounded-lg text-[10px] transition-colors cursor-pointer"
                  >
                    Enter Scoreboard Console
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-slate-500 text-xs">
          {tour.status === 'completed' ? (
            <div className="flex flex-col items-center gap-3">
              <span className="text-4xl">🏆</span>
              <p className="font-bold text-slate-300">This tournament has finished!</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <p className="text-slate-400 mb-2">Register at least 2 teams to generate fixtures and begin the tournament.</p>
              {registeredCount >= 2 && (
                <button
                  onClick={() => onGenerateFixtures(tour._id)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-all active:scale-95 animate-bounce shadow-lg cursor-pointer"
                >
                  Generate Fixtures
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MatchScorerPage({ matches = [], onRefreshGlobalState }) {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const match = matches.find(m => m._id === matchId);

  if (!match) {
    return (
      <div className="text-center py-12 glass-panel border border-slate-800 rounded-2xl text-left">
        <p className="text-slate-400 text-xs">Match not found.</p>
        <Link to="/organizer" className="text-amber-500 hover:underline text-xs mt-2 inline-block">← Back to Dashboard</Link>
      </div>
    );
  }

  const [scoreA, setScoreA] = useState(match.teamA.score);
  const [scoreB, setScoreB] = useState(match.teamB.score);
  const [matchStatus, setMatchStatus] = useState(match.status);

  useEffect(() => {
    setScoreA(match.teamA.score);
    setScoreB(match.teamB.score);
    setMatchStatus(match.status);
  }, [match]);

  const adjustScore = (team, amount) => {
    if (team === 'A') {
      setScoreA(prev => Math.max(0, prev + amount));
    } else {
      setScoreB(prev => Math.max(0, prev + amount));
    }
  };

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
          ...(match.events || []),
          { time, message: `Scores updated by organizer: ${match.teamA.name} ${scoreA} - ${scoreB} ${match.teamB.name}` }
        ]
      };

      if (isCompleted) {
        let winnerId = 'draw';
        if (parseInt(scoreA) > parseInt(scoreB)) winnerId = match.teamA.id;
        else if (parseInt(scoreB) > parseInt(scoreA)) winnerId = match.teamB.id;

        await api.updateMatchScore(match._id, scoreData);
        await api.endMatch(match._id, winnerId);
      } else {
        await api.updateMatchScore(match._id, scoreData);
      }

      if (onRefreshGlobalState) onRefreshGlobalState();
      alert('Score updated successfully!');
      navigate(`/organizer/manage/${match.tournamentId}`);
    } catch (err) {
      console.error(err);
      alert('Failed to update score');
    }
  };

  return (
    <div className="glass-panel w-full max-w-lg rounded-3xl border border-slate-800 overflow-hidden shadow-2xl p-6 mx-auto animate-in zoom-in duration-200 text-left">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button onClick={() => navigate(`/organizer/manage/${match.tournamentId}`)} className="text-amber-500 hover:underline text-xs flex items-center gap-1 cursor-pointer">
            ← Back to Manage Console
          </button>
          <h3 className="font-extrabold text-base text-slate-200 mt-2">
            Match Scorer Panel
          </h3>
        </div>
        <span className={`sport-tag sport-tag-${match.sport.toLowerCase()}`}>{match.sport}</span>
      </div>

      <form onSubmit={handleUpdateScore} className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-4 bg-slate-950/40 p-4 border border-slate-850 rounded-2xl text-center">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 truncate w-full">{match.teamA.name}</span>
            <span className="text-3xl font-extrabold font-mono text-amber-400">{scoreA}</span>
            <div className="flex gap-1.5 mt-2">
              <button type="button" onClick={() => adjustScore('A', -1)} className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 px-2 py-1 text-xs rounded transition-colors cursor-pointer">-1</button>
              <button type="button" onClick={() => adjustScore('A', 1)} className="bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30 px-2.5 py-1 text-xs rounded transition-colors cursor-pointer">+1</button>
              {match.sport === 'Kabaddi' && (
                <button type="button" onClick={() => adjustScore('A', 2)} className="bg-amber-500 text-slate-950 px-2 py-1 text-[10px] font-bold rounded hover:bg-amber-600 transition-colors cursor-pointer">Raid+2</button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 truncate w-full">{match.teamB.name}</span>
            <span className="text-3xl font-extrabold font-mono text-amber-400">{scoreB}</span>
            <div className="flex gap-1.5 mt-2">
              <button type="button" onClick={() => adjustScore('B', -1)} className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 px-2 py-1 text-xs rounded transition-colors cursor-pointer">-1</button>
              <button type="button" onClick={() => adjustScore('B', 1)} className="bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30 px-2.5 py-1 text-xs rounded transition-colors cursor-pointer">+1</button>
              {match.sport === 'Kabaddi' && (
                <button type="button" onClick={() => adjustScore('B', 2)} className="bg-amber-500 text-slate-950 px-2 py-1 text-[10px] font-bold rounded hover:bg-amber-600 transition-colors cursor-pointer">Raid+2</button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 text-left">
          <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Match Status</label>
          <select
            value={matchStatus}
            onChange={(e) => setMatchStatus(e.target.value)}
            className="bg-slate-900 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
          >
            <option value="live">Live Ongoing</option>
            <option value="completed">Completed / Finalized</option>
          </select>
        </div>

        <button
          type="submit"
          className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold py-2.5 rounded-xl transition-all duration-200 text-xs active:scale-95 cursor-pointer shadow-lg shadow-amber-500/10"
        >
          Submit Score Update
        </button>
      </form>
    </div>
  );
}
