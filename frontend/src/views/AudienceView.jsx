import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Bracket from '../components/Bracket';
import PointsTable from '../components/PointsTable';

export default function AudienceView({ tournaments = [], matches = [], teams = [] }) {
  const [searchParams] = useSearchParams();
  const queryTourId = searchParams.get('tournamentId');
  const [selectedTourId, setSelectedTourId] = useState(queryTourId || '');
  const [activeTab, setActiveTab] = useState(queryTourId ? 'schedule' : 'scores'); // 'scores' | 'schedule' | 'gallery'

  useEffect(() => {
    if (queryTourId) {
      setSelectedTourId(queryTourId);
      setActiveTab('schedule');
    }
  }, [queryTourId]);

  // Filter matches
  const liveMatches = matches.filter(m => m.status === 'live');
  const upcomingMatches = matches.filter(m => m.status === 'scheduled');
  const pastMatches = matches.filter(m => m.status === 'completed');

  // Find selected tournament metadata
  const selectedTour = tournaments.find(t => t._id === selectedTourId) || tournaments.filter(t => t.approved)[0];

  // Mock media gallery list
  const galleryItems = [
    { id: 1, title: 'Final Raid Clash', caption: 'Thrilling raid point scored in the final minutes of Kabaddi Dangal.', sport: 'Kabaddi', src: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=400&auto=format&fit=crop' },
    { id: 2, title: 'Victory Parade', caption: 'Sher-e-Punjab captain Dhoni lifting the local Panchayat Cup.', sport: 'Cricket', src: 'https://images.unsplash.com/photo-1540747737956-378724044282?q=80&w=400&auto=format&fit=crop' },
    { id: 3, title: 'Block defense shot', caption: 'A solid double-block defense in the Volleyball League tournament.', sport: 'Volleyball', src: 'https://images.unsplash.com/photo-1592656094267-764a45159575?q=80&w=400&auto=format&fit=crop' },
    { id: 4, title: 'Local Arena Crowd', caption: 'Villagers gathered to cheer on local players under the sunset.', sport: 'Football', src: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=400&auto=format&fit=crop' }
  ];

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      
      {/* Tab controls */}
      <div className="flex gap-2 border-b border-slate-900 pb-2">
        {[
          { id: 'scores', label: '🔴 Live Scoreboards' },
          { id: 'schedule', label: '📅 Match Standings & Fixtures' },
          { id: 'gallery', label: '📸 Highlights Gallery' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-3 rounded-xl text-xs font-bold transition-all duration-200 active:scale-95 border ${
              activeTab === tab.id
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 font-bold shadow-md shadow-amber-500/5'
                : 'bg-slate-950/40 border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: LIVE SCORES */}
      {activeTab === 'scores' && (
        <div className="flex flex-col gap-6">
          {liveMatches.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {liveMatches.map(match => (
                <div key={match._id} className="glass-panel border border-red-500/15 rounded-3xl p-6 flex flex-col gap-6 relative overflow-hidden bg-gradient-to-br from-[#0c0f18] to-red-950/5 shadow-2xl">
                  {/* Glowing live indicator top right */}
                  <span className="absolute top-4 right-4 live-pulse text-[10px] font-extrabold uppercase tracking-widest text-red-400 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20">
                    Live
                  </span>

                  <div>
                    <span className="text-[10px] font-bold text-slate-500 font-mono tracking-wider block uppercase">
                      {tournaments.find(t => t._id === match.tournamentId)?.name || 'Local Tournament'}
                    </span>
                    <span className={`sport-tag sport-tag-${match.sport.toLowerCase()} mt-2 inline-block`}>
                      {match.sport}
                    </span>
                  </div>

                  {/* Main Score panel */}
                  <div className="flex justify-between items-center px-4 py-3 bg-[#060a12]/50 border border-slate-900 rounded-2xl">
                    <div className="text-center flex-1">
                      <span className="text-xs font-bold text-slate-200 block truncate">{match.teamA.name}</span>
                      <span className="text-5xl font-extrabold font-mono text-amber-400 mt-2 block tracking-tighter">{match.teamA.score}</span>
                      {match.sport === 'Kabaddi' && (
                        <span className="text-[10px] text-slate-500 font-mono block mt-1.5 bg-slate-950/30 px-2 py-0.5 rounded-md w-fit mx-auto border border-slate-900">
                          R: {match.teamA.stats?.raids || 0} | T: {match.teamA.stats?.tackles || 0}
                        </span>
                      )}
                      {match.sport === 'Cricket' && (
                        <span className="text-[10px] text-slate-500 font-mono block mt-1.5 bg-slate-950/30 px-2 py-0.5 rounded-md w-fit mx-auto border border-slate-900">
                          R: {match.teamA.stats?.runs || 0} | W: {match.teamA.stats?.wickets || 0}
                        </span>
                      )}
                    </div>
                    
                    <span className="text-slate-700 font-black text-sm italic px-4 select-none">VS</span>

                    <div className="text-center flex-1">
                      <span className="text-xs font-bold text-slate-200 block truncate">{match.teamB.name}</span>
                      <span className="text-5xl font-extrabold font-mono text-amber-400 mt-2 block tracking-tighter">{match.teamB.score}</span>
                      {match.sport === 'Kabaddi' && (
                        <span className="text-[10px] text-slate-500 font-mono block mt-1.5 bg-slate-950/30 px-2 py-0.5 rounded-md w-fit mx-auto border border-slate-900">
                          R: {match.teamB.stats?.raids || 0} | T: {match.teamB.stats?.tackles || 0}
                        </span>
                      )}
                      {match.sport === 'Cricket' && (
                        <span className="text-[10px] text-slate-500 font-mono block mt-1.5 bg-slate-950/30 px-2 py-0.5 rounded-md w-fit mx-auto border border-slate-900">
                          R: {match.teamB.stats?.runs || 0} | W: {match.teamB.stats?.wickets || 0}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Real-time commentary event list */}
                  <div className="flex flex-col gap-2.5">
                    <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">🎙️ Commentary Logs</span>
                    <div className="bg-slate-950/80 rounded-2xl p-4 max-h-[140px] overflow-y-auto border border-slate-900/60 flex flex-col gap-2 font-mono scrollbar-thin">
                      {(match.events || []).slice(-4).reverse().map((evt, idx) => (
                        <div key={idx} className="flex gap-2.5 text-[10px] items-start border-b border-slate-900/50 pb-1.5 last:border-0 last:pb-0">
                          <span className="text-amber-500/80 font-bold shrink-0">[{evt.time}]</span>
                          <span className="text-slate-300 leading-normal">{evt.message}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 glass-panel border border-slate-800/80 rounded-3xl max-w-xl mx-auto w-full">
              <span className="text-4xl block mb-3">📡</span>
              <p className="text-slate-300 text-sm font-bold">No Matches are currently Live</p>
              <p className="text-slate-500 text-xs mt-1.5">Please check back during local tournament hours!</p>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: DETAILED SCHEDULES */}
      {activeTab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left panel: Brackets / League Standings select */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="glass-panel rounded-3xl border border-slate-800 p-6 flex flex-col gap-6 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h3 className="font-extrabold text-base text-slate-200">Draws & Table Standings</h3>
                
                <select
                  value={selectedTourId}
                  onChange={(e) => setSelectedTourId(e.target.value)}
                  className="bg-slate-900 border border-slate-850 hover:border-slate-800 rounded-xl py-2 px-4 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="">-- Choose Tournament --</option>
                  {tournaments.filter(t => t.approved).map(t => (
                    <option key={t._id} value={t._id}>{t.name} ({t.sport})</option>
                  ))}
                </select>
              </div>

              {selectedTour ? (
                <div>
                  <div className="flex justify-between items-center mb-6 bg-slate-950/40 px-4 py-2.5 rounded-xl border border-slate-900 text-xs">
                    <span className="text-slate-400">Format: <strong className="capitalize text-amber-500 font-bold">{selectedTour.format}</strong></span>
                    <span className="text-slate-400">Status: <strong className="capitalize text-emerald-400 font-bold">{selectedTour.status.replace('_', ' ')}</strong></span>
                  </div>

                  {selectedTour.format === 'knockout' ? (
                    <Bracket tournamentId={selectedTour._id} matches={matches} />
                  ) : (
                    <PointsTable tournamentId={selectedTour._id} matches={matches} />
                  )}
                </div>
              ) : (
                <div className="text-center py-16 text-slate-500 text-xs border border-dashed border-slate-850 rounded-2xl">
                  <span className="text-3xl block mb-2">🏅</span>
                  Select a tournament from the dropdown above to view live standings and fixture layouts.
                </div>
              )}
            </div>
          </div>

          {/* Right panel: Static match listing grids */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className="glass-panel rounded-3xl border border-slate-800 p-6 flex flex-col gap-5 bg-gradient-to-br from-[#0c0f18] to-slate-950/20">
              
              <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-widest border-b border-slate-850 pb-2">
                📅 Upcoming Matches
              </h4>
              
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                {upcomingMatches.length > 0 ? (
                  upcomingMatches.map(m => (
                    <div key={m._id} className="border border-slate-900 p-3.5 rounded-xl bg-slate-950/40 text-xs flex flex-col gap-2 hover:border-slate-800 transition-colors">
                      <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                        <span className="font-bold text-amber-500/80">Round {m.round}</span>
                        <span>{m.date}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-200 font-bold">
                        <span className="truncate max-w-[100px]">{m.teamA.name}</span>
                        <span className="text-[9px] text-slate-600 uppercase font-black shrink-0 px-1">VS</span>
                        <span className="truncate max-w-[100px]">{m.teamB.name}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 text-[10px] py-6 text-center italic">No upcoming matches scheduled.</p>
                )}
              </div>

              <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-widest border-b border-slate-850 pb-2 pt-2 mt-2">
                🏆 Ended Results
              </h4>
              
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                {pastMatches.length > 0 ? (
                  pastMatches.map(m => (
                    <div key={m._id} className="border border-slate-900 p-3.5 rounded-xl bg-slate-950/40 text-xs flex flex-col gap-2">
                      <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                        <span>Round {m.round} ({m.sport})</span>
                        <span className="text-emerald-400 font-extrabold uppercase">Finished</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`truncate max-w-[105px] font-semibold ${m.winner === m.teamA.id ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                          {m.teamA.name} <strong className="font-mono text-[10px] text-slate-500">({m.teamA.score})</strong>
                        </span>
                        <span className="text-[8px] text-slate-600 font-bold shrink-0">vs</span>
                        <span className={`truncate max-w-[105px] font-semibold ${m.winner === m.teamB.id ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                          {m.teamB.name} <strong className="font-mono text-[10px] text-slate-500">({m.teamB.score})</strong>
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 text-[10px] py-6 text-center italic">No tournament results concluded yet.</p>
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB CONTENT: HIGHLIGHTS GALLERY */}
      {activeTab === 'gallery' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {galleryItems.map(item => (
            <div key={item.id} className="glass-panel-interactive rounded-3xl border border-slate-850 overflow-hidden flex flex-col justify-between shadow-xl group bg-[#0b121f]">
              <div className="relative h-44 bg-slate-900 overflow-hidden">
                <img 
                  src={item.src} 
                  alt={item.title} 
                  className="w-full h-full object-cover opacity-70 group-hover:scale-105 transition-transform duration-500 ease-out" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b121f] via-transparent to-transparent" />
                <span className={`absolute bottom-3 left-3 sport-tag sport-tag-${item.sport.toLowerCase()}`}>
                  {item.sport}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-200 leading-snug mb-2 group-hover:text-amber-400 transition-colors">{item.title}</h4>
                  <p className="text-slate-400 text-[10px] leading-relaxed">{item.caption}</p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-900/60 flex justify-between items-center text-[10px] text-slate-500">
                  <span className="font-medium">📸 Panchayat Media Desk</span>
                  <span className="font-mono font-semibold">June 2026</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
