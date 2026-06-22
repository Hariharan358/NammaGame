import React from 'react';

export default function Charts({ data = {} }) {
  // Mock data for analytics
  const sportsCount = data.sportsCount || {
    Cricket: 5,
    Kabaddi: 3,
    Volleyball: 2,
    Football: 4
  };

  const monthlyRegistrations = data.monthlyRegistrations || [
    { month: 'Jan', count: 45 },
    { month: 'Feb', count: 70 },
    { month: 'Mar', count: 120 },
    { month: 'Apr', count: 180 },
    { month: 'May', count: 240 },
    { month: 'Jun', count: 310 }
  ];

  // SVG dimensions
  const lineChartWidth = 500;
  const lineChartHeight = 200;
  const padding = 30;

  // Calculate points for the line chart
  const maxReg = Math.max(...monthlyRegistrations.map(r => r.count));
  const points = monthlyRegistrations.map((item, index) => {
    const x = padding + (index * (lineChartWidth - 2 * padding)) / (monthlyRegistrations.length - 1);
    const y = lineChartHeight - padding - (item.count / maxReg) * (lineChartHeight - 2 * padding);
    return { x, y, ...item };
  });

  const pathD = points.reduce((acc, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x} ${lineChartHeight - padding} L ${points[0].x} ${lineChartHeight - padding} Z` 
    : '';

  // Max value for horizontal bars
  const maxSportCount = Math.max(...Object.values(sportsCount));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* 1. Sports Distribution Bar Chart */}
      <div className="glass-panel rounded-2xl border border-slate-800/80 p-5 flex flex-col">
        <h4 className="font-bold text-sm text-slate-300 mb-6 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500"></span> Sports Popularity (Tournaments Count)
        </h4>
        
        <div className="flex flex-col gap-4 justify-center flex-1">
          {Object.entries(sportsCount).map(([sport, count]) => {
            const percentage = (count / maxSportCount) * 100;
            const barColorClass = {
              Cricket: 'from-cyan-500 to-blue-600',
              Kabaddi: 'from-amber-400 to-orange-500',
              Volleyball: 'from-purple-500 to-indigo-600',
              Football: 'from-emerald-400 to-teal-600'
            }[sport] || 'from-slate-400 to-slate-600';

            return (
              <div key={sport} className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-300">{sport}</span>
                  <span className="text-slate-400 font-mono">{count} Tournament(s)</span>
                </div>
                <div className="h-3 w-full bg-slate-900/60 rounded-full overflow-hidden border border-slate-800/50">
                  <div
                    style={{ width: `${percentage}%` }}
                    className={`h-full bg-gradient-to-r ${barColorClass} rounded-full transition-all duration-1000 ease-out`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Monthly Registrations Line Chart */}
      <div className="glass-panel rounded-2xl border border-slate-800/80 p-5 flex flex-col">
        <h4 className="font-bold text-sm text-slate-300 mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Player Registrations (Growth)
        </h4>

        <div className="w-full overflow-hidden flex-1 flex items-center justify-center">
          <svg className="w-full h-auto" viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            <line x1={padding} y1={lineChartHeight - padding} x2={lineChartWidth - padding} y2={lineChartHeight - padding} stroke="#1e293b" strokeWidth="1" />
            <line x1={padding} y1={padding} x2={lineChartWidth - padding} y2={padding} stroke="#1e293b" strokeDasharray="3,3" strokeWidth="0.5" />
            <line x1={padding} y1={(lineChartHeight) / 2} x2={lineChartWidth - padding} y2={(lineChartHeight) / 2} stroke="#1e293b" strokeDasharray="3,3" strokeWidth="0.5" />

            {/* Filled Area */}
            {areaD && <path d={areaD} fill="url(#areaGrad)" />}

            {/* Line Path */}
            {pathD && <path d={pathD} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

            {/* Data Nodes & Labels */}
            {points.map((p, idx) => (
              <g key={idx}>
                {/* Outer Glow */}
                <circle cx={p.x} cy={p.y} r="5" fill="#a855f7" opacity="0.4" />
                {/* Node Center */}
                <circle cx={p.x} cy={p.y} r="3" fill="#ffffff" />
                
                {/* Value Text */}
                <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
                  {p.count}
                </text>
                
                {/* X-Axis Month */}
                <text x={p.x} y={lineChartHeight - 12} textAnchor="middle" fill="#64748b" fontSize="8" fontWeight="semibold" fontFamily="sans-serif">
                  {p.month}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

    </div>
  );
}
