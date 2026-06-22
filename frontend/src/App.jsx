import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { api, connectLiveStream } from './api';

// Views
import LandingView from './views/LandingView';
import AudienceView from './views/AudienceView';
import AdminView from './views/AdminView';
import OrganizerView from './views/OrganizerView';
import CaptainView from './views/CaptainView';
import PlayerView from './views/PlayerView';
import LeaderboardView from './views/LeaderboardView';
import JobsView from './views/JobsView';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);
  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'audience' | 'admin' | 'organizer' | 'captain' | 'player'
  const [toasts, setToasts] = useState([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginTab, setLoginTab] = useState('demo'); // 'demo' | 'custom'
  const [customUsername, setCustomUsername] = useState('');
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState('player');

  // Global platform states
  const [tournaments, setTournaments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [players, setPlayers] = useState([]);
  const [users, setUsers] = useState([]);
  const [matches, setMatches] = useState([]);

  // Load state and authenticate default user (Audience) on mount
  useEffect(() => {
    bootstrapApp();
  }, []);

  // Set up Live SSE updates
  useEffect(() => {
    const disconnect = connectLiveStream(
      // On Live Scoreboard Match Update
      (updatedMatch) => {
        setMatches(prev => prev.map(m => m._id === updatedMatch._id ? updatedMatch : m));
      },
      // On Platform Live notification alert
      (notificationMsg) => {
        addToast(notificationMsg);
        refreshData(); // Refresh list stats when transactions / changes happen
      }
    );

    return () => {
      disconnect();
    };
  }, []);

  const bootstrapApp = async () => {
    try {
      // Default to audience user
      const defaultUser = await api.login('audience_user', 'audience', 'Guest Viewer');
      setCurrentUser(defaultUser);
      await refreshData();
    } catch (err) {
      console.error('Bootstrapping error:', err.message);
      addToast('⚠️ Warning: Backend server offline. Fallback seed data active.');
    }
  };

  const refreshData = async () => {
    try {
      const allTours = await api.getTournaments();
      const allTeams = await api.getTeams();
      const allPlayers = await api.getPlayers();
      const allUsers = await api.getUsers();
      const allMatches = await api.getMatches();

      setTournaments(allTours);
      setTeams(allTeams);
      setPlayers(allPlayers);
      setUsers(allUsers);
      setMatches(allMatches);
    } catch (err) {
      console.error('Failed to sync global stats:', err.message);
    }
  };

  const addToast = (message) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message }]);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const handleLogin = async (username, role, name) => {
    if (!username || !username.trim()) {
      addToast('❌ Username is required.');
      return;
    }
    try {
      const user = await api.login(username.trim(), role, name.trim() || username.trim());
      setCurrentUser(user);
      setShowLoginModal(false);
      
      // Navigate to the respective dashboard based on role
      if (user.role === 'admin') setCurrentView('admin');
      else if (user.role === 'organizer') setCurrentView('organizer');
      else if (user.role === 'captain') setCurrentView('captain');
      else if (user.role === 'player') setCurrentView('player');
      else setCurrentView('landing');

      addToast(`🔓 Access Granted: Welcome back, ${user.name}!`);
      refreshData();
    } catch (err) {
      console.error(err);
      addToast('❌ Login failed: ' + err.message);
    }
  };

  const handleCustomFormSubmit = (e) => {
    e.preventDefault();
    handleLogin(customUsername, customRole, customName);
  };

  const handleLogout = async () => {
    await bootstrapApp();
    navigate('/');
    addToast('🔒 Session closed. Returned to Guest Mode.');
  };

  const handleHostEventClick = () => {
    navigate('/organizer');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080c14] text-slate-100 font-sans pb-16 md:pb-0">
      
      {/* 1. TOP HEADER NAVIGATION */}
      <header className="w-full bg-[#0b121f] border-b border-slate-900/80 py-3.5 px-4 md:px-10 z-40 sticky top-0 backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl md:text-2xl font-bold bg-gradient-gold text-slate-950 px-2 py-0.5 rounded-lg md:rounded-xl font-mono">NOG</span>
            <div className="text-left leading-none">
              <h1 className="font-extrabold text-xs md:text-sm tracking-wider text-slate-100 uppercase">NammaOoruGame</h1>
              <span className="text-[8px] md:text-[9px] text-amber-500 font-bold uppercase tracking-widest leading-none mt-0.5 block">Rural League Hub</span>
            </div>
          </Link>

          {/* Navigation Links - Desktop Only */}
          <nav className="hidden md:flex items-center justify-center gap-1.5 bg-slate-950/40 p-1.5 rounded-2xl border border-slate-900/60">
            {[
              { id: '/', label: 'Compete', icon: '🏆', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
              { id: '/audience', label: 'Live Arena', icon: '📡', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
              { id: '/leaderboard', label: 'Talent Board', icon: '🏅', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
              { id: '/jobs', label: 'Scouting & Jobs', icon: '💼', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
              { id: '/users', label: currentUser?.role === 'captain' ? 'Captain Hub' : currentUser?.role === 'player' ? 'Player Profile' : 'Players Directory', icon: currentUser?.role === 'captain' ? '🛡️' : currentUser?.role === 'player' ? '🏃‍♂️' : '👥', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] }
            ].map(item => {
              if (currentUser && !item.roles.includes(currentUser.role)) return null;
              const isActive = location.pathname === item.id;

              return (
                <Link
                  key={item.id}
                  to={item.id}
                  className={`flex items-center gap-2 py-2 px-3.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
                  }`}
                >
                  <span className="text-sm">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* HOST EVENT & Profile Controls */}
          <div className="flex items-center gap-2 md:gap-4 shrink-0">
            <button
              onClick={handleHostEventClick}
              className="py-1.5 px-3 md:px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 hover:shadow-amber-500/30 rounded-lg md:rounded-xl text-[10px] md:text-xs font-black tracking-wide transition-all duration-205 active:scale-95 shadow-lg shadow-amber-500/15 cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              📢 <span>HOST</span><span className="hidden md:inline"> EVENT</span>
            </button>

            {currentUser && (
              <div className="flex items-center gap-2 md:gap-4 bg-[#080c14]/40 border border-slate-900/80 px-2 md:px-4 py-1.5 rounded-lg md:rounded-2xl shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-slate-800 border border-slate-700/60 flex items-center justify-center font-bold text-[10px] md:text-xs text-amber-400 uppercase font-mono">
                    {currentUser.name.slice(0, 2)}
                  </div>
                  <div className="text-left truncate max-w-[80px] md:max-w-[100px] hidden md:block">
                    <span className="text-[10px] text-slate-200 font-semibold block leading-tight truncate font-sans">{currentUser.name}</span>
                    <span className="text-[8px] font-bold text-amber-500 uppercase tracking-widest leading-none block mt-0.5 font-mono">
                      {currentUser.role === 'admin' ? 'Super Admin' : 
                       currentUser.role === 'organizer' ? 'Organizer' : 
                       currentUser.role === 'captain' ? 'Team Captain' : 
                       currentUser.role === 'player' ? 'Player' : 'Guest Viewer'}
                    </span>
                  </div>
                </div>

                {currentUser.role !== 'audience' ? (
                  <button
                    onClick={handleLogout}
                    className="py-1 px-2 bg-red-950/40 border border-red-900/50 hover:bg-red-900/30 text-red-400 rounded-lg text-[9px] md:text-[10px] font-bold tracking-wide transition-colors active:scale-95 cursor-pointer"
                  >
                    🔒 Sign Out
                  </button>
                ) : (
                  <button
                    onClick={() => setShowLoginModal(true)}
                    className="py-1 px-2 bg-amber-500 text-slate-950 hover:bg-amber-600 rounded-lg text-[9px] md:text-[10px] font-bold tracking-wide transition-all duration-200 active:scale-95 shadow-lg shadow-amber-500/10 cursor-pointer"
                  >
                    🔑 Switch Role
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTENT AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 pb-20 md:p-10 overflow-y-auto">
        <Routes>
          <Route path="/" element={
            <LandingView
              user={currentUser}
              tournaments={tournaments}
              teams={teams}
              players={players}
              matches={matches}
              onTriggerLogin={() => setShowLoginModal(true)}
            />
          } />
          <Route path="/audience" element={
            <AudienceView
              tournaments={tournaments}
              matches={matches}
              teams={teams}
            />
          } />
          <Route path="/leaderboard" element={
            <LeaderboardView
              players={players}
              teams={teams}
            />
          } />
          <Route path="/jobs" element={
            <JobsView
              user={currentUser}
            />
          } />
          <Route path="/admin" element={
            currentUser && currentUser.role === 'admin' ? (
              <AdminView
                tournaments={tournaments}
                teams={teams}
                players={players}
                users={users}
                matches={matches}
                onRefreshGlobalState={refreshData}
              />
            ) : (
              <AdminLogin onLogin={handleLogin} />
            )
          } />
          <Route path="/organizer/*" element={
            currentUser && currentUser.role === 'organizer' ? (
              <OrganizerView
                user={currentUser}
                tournaments={tournaments}
                teams={teams}
                players={players}
                matches={matches}
                onRefreshGlobalState={refreshData}
              />
            ) : (
              <OrganizerLogin onLoginSuccess={(user) => {
                setCurrentUser(user);
                setCurrentView('organizer');
                addToast(`🔓 Access Granted: Welcome back, ${user.name}!`);
                refreshData();
              }} />
            )
          } />
          <Route path="/users" element={
            currentUser && currentUser.role === 'captain' ? (
              <CaptainView
                user={currentUser}
                tournaments={tournaments}
                teams={teams}
                players={players}
                onRefreshGlobalState={refreshData}
              />
            ) : currentUser && currentUser.role === 'player' ? (
              <PlayerView
                user={currentUser}
                tournaments={tournaments}
                teams={teams}
                onRefreshGlobalState={refreshData}
              />
            ) : (
              <PlayersDirectory players={players} />
            )
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* 3. ROLE BASED LOGIN MODAL */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md rounded-3xl border border-slate-800 p-6 shadow-2xl animate-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-slate-900 pb-4 mb-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-wider">NammaOoruGame Portal</h3>
                <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">Role-Based Gatekeeper</span>
              </div>
              <button
                onClick={() => setShowLoginModal(false)}
                className="text-slate-500 hover:text-slate-200 text-xs font-bold font-mono border border-slate-900 p-1.5 rounded-lg"
              >
                ESC
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex gap-2 mb-4 bg-slate-950/50 p-1 rounded-xl border border-slate-900">
              <button
                onClick={() => setLoginTab('demo')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  loginTab === 'demo'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                👥 Quick Demo Roles
              </button>
              <button
                onClick={() => setLoginTab('custom')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  loginTab === 'custom'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ⚙️ Custom / Register
              </button>
            </div>

            {loginTab === 'demo' ? (
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                {[
                  { username: 'admin', role: 'admin', name: 'Super Admin Office', desc: 'Manage system approvals & configurations', icon: '💻' },
                  { username: 'org_ramesh', role: 'organizer', name: 'Ramesh Kumar', desc: 'Create tournaments, fixtures & scanning desk', icon: '📋' },
                  { username: 'cap_dhoni', role: 'captain', name: 'MS Dhoni', desc: 'Manage Kabaddi Warriors, pay entry fee', icon: '🛡️' },
                  { username: 'cap_virat', role: 'captain', name: 'Virat Singh', desc: 'Manage Royal Kings, invite players', icon: '🏏' },
                  { username: 'play_rahul', role: 'player', name: 'Rahul Prasad', desc: 'View Kabaddi player stats, checked-in QR', icon: '🏃‍♂️' },
                  { username: 'play_sachin', role: 'player', name: 'Sachin Tendulkar', desc: 'View Cricket player stats & victory archive', icon: '🏆' }
                ].map(acc => (
                  <button
                    key={acc.username}
                    onClick={() => handleLogin(acc.username, acc.role, acc.name)}
                    className="w-full flex items-center justify-between p-3 rounded-2xl border border-slate-900 hover:border-slate-800 bg-[#060a12]/50 hover:bg-slate-900/40 text-left transition-all active:scale-98 group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl bg-slate-900 w-10 h-10 rounded-xl flex items-center justify-center border border-slate-850 group-hover:border-amber-500/20">{acc.icon}</span>
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">{acc.name}</span>
                        <span className="text-[9px] text-slate-500 block leading-tight">{acc.desc}</span>
                      </div>
                    </div>
                    <span className="text-[8px] font-bold text-amber-500 border border-amber-500/20 uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-500/5 select-none shrink-0 font-mono">
                      {acc.role}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={handleCustomFormSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Username</label>
                  <input
                    type="text"
                    required
                    value={customUsername}
                    onChange={(e) => setCustomUsername(e.target.value)}
                    className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
                    placeholder="e.g. play_anup"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Display Name</label>
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                    placeholder="e.g. Anup Kumar"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Assigned Role</label>
                  <select
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50 animate-none"
                  >
                    <option value="admin">Super Admin</option>
                    <option value="organizer">Tournament Organizer</option>
                    <option value="captain">Team Captain</option>
                    <option value="player">Registered Player</option>
                    <option value="audience">Guest Viewer (Audience)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition-all duration-200 active:scale-95 shadow-lg shadow-amber-500/10"
                >
                  🔓 Register & Log In
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 4. NOTIFICATION TOAST POPUPS */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-slate-900/90 border border-slate-700/60 text-slate-200 p-4 rounded-xl shadow-2xl backdrop-blur-md text-xs font-semibold animate-in slide-in-from-top-4 duration-300 flex items-center justify-between"
          >
            <span>{toast.message}</span>
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-slate-500 hover:text-slate-300 ml-4 font-bold"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Bottom Navigation Bar for Mobile Devices */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0b121f] border-t border-slate-900/80 px-2 py-2 flex items-center justify-around md:hidden backdrop-blur-md bg-opacity-95 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]">
        {[
          { id: '/', label: 'Compete', icon: '🏆', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
          { id: '/audience', label: 'Live Arena', icon: '📡', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
          { id: '/leaderboard', label: 'Talent', icon: '🏅', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
          { id: '/jobs', label: 'Jobs', icon: '💼', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] },
          { id: '/users', label: currentUser?.role === 'captain' ? 'Captain' : currentUser?.role === 'player' ? 'Profile' : 'Directory', icon: currentUser?.role === 'captain' ? '🛡️' : currentUser?.role === 'player' ? '🏃‍♂️' : '👥', roles: ['admin', 'organizer', 'captain', 'player', 'audience'] }
        ].map(item => {
          if (currentUser && !item.roles.includes(currentUser.role)) return null;
          const isActive = location.pathname === item.id;

          return (
            <Link
              key={item.id}
              to={item.id}
              className={`flex flex-col items-center gap-1.5 py-1 px-3 rounded-xl transition-all duration-205 ${
                isActive
                  ? 'text-amber-500 font-bold scale-105'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span className="text-[9px] font-bold tracking-wide leading-none">{item.label}</span>
            </Link>
          );
        })}
      </nav>

    </div>
  );
}

// Subcomponents for Routing and Listings
function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim() === 'admin') {
      onLogin('admin', 'admin', 'Super Admin Office');
    } else {
      setError('❌ Invalid Admin username. (Hint: use "admin")');
    }
  };

  return (
    <div className="flex items-center justify-center py-16 px-4 animate-in fade-in duration-350 premium-grid-bg rounded-3xl overflow-hidden min-h-[60vh] relative">
      {/* Glowing Orbs */}
      <div className="glow-orb-amber -top-16 -left-16"></div>
      <div className="glow-orb-purple -bottom-16 -right-16"></div>

      <div className="glass-panel max-w-md w-full rounded-3xl border border-slate-800/80 p-8 shadow-2xl bg-gradient-to-b from-[#0b121f] via-slate-950/95 to-amber-950/5 text-center relative z-10">
        <div className="text-center flex flex-col items-center gap-2 mb-6">
          <span className="text-5xl bg-gradient-to-br from-amber-400 to-amber-600 p-3 rounded-2xl shadow-xl shadow-amber-500/10 text-slate-950 mb-2">💻</span>
          <h2 className="text-lg font-black text-slate-100 uppercase tracking-widest">Admin Terminal</h2>
          <p className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">Secure Access Only</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 rounded-xl text-[10px] font-semibold text-center leading-normal">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Admin Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
              className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
              placeholder="Enter admin username"
            />
          </div>

          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Passcode (optional)</label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs transition-all duration-200 active:scale-95 shadow-lg shadow-amber-500/10 cursor-pointer"
          >
            ⚡ Initialize Admin Console
          </button>
        </form>

        {/* Quick Demo Login Option */}
        <div className="mt-6 p-4 rounded-2xl bg-slate-950/40 border border-slate-900 text-left flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Quick Demo Credentials</span>
            <span className="text-[8px] font-bold text-amber-500 uppercase tracking-wider bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">Preset</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setUsername('admin');
              setPasscode('admin123');
              setError('');
            }}
            className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-900 hover:border-amber-500/20 bg-slate-950/60 hover:bg-slate-900/40 transition-all text-xs"
          >
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-300">Super Admin Office</span>
              <span className="text-[9px] font-mono text-slate-500">username: admin</span>
            </div>
            <span className="text-[10px] text-amber-500 font-medium">⚡ Fill</span>
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-900/60 text-center">
          <button
            onClick={() => navigate('/')}
            className="text-[10px] text-slate-500 hover:text-slate-300 font-bold transition-colors cursor-pointer"
          >
            ← Return to Opportunities Hub
          </button>
        </div>
      </div>
    </div>
  );
}

function OrganizerLogin({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await api.loginOrganizer(email, password);
      onLoginSuccess(user);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center py-16 px-4 animate-in fade-in duration-350 premium-grid-bg rounded-3xl overflow-hidden min-h-[60vh] relative">
      {/* Glowing Orbs */}
      <div className="glow-orb-amber -top-16 -left-16"></div>
      <div className="glow-orb-purple -bottom-16 -right-16"></div>

      <div className="glass-panel max-w-md w-full rounded-3xl border border-slate-800/80 p-8 shadow-2xl bg-gradient-to-b from-[#0b121f] via-slate-950/95 to-amber-950/5 text-center relative z-10">
        <div className="text-center flex flex-col items-center gap-2 mb-6">
          <span className="text-5xl bg-gradient-to-br from-amber-400 to-amber-600 p-3 rounded-2xl shadow-xl shadow-amber-500/10 text-slate-950 mb-2">📢</span>
          <h2 className="text-lg font-black text-slate-100 uppercase tracking-widest">Organizer Console</h2>
          <p className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">Host Login</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/50 text-red-400 rounded-xl text-[10px] font-semibold text-center leading-normal">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
              placeholder="ramesh@nammaoorugame.in"
            />
          </div>

          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs transition-all duration-200 active:scale-95 shadow-lg shadow-amber-500/10 cursor-pointer"
          >
            {loading ? 'Authenticating...' : '⚡ Enter Organizer Console'}
          </button>
        </form>

        {/* Quick Demo Login Option */}
        <div className="mt-6 p-4 rounded-2xl bg-slate-950/40 border border-slate-900 text-left flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Quick Demo Credentials</span>
            <span className="text-[8px] font-bold text-amber-500 uppercase tracking-wider bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">Preset</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setEmail('ramesh@nammaoorugame.in');
              setPassword('ramesh123');
              setError('');
            }}
            className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-900 hover:border-amber-500/20 bg-slate-950/60 hover:bg-slate-900/40 transition-all text-xs"
          >
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-300">Ramesh Kumar (Organizer)</span>
              <span className="text-[9px] font-mono text-slate-500">ramesh@nammaoorugame.in / ramesh123</span>
            </div>
            <span className="text-[10px] text-amber-500 font-medium">⚡ Fill</span>
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-900/60 text-center">
          <button
            onClick={() => navigate('/')}
            className="text-[10px] text-slate-500 hover:text-slate-300 font-bold transition-colors cursor-pointer"
          >
            ← Return to Opportunities Hub
          </button>
        </div>
      </div>
    </div>
  );
}

function AccessDenied({ requiredRole, onTriggerLogin }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-center py-20 animate-in fade-in duration-300">
      <div className="glass-panel max-w-md w-full rounded-3xl border border-slate-800 p-8 text-center flex flex-col items-center gap-5 bg-gradient-to-b from-slate-950 via-slate-900 to-red-950/10 shadow-2xl">
        <span className="text-5xl">🔒</span>
        <div>
          <h3 className="text-lg font-extrabold text-slate-200 uppercase tracking-wider">Access Restricted</h3>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            This dashboard is restricted to authorized <strong className="text-amber-500 uppercase">{requiredRole}</strong> accounts. 
            Please authenticate using credentials for this role to gain access.
          </p>
        </div>
        
        <div className="flex flex-col gap-3 w-full mt-2">
          <button
            onClick={onTriggerLogin}
            className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition-all active:scale-95 shadow-lg shadow-amber-500/10"
          >
            🔑 Authenticate / Switch Role
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold py-2.5 rounded-xl text-xs transition-colors active:scale-95"
          >
            🏠 Return to Home Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

function PlayersDirectory({ players }) {
  const [search, setSearch] = useState('');
  
  const filtered = players.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sport.toLowerCase().includes(search.toLowerCase()) ||
    (p.skills || []).some(s => s.toLowerCase().includes(search.toLowerCase()))
  );
  
  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-200 uppercase tracking-wider">Panchayat Players Directory</h2>
          <p className="text-xs text-slate-500 mt-0.5">Active players registered in Panchayat tournaments.</p>
        </div>
        
        <div className="relative max-w-xs w-full">
          <input
            type="text"
            placeholder="Search players, sports, skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/60 border border-slate-800 rounded-xl py-2 px-4 pl-9 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
          <span className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-500 text-xs">🔍</span>
        </div>
      </div>
      
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(p => (
            <div key={p._id} className="glass-panel border border-slate-850 rounded-2xl p-5 flex items-center justify-between bg-gradient-to-tr from-slate-950 via-[#0e1422]/40 to-slate-950/20 shadow-lg">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full border border-slate-800 bg-slate-900/80 flex items-center justify-center font-bold text-sm text-amber-400 uppercase font-mono overflow-hidden">
                  {p.photoUrl ? (
                    <img src={p.photoUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    p.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-200 block truncate max-w-[150px]">{p.name}</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">{p.age} Yrs • {p.sport}</span>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {p.skills?.slice(0, 2).map(skill => (
                      <span key={skill} className="px-1.5 py-0.5 rounded text-[8px] font-semibold bg-slate-900 text-slate-400 border border-slate-800">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col items-end gap-1.5">
                <span className={`text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                  p.checkedIn 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}>
                  {p.checkedIn ? 'Checked-In' : 'Pending'}
                </span>
                <span className="text-[8px] text-slate-600 font-mono block tracking-wider">{p.qrString?.split('-').pop()}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 glass-panel rounded-2xl border border-dashed border-slate-850">
          <span className="text-3xl block mb-2">🏃‍♂️</span>
          <h4 className="font-bold text-slate-300 text-xs">No Players Found</h4>
          <p className="text-slate-500 text-[10px] mt-1">Try resetting your search query.</p>
        </div>
      )}
    </div>
  );
}

