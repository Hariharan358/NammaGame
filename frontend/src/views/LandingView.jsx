import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

const DEFAULT_POSTERS = {
  Cricket: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&q=80&w=600',
  Kabaddi: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=600',
  Volleyball: 'https://images.unsplash.com/photo-1592656094267-764a45068526?auto=format&fit=crop&q=80&w=600',
  Football: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=600'
};

export default function LandingView({
  user,
  tournaments = [],
  teams = [],
  players = [],
  matches = [],
  onTriggerLogin
}) {
  const navigate = useNavigate();
  
  // State variables for Unstop features
  const [selectedSport, setSelectedSport] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [opportunityFilter, setOpportunityFilter] = useState('all'); // 'all' | 'tournaments' | 'quizzes' | 'workshops'
  
  // Quiz states
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [claimedBadges, setClaimedBadges] = useState([]);

  // Backend Opportunities States
  const [quizzesList, setQuizzesList] = useState([]);
  const [workshopsList, setWorkshopsList] = useState([]);

  useEffect(() => {
    const fetchOpps = async () => {
      try {
        const q = await api.getQuizzes();
        const w = await api.getWorkshops();
        setQuizzesList(q);
        setWorkshopsList(w);
      } catch (err) {
        console.error('Opportunities fetching failed:', err);
      }
    };
    fetchOpps();
  }, []);

  useEffect(() => {
    if (user && user.badges) {
      setClaimedBadges(user.badges);
    }
  }, [user]);

  // Sports list for filter chips
  const sportsList = ['All', 'Cricket', 'Kabaddi', 'Volleyball', 'Football'];

  const isAdmin = user && user.role === 'admin';
  const filteredTournaments = tournaments.filter(t => {
    const matchesSport = selectedSport === 'All' || t.sport === selectedSport;
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.sport.toLowerCase().includes(searchQuery.toLowerCase());
    
    const isVisible = isAdmin || t.approved || (user && t.organizerId === user._id);

    return matchesSport && matchesSearch && isVisible;
  });

  const filteredQuizzes = quizzesList.filter(q => {
    const matchesSport = selectedSport === 'All' || q.sport === selectedSport;
    const matchesSearch = q.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSport && matchesSearch;
  });

  const filteredWorkshops = workshopsList.filter(w => {
    const matchesSport = selectedSport === 'All' || w.sport === selectedSport;
    const matchesSearch = w.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSport && matchesSearch;
  });

  // Filter live matches for the live score ticker
  const liveMatches = matches.filter(m => m.status === 'live');

  // Global platform statistics calculations
  const totalTournaments = tournaments.filter(t => t.approved).length;
  const activeTeams = teams.length;
  const totalPlayers = players.length;

  const handlePostEventClick = () => {
    if (user && user.role === 'organizer') {
      navigate('/organizer');
    } else if (isAdmin) {
      navigate('/admin');
    } else {
      onTriggerLogin();
    }
  };

  const handleWorkshopRegister = async (workshop) => {
    try {
      const userId = user ? user._id : 'audience_user';
      await api.registerWorkshop(workshop._id, userId);
      alert(`🎉 Registration Successful! You have reserved a slot for: "${workshop.title}". Details have been sent to your registered contact!`);
    } catch (err) {
      console.error(err);
      alert('Failed to register for workshop: ' + err.message);
    }
  };

  const handleQuizAnswer = (qIdx, optIdx) => {
    setAnswers(prev => ({
      ...prev,
      [qIdx]: optIdx
    }));
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    try {
      const userId = user ? user._id : 'audience_user';
      const result = await api.attemptQuiz(selectedQuiz._id, userId, answers);
      
      const passed = result.passed;
      if (passed && !claimedBadges.includes(selectedQuiz.reward)) {
        setClaimedBadges(prev => [...prev, selectedQuiz.reward]);
      }

      setQuizResult({ score: result.score, success: passed });
    } catch (err) {
      console.error(err);
      alert('Failed to submit quiz attempt');
    }
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      
      {/* Hero Header Banner */}
      <div className="relative rounded-3xl overflow-hidden glass-panel border border-slate-800/80 p-8 md:p-12 flex flex-col justify-center gap-6 min-h-[300px] bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/20">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -z-10 animate-pulse" />
        <div className="absolute bottom-0 left-10 w-72 h-72 bg-emerald-500/5 rounded-full blur-3xl -z-10" />

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest bg-amber-500/10 px-3.5 py-1 rounded-full border border-amber-500/20 w-fit">
            Gram Panchayat Initiative
          </span>
          {user && user.role !== 'audience' && (
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-3.5 py-1 rounded-full border border-emerald-500/20 w-fit">
              Role: {user.role} Active
            </span>
          )}
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold text-slate-100 max-w-2xl leading-tight">
          Unleash Rural Talent on <span className="text-gradient-gold">NammaOoruGame</span>
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-xl leading-relaxed">
          Connecting village communities through Cricket, Kabaddi, Volleyball, and Football. Standardizing live scoreboards, match brackets, payments, and check-ins.
        </p>
        <div className="mt-2 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <button
            onClick={handlePostEventClick}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6 py-3 rounded-2xl text-xs transition-all duration-200 active:scale-95 shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 animate-pulse w-full sm:w-auto"
          >
            🏆 Post New Event
          </button>
          {(!user || user.role === 'audience') ? (
            <button
              onClick={onTriggerLogin}
              className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold px-6 py-3 rounded-2xl text-xs transition-all duration-200 active:scale-95 w-full sm:w-auto flex items-center justify-center"
            >
              🔑 Sign In / Choose Role
            </button>
          ) : (
            <button
              onClick={onTriggerLogin}
              className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold px-6 py-3 rounded-2xl text-xs transition-all duration-200 active:scale-95 w-full sm:w-auto flex items-center justify-center"
            >
              🔄 Switch Account / Role
            </button>
          )}
        </div>
      </div>

      {/* Claimed Badges Display */}
      {claimedBadges.length > 0 && (
        <div className="glass-panel border border-emerald-500/20 bg-emerald-500/5 rounded-3xl p-5 flex flex-col gap-2.5 animate-in slide-in-from-top-4">
          <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">🏅 My Gained Badges / Credentials</span>
          <div className="flex flex-wrap gap-2">
            {claimedBadges.map(badge => (
              <span key={badge} className="px-3 py-1.5 rounded-xl bg-slate-950 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-sans">
                🛡️ {badge} - Verified ✅
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Real-time Live Scores Ticker */}
      {liveMatches.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 px-1">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-500">Live Panchayat Scoreboards</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveMatches.map(match => (
              <div
                key={match._id}
                onClick={() => navigate('/audience')}
                className="glass-panel border border-red-500/10 rounded-2xl p-4 flex flex-col justify-between gap-3 bg-gradient-to-br from-slate-950 to-red-950/5 hover:border-red-500/30 transition-all duration-300 cursor-pointer group"
              >
                <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
                  <span className="font-bold text-red-400 uppercase bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded">LIVE</span>
                  <span className="uppercase">{match.sport}</span>
                </div>

                <div className="flex justify-between items-center gap-3">
                  <div className="flex-1 text-left">
                    <span className="text-xs font-bold text-slate-200 block truncate">{match.teamA.name}</span>
                    <span className="text-sm font-extrabold font-mono text-slate-400 block mt-0.5">{match.teamA.score}</span>
                  </div>
                  <div className="text-slate-700 font-extrabold text-xs">VS</div>
                  <div className="flex-1 text-right">
                    <span className="text-xs font-bold text-slate-200 block truncate">{match.teamB.name}</span>
                    <span className="text-sm font-extrabold font-mono text-slate-400 block mt-0.5">{match.teamB.score}</span>
                  </div>
                </div>

                {match.events && match.events.length > 0 && (
                  <div className="text-[10px] text-amber-500 font-medium bg-amber-500/5 px-2.5 py-1 rounded-lg border border-amber-500/10 truncate font-mono">
                    🎙️ {match.events[match.events.length - 1].message}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Platform Statistics Counters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          { label: 'Approved Tournaments', value: totalTournaments, icon: '🏆', color: 'from-amber-400/10 to-amber-600/5 border-amber-500/20' },
          { label: 'Registered Teams', value: activeTeams, icon: '🛡️', color: 'from-cyan-400/10 to-cyan-600/5 border-cyan-500/20' },
          { label: 'Active Rural Players', value: totalPlayers, icon: '🏃‍♂️', color: 'from-emerald-400/10 to-emerald-600/5 border-emerald-500/20' }
        ].map((stat, idx) => (
          <div key={idx} className={`glass-panel border rounded-2xl p-5 flex items-center justify-between bg-gradient-to-tr ${stat.color}`}>
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs font-semibold">{stat.label}</span>
              <span className="text-2xl font-extrabold text-slate-100 font-mono">{stat.value}</span>
            </div>
            <span className="text-2xl">{stat.icon}</span>
          </div>
        ))}
      </div>

      {/* Search & Sport Filter Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-900 pb-4">
        {/* Row 1: Opportunity Switcher */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 w-full">
          <div className="flex gap-2 overflow-x-auto pb-2 flex-nowrap w-full sm:w-auto scrollbar-none">
            {[
              { id: 'all', label: '🌐 All Programs' },
              { id: 'tournaments', label: '🏆 Competitions' },
              { id: 'quizzes', label: '🧠 Quizzes / Trivia' },
              { id: 'workshops', label: '📅 Workshops' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setOpportunityFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border shrink-0 ${
                  opportunityFilter === tab.id
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold'
                    : 'bg-slate-950/40 border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          
          {/* Search Field */}
          <div className="relative max-w-xs w-full">
            <input
              type="text"
              placeholder="Search programs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/60 border border-slate-800 rounded-xl py-2 px-4 pl-9 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
            />
            <span className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-500 text-xs">🔍</span>
          </div>
        </div>

        {/* Row 2: Sport Chips */}
        <div className="flex flex-wrap gap-2 items-center mt-2">
          {sportsList.map(sport => (
            <button
              key={sport}
              onClick={() => setSelectedSport(sport)}
              className={`px-3.5 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200 active:scale-95 ${
                selectedSport === sport
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-bold'
                  : 'bg-slate-900 border border-slate-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              {sport}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Opportunities Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* A. TOURNAMENTS SECTION */}
        {(opportunityFilter === 'all' || opportunityFilter === 'tournaments') &&
          filteredTournaments.map(tournament => {
            const countRegistered = teams.filter(t => t.tournaments && t.tournaments.includes(tournament._id)).length;
            const statusLabels = {
              registration_open: { text: 'Open', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
              active: { text: 'Ongoing', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
              completed: { text: 'Finished', color: 'bg-slate-800 text-slate-400' }
            }[tournament.status] || { text: 'Draft', color: 'bg-slate-800 text-slate-400' };

            const posterImage = tournament.posterUrl || DEFAULT_POSTERS[tournament.sport] || 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&q=80&w=600';

            return (
              <div
                key={tournament._id}
                onClick={() => navigate(`/audience?tournamentId=${tournament._id}`)}
                className="glass-panel-interactive rounded-3xl border border-slate-800/80 overflow-hidden flex flex-col justify-between cursor-pointer group shadow-xl"
              >
                <div className="relative h-44 w-full overflow-hidden shrink-0">
                  <img src={posterImage} alt={tournament.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b121f] via-[#0b121f]/30 to-transparent" />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <span className={`sport-tag sport-tag-${tournament.sport.toLowerCase()}`}>{tournament.sport}</span>
                    <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border bg-amber-500/10 text-amber-400 border-amber-500/20">Competition</span>
                  </div>
                  <div className="absolute top-4 right-4 flex gap-2">
                    {!tournament.approved && (
                      <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border bg-amber-500/10 text-amber-400 border-amber-500/20">Pending Admin</span>
                    )}
                    <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border ${statusLabels.color}`}>{statusLabels.text}</span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between bg-[#0b121f]">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-100 leading-snug mb-3 group-hover:text-amber-400 transition-colors">{tournament.name}</h3>
                    <div className="flex flex-col gap-2 text-xs text-slate-400 mt-2 font-mono">
                      <div className="flex justify-between items-center border-b border-slate-900/60 pb-1.5"><span>Format:</span><span className="font-semibold text-slate-200 capitalize font-sans">{tournament.format}</span></div>
                      <div className="flex justify-between items-center border-b border-slate-900/60 pb-1.5"><span>Start Date:</span><span className="font-semibold text-slate-200 font-sans">{tournament.startDate}</span></div>
                      <div className="flex justify-between items-center"><span>Reward:</span><span className="font-bold text-amber-500 font-sans">Panchayat Championship Shield</span></div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-900/60 flex justify-between items-center text-xs">
                    <span className="text-slate-500">Teams: <strong className="text-slate-300 font-mono">{countRegistered}</strong> / {tournament.teamLimit}</span>
                    <span className="text-amber-500 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">Register Team ➔</span>
                  </div>
                </div>
              </div>
            );
          })
        }

        {/* B. QUIZZES SECTION */}
        {(opportunityFilter === 'all' || opportunityFilter === 'quizzes') &&
          filteredQuizzes.map(quiz => (
            <div
              key={quiz._id || quiz.id}
              onClick={() => { setSelectedQuiz(quiz); setAnswers({}); setQuizResult(null); }}
              className="glass-panel-interactive rounded-3xl border border-slate-800/80 overflow-hidden flex flex-col justify-between cursor-pointer group shadow-xl"
            >
              <div className="relative h-44 w-full overflow-hidden shrink-0">
                <img src={quiz.posterUrl} alt={quiz.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b121f] via-[#0b121f]/30 to-transparent" />
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className={`sport-tag sport-tag-${quiz.sport.toLowerCase()}`}>{quiz.sport}</span>
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border bg-purple-500/10 text-purple-400 border-purple-500/20">Quiz / Assessment</span>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Free</span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between bg-[#0b121f]">
                <div>
                  <h3 className="font-extrabold text-base text-slate-100 leading-snug mb-3 group-hover:text-amber-400 transition-colors">{quiz.title}</h3>
                  <div className="flex flex-col gap-2 text-xs text-slate-400 mt-2 font-mono">
                    <div className="flex justify-between items-center border-b border-slate-900/60 pb-1.5"><span>Questions:</span><span className="font-semibold text-slate-200 font-sans">{quiz.questions.length} MCQs</span></div>
                    <div className="flex justify-between items-center border-b border-slate-900/60 pb-1.5"><span>Scouting Badge:</span><span className="font-bold text-emerald-400 font-sans">{quiz.reward}</span></div>
                    <div className="flex justify-between items-center"><span>Organizer:</span><span className="font-semibold text-slate-300 font-sans">{quiz.org}</span></div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-900/60 flex justify-between items-center text-xs">
                  <span className="text-slate-500">End Date: {quiz.deadline}</span>
                  <span className="text-amber-500 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">Attempt Test ➔</span>
                </div>
              </div>
            </div>
          ))
        }

        {/* C. WORKSHOPS SECTION */}
        {(opportunityFilter === 'all' || opportunityFilter === 'workshops') &&
          filteredWorkshops.map(work => (
            <div
              key={work._id || work.id}
              onClick={() => handleWorkshopRegister(work)}
              className="glass-panel-interactive rounded-3xl border border-slate-800/80 overflow-hidden flex flex-col justify-between cursor-pointer group shadow-xl"
            >
              <div className="relative h-44 w-full overflow-hidden shrink-0">
                <img src={work.posterUrl} alt={work.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b121f] via-[#0b121f]/30 to-transparent" />
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className={`sport-tag sport-tag-${work.sport.toLowerCase()}`}>{work.sport}</span>
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border bg-blue-500/10 text-blue-400 border-blue-500/20">Workshop</span>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Free</span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between bg-[#0b121f]">
                <div>
                  <h3 className="font-extrabold text-base text-slate-100 leading-snug mb-3 group-hover:text-amber-400 transition-colors">{work.title}</h3>
                  <p className="text-slate-400 text-xs mt-2 line-clamp-2 leading-relaxed">{work.desc}</p>
                  <div className="flex flex-col gap-2 text-xs text-slate-400 mt-4 border-t border-slate-900/60 pt-3 font-mono">
                    <div className="flex justify-between items-center pb-1.5"><span>Trainer:</span><span className="font-semibold text-slate-200 font-sans">{work.org}</span></div>
                    <div className="flex justify-between items-center"><span>Certificate:</span><span className="font-bold text-amber-500 font-sans">{work.reward}</span></div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-900/60 flex justify-between items-center text-xs">
                  <span className="text-slate-500">End Date: {work.deadline}</span>
                  <span className="text-amber-500 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">Register Slot ➔</span>
                </div>
              </div>
            </div>
          ))
        }

        {/* Empty state handles */}
        {((opportunityFilter === 'tournaments' && filteredTournaments.length === 0) ||
          (opportunityFilter === 'quizzes' && filteredQuizzes.length === 0) ||
          (opportunityFilter === 'workshops' && filteredWorkshops.length === 0) ||
          (opportunityFilter === 'all' && filteredTournaments.length === 0 && filteredQuizzes.length === 0 && filteredWorkshops.length === 0)) && (
          <div className="col-span-full text-center py-16 glass-panel rounded-3xl border border-dashed border-slate-800">
            <span className="text-4xl block mb-3">🎖️</span>
            <h4 className="font-bold text-slate-300 text-sm font-sans">No Sports Opportunities Found</h4>
            <p className="text-slate-500 text-xs mt-1.5 font-sans">Try matching other sport tags or categories.</p>
          </div>
        )}
      </div>

      {/* QUIZ INTERACTIVE MODAL OVERLAY */}
      {selectedQuiz && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl border border-slate-800 p-6 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto animate-in zoom-in duration-200">
            
            <div className="flex justify-between items-center border-b border-slate-900 pb-4 mb-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-wider">Sports Trivia & Rules Assessment</h3>
                <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">{selectedQuiz.title}</span>
              </div>
              <button
                onClick={() => setSelectedQuiz(null)}
                className="text-slate-500 hover:text-slate-200 text-xs font-bold font-mono border border-slate-900 p-1.5 rounded-lg"
              >
                ESC
              </button>
            </div>

            {!quizResult ? (
              <form onSubmit={handleQuizSubmit} className="flex flex-col gap-5">
                {selectedQuiz.questions.map((q, qIdx) => (
                  <div key={qIdx} className="flex flex-col gap-2.5 bg-slate-950/40 p-4 border border-slate-900 rounded-2xl">
                    <span className="text-xs font-bold text-slate-300 leading-normal">
                      Q{qIdx + 1}. {q.q}
                    </span>
                    <div className="flex flex-col gap-2 mt-1">
                      {q.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          className={`flex items-center gap-3 p-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all active:scale-99 ${
                            answers[qIdx] === optIdx
                              ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 font-bold'
                              : 'bg-slate-950/60 border-slate-900 text-slate-400 hover:text-slate-200 hover:border-slate-850'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q_${qIdx}`}
                            required
                            checked={answers[qIdx] === optIdx}
                            onChange={() => handleQuizAnswer(qIdx, optIdx)}
                            className="hidden"
                          />
                          <span className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] shrink-0 font-bold ${
                            answers[qIdx] === optIdx ? 'border-amber-500 text-amber-400 bg-amber-500/20' : 'border-slate-700 text-slate-500'
                          }`}>
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          {opt}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  type="submit"
                  className="w-full mt-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 rounded-xl text-xs transition-all active:scale-95 shadow-lg shadow-amber-500/10"
                >
                  📝 Submit Rules Assessment
                </button>
              </form>
            ) : (
              <div className="text-center py-6 flex flex-col items-center gap-5">
                <span className="text-6xl">{quizResult.success ? '🏆' : '❌'}</span>
                <div>
                  <h4 className="text-base font-black text-slate-100 uppercase tracking-wider">
                    {quizResult.success ? 'Trivia Assessment Passed!' : 'Assessment Failed'}
                  </h4>
                  <p className="text-xs text-slate-500 mt-2">
                    You scored <strong className="text-amber-500 font-bold">{quizResult.score} / {selectedQuiz.questions.length}</strong> correct.
                  </p>
                  <p className="text-[11px] text-slate-400 mt-3 max-w-sm leading-relaxed">
                    {quizResult.success 
                      ? `Fantastic! You answered every question correctly and earned the verified "${selectedQuiz.reward}". It has been successfully added to your profile credentials.`
                      : 'Umps! Some of your rule interpretations are incorrect. Please review official regulations and retry to win the credential badge.'}
                  </p>
                </div>

                <div className="flex gap-3.5 w-full mt-4">
                  {!quizResult.success && (
                    <button
                      onClick={() => { setQuizResult(null); setAnswers({}); }}
                      className="flex-1 bg-slate-900 border border-slate-800 hover:border-slate-750 text-slate-300 font-bold py-2.5 rounded-xl text-xs active:scale-95"
                    >
                      🔄 Try Again
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedQuiz(null)}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs active:scale-95 shadow-lg"
                  >
                    Close Portal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
