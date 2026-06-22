import React, { useState, useEffect } from 'react';
import { api } from '../api';
import UpiModal from '../components/UpiModal';

export default function CaptainView({ user, tournaments = [], players = [], teams = [], onRefreshGlobalState }) {
  const [captainTeams, setCaptainTeams] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [teamName, setTeamName] = useState('');
  const [teamSport, setTeamSport] = useState('Cricket');

  // Payment states
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [selectedTeamForPay, setSelectedTeamForPay] = useState(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchCaptainTeams();
    }
  }, [user, teams]);

  const fetchCaptainTeams = () => {
    setIsLoading(true);
    // Filter teams locally for fast UI updates, fallback to API
    const filtered = teams.filter(t => t.captainId === user._id);
    setCaptainTeams(filtered);
    setIsLoading(false);
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setError('');
    if (!teamName) return;

    try {
      const newTeam = await api.createTeam({
        name: teamName,
        captainId: user._id,
        sport: teamSport
      });
      setTeamName('');
      setIsCreatingTeam(false);
      if (onRefreshGlobalState) onRefreshGlobalState();
    } catch (err) {
      setError(err.message || 'Failed to create team');
    }
  };

  const handleInvitePlayer = async (teamId, playerId) => {
    try {
      const team = teams.find(t => t._id === teamId);
      if (!team) return;

      const roster = team.players || [];
      if (roster.includes(playerId)) return;

      const updatedRoster = [...roster, playerId];
      await api.updateTeamRoster(teamId, updatedRoster);
      if (onRefreshGlobalState) onRefreshGlobalState();
    } catch (err) {
      console.error(err);
      alert('Could not add player to team');
    }
  };

  const handleRemovePlayer = async (teamId, playerId) => {
    try {
      const team = teams.find(t => t._id === teamId);
      if (!team) return;

      const roster = (team.players || []).filter(id => id !== playerId);
      await api.updateTeamRoster(teamId, roster);
      if (onRefreshGlobalState) onRefreshGlobalState();
    } catch (err) {
      console.error(err);
      alert('Could not remove player');
    }
  };

  const triggerRegistration = (team, tournament) => {
    setSelectedTeamForPay(team);
    setSelectedTournament(tournament);
    setIsPayModalOpen(true);
  };

  const handlePaymentSuccess = async (txnId) => {
    try {
      await api.registerTeamForTournament(selectedTeamForPay._id, selectedTournament._id, txnId);
      setIsPayModalOpen(false);
      setSelectedTournament(null);
      setSelectedTeamForPay(null);
      if (onRefreshGlobalState) onRefreshGlobalState();
    } catch (err) {
      console.error(err);
      alert('Tournament registration failed: ' + err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">
      
      {/* 1. Left Side: Teams creation and management */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        
        {/* Teams List */}
        <div className="glass-panel border border-slate-800/80 rounded-3xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-extrabold text-base text-slate-200">My Sports Teams</h3>
            {!isCreatingTeam && (
              <button
                onClick={() => setIsCreatingTeam(true)}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-1.5 px-3 rounded-lg text-xs transition-colors active:scale-95"
              >
                + Create Team
              </button>
            )}
          </div>

          {isCreatingTeam && (
            <form onSubmit={handleCreateTeam} className="bg-slate-900/40 border border-slate-800 p-4 rounded-2xl mb-6 flex flex-col gap-4 animate-in slide-in-from-top-4 duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold">Team Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sher-e-Punjab"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold">Sport type</label>
                  <select
                    value={teamSport}
                    onChange={(e) => setTeamSport(e.target.value)}
                    className="bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Cricket">Cricket</option>
                    <option value="Kabaddi">Kabaddi</option>
                    <option value="Volleyball">Volleyball</option>
                    <option value="Football">Football</option>
                  </select>
                </div>
              </div>
              
              {error && <p className="text-red-400 text-xs font-semibold">{error}</p>}

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setIsCreatingTeam(false)}
                  className="bg-slate-850 hover:bg-slate-800 text-slate-400 font-bold py-1.5 px-3 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-1.5 px-4 rounded-lg text-xs transition-colors"
                >
                  Create
                </button>
              </div>
            </form>
          )}

          {captainTeams.length > 0 ? (
            <div className="flex flex-col gap-6">
              {captainTeams.map(team => {
                // Get player profiles of team roster
                const teamRoster = (team.players || []).map(pId => players.find(p => p._id === pId)).filter(Boolean);
                // Filter other players to invite (same sport, not in team yet)
                const recruitablePlayers = players.filter(p => p.sport === team.sport && !(team.players || []).includes(p._id));

                return (
                  <div key={team._id} className="border border-slate-800 p-4 rounded-2xl bg-slate-900/10 flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-200">{team.name}</h4>
                        <span className={`sport-tag sport-tag-${team.sport.toLowerCase()} mt-1.5 inline-block`}>
                          {team.sport}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">
                        Roster: {teamRoster.length} Players
                      </span>
                    </div>

                    {/* Roster display */}
                    <div className="flex flex-col gap-2 mt-2">
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Team Roster</span>
                      {teamRoster.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {teamRoster.map(player => (
                            <div key={player._id} className="flex items-center justify-between bg-slate-950/40 border border-slate-850 p-2 rounded-xl">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-slate-800 overflow-hidden text-[8px] flex items-center justify-center font-bold font-mono">
                                  {player.photoUrl ? (
                                    <img src={player.photoUrl} alt="Avatar" className="w-full h-full object-cover" />
                                  ) : (
                                    player.name.slice(0,2).toUpperCase()
                                  )}
                                </div>
                                <span className="text-xs text-slate-300 font-medium">{player.name}</span>
                              </div>
                              {player.userId !== user._id && (
                                <button
                                  onClick={() => handleRemovePlayer(team._id, player._id)}
                                  className="text-red-400 hover:text-red-300 text-[10px] px-1.5 py-0.5"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-slate-500">Roster is empty. Recruit players below.</p>
                      )}
                    </div>

                    {/* Recruitable players */}
                    {recruitablePlayers.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-800/60 flex flex-col gap-2">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Recruit Players</span>
                        <div className="flex flex-wrap gap-1.5">
                          {recruitablePlayers.map(player => (
                            <button
                              key={player._id}
                              onClick={() => handleInvitePlayer(team._id, player._id)}
                              className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 px-2.5 py-1 rounded-xl text-[10px] font-medium transition-colors flex items-center gap-1 active:scale-95"
                            >
                              <span>+</span> {player.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-500 text-xs">
              No teams created yet. Click "+ Create Team" to setup your roster.
            </div>
          )}
        </div>
      </div>

      {/* 2. Right Side: Tournament Registration */}
      <div className="lg:col-span-1 flex flex-col gap-6">
        <div className="glass-panel border border-slate-800/80 rounded-3xl p-6">
          <h3 className="font-extrabold text-base text-slate-200 mb-6">Tournament Registry</h3>

          {captainTeams.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              Create a team first to check eligible tournaments.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {captainTeams.map(team => {
                // Find open tournaments matching the team's sport
                const openTours = tournaments.filter(
                  t => t.sport === team.sport && t.approved && t.status === 'registration_open'
                );

                return (
                  <div key={team._id} className="flex flex-col gap-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-900 px-2.5 py-1 rounded w-fit border border-slate-800">
                      Eligible: {team.name}
                    </span>

                    {openTours.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {openTours.map(tour => {
                          const isRegistered = team.tournaments?.includes(tour._id);
                          const isPaid = team.paymentStatus?.[tour._id] === 'paid';

                          return (
                            <div key={tour._id} className="border border-slate-850 p-3.5 rounded-2xl bg-slate-950/20 flex flex-col justify-between gap-3">
                              <div>
                                <h5 className="font-bold text-xs text-slate-200 leading-tight">{tour.name}</h5>
                                <div className="flex justify-between items-center text-[10px] text-slate-500 mt-2 font-mono">
                                  <span>Fee: ₹{tour.registrationFee}</span>
                                  <span>Date: {tour.startDate}</span>
                                </div>
                              </div>

                              {isRegistered ? (
                                <span className={`text-[10px] font-bold text-center py-1.5 rounded-lg border uppercase tracking-wider ${
                                  isPaid 
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                }`}>
                                  {isPaid ? 'Registered & Paid' : 'Awaiting Payment'}
                                </span>
                              ) : (
                                <button
                                  onClick={() => triggerRegistration(team, tour)}
                                  className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-1.5 rounded-lg text-[10px] transition-colors active:scale-95"
                                >
                                  Register Team
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 py-1 pl-1">
                        No active tournaments open for {team.sport} registrations.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* UPI Payment Modal */}
      <UpiModal
        isOpen={isPayModalOpen}
        onClose={() => {
          setIsPayModalOpen(false);
          setSelectedTournament(null);
          setSelectedTeamForPay(null);
        }}
        tournament={selectedTournament}
        onPaymentSuccess={handlePaymentSuccess}
      />

    </div>
  );
}
