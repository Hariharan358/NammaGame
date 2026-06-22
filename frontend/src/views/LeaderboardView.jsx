import React, { useState } from 'react';

export default function LeaderboardView({ players = [], teams = [] }) {
  const [activeTab, setActiveTab] = useState('players'); // 'players' | 'teams'
  const [selectedSport, setSelectedSport] = useState('All');

  const sports = ['All', 'Cricket', 'Kabaddi', 'Volleyball', 'Football'];

  // Helper to calculate score/points dynamically for sorting players
  const getSortMetricValue = (player) => {
    const stats = player.stats || {};
    if (player.sport === 'Cricket') return stats.runs || 0;
    if (player.sport === 'Kabaddi') return stats.points || (stats.raids || 0) + (stats.tackles || 0);
    if (player.sport === 'Volleyball') return stats.sets || 0;
    if (player.sport === 'Football') return stats.goals || 0;
    return 0;
  };

  const getMetricLabel = (sport) => {
    if (sport === 'Cricket') return 'Runs';
    if (sport === 'Kabaddi') return 'Points';
    if (sport === 'Volleyball') return 'Sets Won';
    if (sport === 'Football') return 'Goals';
    return 'Activity Score';
  };

  // Filter and sort players dynamically
  const sortedPlayers = players
    .filter(p => selectedSport === 'All' || p.sport === selectedSport)
    .map(p => ({
      ...p,
      sortValue: getSortMetricValue(p)
    }))
    .sort((a, b) => b.sortValue - a.sortValue);

  // Filter and sort teams dynamically
  const sortedTeams = teams
    .filter(t => selectedSport === 'All' || t.sport === selectedSport)
    .map(t => ({
      ...t,
      scoreValue: t.tournaments?.length * 3 + (t.paymentStatus ? Object.values(t.paymentStatus).filter(v => v === 'paid').length * 2 : 0) // dynamic scoring for demo
    }))
    .sort((a, b) => b.scoreValue - a.scoreValue);

  // Separate podium players (top 3) and runner ups
  const podiumPlayers = sortedPlayers.slice(0, 3);
  const listPlayers = sortedPlayers.slice(3);

  // Reorder podium to render as [2nd, 1st, 3rd] visually
  const visualPodium = [];
  if (podiumPlayers[1]) visualPodium.push({ rank: 2, ...podiumPlayers[1] });
  if (podiumPlayers[0]) visualPodium.push({ rank: 1, ...podiumPlayers[0] });
  if (podiumPlayers[2]) visualPodium.push({ rank: 3, ...podiumPlayers[2] });

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      
      {/* Page Selector Tabs */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between border-b border-slate-900 pb-4">
        <div className="flex gap-2">
          {[
            { id: 'players', label: '🏃‍♂️ Player Standings' },
            { id: 'teams', label: '🛡️ Team Rankings' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                activeTab === tab.id
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold'
                  : 'bg-slate-950/40 border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Sport Filters */}
        <div className="flex flex-wrap gap-1.5 bg-slate-950/40 p-1 rounded-xl border border-slate-900 w-fit">
          {sports.map(sport => (
            <button
              key={sport}
              onClick={() => setSelectedSport(sport)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                selectedSport === sport
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sport}
            </button>
          ))}
        </div>
      </div>

      {/* RENDER PLAYERS TAB */}
      {activeTab === 'players' && (
        <div className="flex flex-col gap-8">
          
          {/* Podium Display (Only show if at least 1 player is matched) */}
          {podiumPlayers.length > 0 ? (
            <div className="flex items-end justify-center gap-4 sm:gap-8 pt-8 max-w-2xl mx-auto w-full">
              {visualPodium.map(p => {
                const rankStyles = {
                  1: { height: 'h-40 sm:h-48', border: 'border-amber-500/30', badge: '🥇 1st', ring: 'ring-amber-500', color: 'from-amber-500/20 to-amber-950/5' },
                  2: { height: 'h-32 sm:h-36', border: 'border-slate-400/20', badge: '🥈 2nd', ring: 'ring-slate-400', color: 'from-slate-400/10 to-slate-950/5' },
                  3: { height: 'h-24 sm:h-28', border: 'border-amber-700/20', badge: '🥉 3rd', ring: 'ring-amber-700', color: 'from-amber-700/10 to-amber-950/5' }
                }[p.rank];

                return (
                  <div key={p._id} className="flex flex-col items-center flex-1 text-center min-w-0">
                    {/* Avatar circle */}
                    <div className={`relative w-14 sm:w-20 h-14 sm:h-20 rounded-full ring-4 ${rankStyles.ring} bg-slate-900 flex items-center justify-center font-bold text-slate-300 font-mono shadow-2xl overflow-hidden mb-3`}>
                      {p.photoUrl ? (
                        <img src={p.photoUrl} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        p.name.slice(0, 2).toUpperCase()
                      )}
                      
                      <span className="absolute bottom-0 inset-x-0 bg-slate-950/90 py-0.5 text-[8px] font-black tracking-wider uppercase">
                        {p.sport}
                      </span>
                    </div>

                    <span className="text-xs font-black text-slate-200 block truncate w-full px-1">{p.name}</span>
                    <span className="text-[10px] text-amber-500 font-extrabold font-mono mt-0.5">{p.sortValue} {getMetricLabel(p.sport)}</span>

                    {/* Podium Pillar */}
                    <div className={`w-full mt-4 rounded-t-3xl border border-b-0 ${rankStyles.border} bg-gradient-to-t ${rankStyles.color} flex flex-col justify-end pb-4 ${rankStyles.height}`}>
                      <span className="text-sm font-black text-slate-200 block tracking-widest">{rankStyles.badge}</span>
                      <span className="text-[9px] text-slate-500 block uppercase tracking-widest mt-1 font-mono">{p.skills?.slice(0, 1)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 glass-panel rounded-3xl border border-dashed border-slate-850 max-w-xl mx-auto w-full">
              <span className="text-4xl block mb-2">🏅</span>
              <h4 className="font-bold text-slate-300 text-sm">No Roster Athletes</h4>
              <p className="text-slate-500 text-xs mt-1">There are no players currently logged under the chosen sport filters.</p>
            </div>
          )}

          {/* Directory listing of other ranks */}
          {listPlayers.length > 0 && (
            <div className="glass-panel border border-slate-850 rounded-3xl overflow-hidden bg-gradient-to-b from-[#0b121f] to-slate-950/20">
              <div className="px-6 py-4 border-b border-slate-900/60 bg-slate-950/20 flex justify-between items-center text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                <span>Standing & Athlete</span>
                <span className="text-right">Metrics</span>
              </div>
              <div className="flex flex-col">
                {listPlayers.map((p, idx) => (
                  <div key={p._id} className="px-6 py-4 border-b border-slate-900/40 last:border-0 hover:bg-slate-900/20 flex justify-between items-center transition-colors">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono font-bold text-slate-500 text-xs w-5">{idx + 4}</span>
                      <div className="w-8 h-8 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center font-bold text-xs text-slate-300 uppercase font-mono overflow-hidden shrink-0">
                        {p.photoUrl ? (
                          <img src={p.photoUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          p.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="text-left min-w-0">
                        <span className="text-xs font-bold text-slate-200 block truncate">{p.name}</span>
                        <span className="text-[10px] text-slate-500 block leading-tight mt-0.5 font-medium">
                          {p.sport} • {p.skills?.slice(0, 2).join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-extrabold text-amber-400 font-mono block">{p.sortValue}</span>
                      <span className="text-[9px] text-slate-500 block uppercase tracking-wider mt-0.5">{getMetricLabel(p.sport)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* RENDER TEAMS TAB */}
      {activeTab === 'teams' && (
        <div className="flex flex-col gap-6">
          {sortedTeams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {sortedTeams.map((team, idx) => {
                const countPaidTours = team.paymentStatus 
                  ? Object.values(team.paymentStatus).filter(v => v === 'paid').length 
                  : 0;

                return (
                  <div key={team._id} className="glass-panel border border-slate-850 rounded-2xl p-5 flex justify-between items-center bg-gradient-to-tr from-slate-950 via-[#0e1422]/40 to-slate-950/20 shadow-lg">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex items-center justify-center font-black text-slate-500 text-sm font-mono w-6">
                        {idx === 0 ? '🏆' : `#${idx + 1}`}
                      </div>
                      
                      <div className="text-left min-w-0">
                        <h4 className="text-xs font-extrabold text-slate-200 block truncate">{team.name}</h4>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <span className={`sport-tag sport-tag-${team.sport.toLowerCase()}`}>{team.sport}</span>
                          <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-slate-900 border border-slate-800 text-slate-400">
                            {team.players?.length || 0} Players
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-extrabold text-amber-500 font-mono block">
                        {team.tournaments?.length || 0} Tournaments
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5 leading-none">
                        Approved: {countPaidTours}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 glass-panel rounded-3xl border border-dashed border-slate-850 max-w-xl mx-auto w-full">
              <span className="text-4xl block mb-2">🛡️</span>
              <h4 className="font-bold text-slate-300 text-xs">No Teams Found</h4>
              <p className="text-slate-500 text-xs mt-1">Verify that captains have registered teams under this sport classification.</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
