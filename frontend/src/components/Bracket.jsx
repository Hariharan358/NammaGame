import React from 'react';

export default function Bracket({ tournamentId, matches = [] }) {
  // Filter matches for this tournament
  const tourMatches = matches.filter(m => m.tournamentId === tournamentId);
  
  if (tourMatches.length === 0) {
    return (
      <div className="text-center py-12 glass-panel rounded-2xl">
        <p className="text-slate-400">No matches generated yet for this tournament.</p>
      </div>
    );
  }

  // Group matches by rounds
  const rounds = {};
  tourMatches.forEach(match => {
    const r = match.round || 1;
    if (!rounds[r]) rounds[r] = [];
    rounds[r].push(match);
  });

  const roundNumbers = Object.keys(rounds).map(Number).sort((a, b) => a - b);

  return (
    <div className="w-full overflow-x-auto py-6">
      <div className="flex items-stretch min-w-[700px] justify-around gap-8">
        {roundNumbers.map((roundNum, index) => (
          <div key={roundNum} className="flex flex-col justify-around gap-6 flex-1">
            <div className="text-center">
              <h4 className="text-sm font-semibold tracking-wider text-amber-400 uppercase">
                {roundNumbers.length === 1 ? 'Finals' : (index === roundNumbers.length - 1 ? 'Final' : `Round ${roundNum}`)}
              </h4>
              <p className="text-xs text-slate-500 mt-1">{rounds[roundNum].length} Match(es)</p>
            </div>
            
            <div className="flex flex-col justify-center gap-8 flex-1 py-4">
              {rounds[roundNum].map(match => {
                const isWinnerA = match.winner && match.winner === match.teamA.id;
                const isWinnerB = match.winner && match.winner === match.teamB.id;
                
                return (
                  <div key={match._id} className="relative group">
                    {/* Visual Bracket Connector lines */}
                    {index < roundNumbers.length - 1 && (
                      <div className="absolute top-1/2 -right-8 w-8 h-[2px] bg-slate-700 group-hover:bg-amber-500/50 transition-colors z-0" />
                    )}

                    <div className="glass-panel relative rounded-xl border border-slate-800 p-3 w-full max-w-[240px] mx-auto z-10 transition-all duration-300 group-hover:border-amber-500/30">
                      {/* Top banner if live */}
                      {match.status === 'live' && (
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-red-600 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse flex items-center gap-1 shadow-md z-20">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                          Live
                        </div>
                      )}
                      
                      {/* Team A */}
                      <div className={`flex justify-between items-center py-1 px-1.5 rounded ${isWinnerA ? 'bg-amber-500/10 text-amber-300 font-bold border-l-2 border-amber-400' : 'text-slate-300'}`}>
                        <span className="text-xs truncate max-w-[130px]">{match.teamA.name || 'TBD'}</span>
                        <span className="text-xs font-mono bg-slate-900/60 px-1.5 py-0.5 rounded">{match.teamA.score}</span>
                      </div>

                      {/* Divider */}
                      <div className="h-[1px] bg-slate-800/80 my-1" />

                      {/* Team B */}
                      <div className={`flex justify-between items-center py-1 px-1.5 rounded ${isWinnerB ? 'bg-amber-500/10 text-amber-300 font-bold border-l-2 border-amber-400' : 'text-slate-300'}`}>
                        <span className="text-xs truncate max-w-[130px]">{match.teamB.name || 'TBD'}</span>
                        <span className="text-xs font-mono bg-slate-900/60 px-1.5 py-0.5 rounded">{match.teamB.score}</span>
                      </div>
                      
                      {/* Match Meta */}
                      <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-800/60 text-[10px] text-slate-500">
                        <span>{match.sport}</span>
                        <span className={`uppercase font-semibold ${match.status === 'completed' ? 'text-emerald-400' : 'text-amber-500'}`}>
                          {match.status}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
