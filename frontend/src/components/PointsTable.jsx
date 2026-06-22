import React from 'react';

export default function PointsTable({ tournamentId, matches = [] }) {
  const tourMatches = matches.filter(m => m.tournamentId === tournamentId);

  // Accumulate standings
  const standings = {};

  tourMatches.forEach(m => {
    // Skip if team names are not initialized or match is not real
    if (!m.teamA.id || m.teamA.id === 'bye' || !m.teamB.id || m.teamB.id === 'bye') return;

    if (!standings[m.teamA.id]) {
      standings[m.teamA.id] = { id: m.teamA.id, name: m.teamA.name, p: 0, w: 0, d: 0, l: 0, sf: 0, sa: 0, pts: 0 };
    }
    if (!standings[m.teamB.id]) {
      standings[m.teamB.id] = { id: m.teamB.id, name: m.teamB.name, p: 0, w: 0, d: 0, l: 0, sf: 0, sa: 0, pts: 0 };
    }

    if (m.status === 'completed') {
      const tA = standings[m.teamA.id];
      const tB = standings[m.teamB.id];

      tA.p += 1;
      tB.p += 1;

      tA.sf += m.teamA.score || 0;
      tA.sa += m.teamB.score || 0;
      tB.sf += m.teamB.score || 0;
      tB.sa += m.teamA.score || 0;

      if (m.winner === 'draw') {
        tA.d += 1;
        tB.d += 1;
        tA.pts += 1;
        tB.pts += 1;
      } else if (m.winner === m.teamA.id) {
        tA.w += 1;
        tB.l += 1;
        tA.pts += 3;
      } else if (m.winner === m.teamB.id) {
        tB.w += 1;
        tA.l += 1;
        tB.pts += 3;
      }
    }
  });

  const sortedStandings = Object.values(standings).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts; // Primary: Points
    const diffA = a.sf - a.sa;
    const diffB = b.sf - b.sa;
    return diffB - diffA; // Secondary: Score Difference
  });

  if (sortedStandings.length === 0) {
    return (
      <div className="text-center py-8 glass-panel rounded-2xl">
        <p className="text-slate-400 text-sm">League standings will appear once matches conclude.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/50 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              <th className="py-3 px-4">Pos</th>
              <th className="py-3 px-4">Team</th>
              <th className="py-3 px-4 text-center">P</th>
              <th className="py-3 px-4 text-center text-emerald-400">W</th>
              <th className="py-3 px-4 text-center text-slate-400">D</th>
              <th className="py-3 px-4 text-center text-red-400">L</th>
              <th className="py-3 px-4 text-center">Score Diff</th>
              <th className="py-3 px-4 text-right text-amber-400 font-bold">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 text-xs">
            {sortedStandings.map((team, idx) => {
              const scoreDiff = team.sf - team.sa;
              const diffSign = scoreDiff > 0 ? '+' : '';
              
              return (
                <tr key={team.id} className="hover:bg-slate-800/25 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-4 font-semibold text-slate-200">{team.name}</td>
                  <td className="py-3 px-4 text-center font-mono text-slate-400">{team.p}</td>
                  <td className="py-3 px-4 text-center font-mono text-emerald-400">{team.w}</td>
                  <td className="py-3 px-4 text-center font-mono text-slate-500">{team.d}</td>
                  <td className="py-3 px-4 text-center font-mono text-red-400">{team.l}</td>
                  <td className={`py-3 px-4 text-center font-mono ${scoreDiff > 0 ? 'text-emerald-400' : (scoreDiff < 0 ? 'text-red-400' : 'text-slate-500')}`}>
                    {diffSign}{scoreDiff}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-amber-400 font-bold text-sm">{team.pts}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
