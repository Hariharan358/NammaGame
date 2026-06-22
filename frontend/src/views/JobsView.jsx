import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function JobsView({ user }) {
  const [selectedJob, setSelectedJob] = useState(null);
  const [experience, setExperience] = useState('');
  const [achievements, setAchievements] = useState('');
  const [phone, setPhone] = useState('');
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  const [jobsList, setJobsList] = useState([]);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const j = await api.getJobs();
        setJobsList(j);
      } catch (err) {
        console.error('Failed to fetch jobs:', err);
      }
    };
    fetchJobs();
  }, []);

  const handleApplyClick = (job) => {
    setSelectedJob(job);
    setPhone('');
    setExperience('');
    setAchievements('');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!phone) return;

    try {
      const userId = user ? user._id : 'audience_user';
      await api.applyForJob(selectedJob._id || selectedJob.id, userId, {
        phone,
        experience,
        achievements
      });

      setAppliedJobs(prev => [...prev, selectedJob._id || selectedJob.id]);
      setShowSuccessOverlay(true);
    } catch (err) {
      console.error(err);
      alert('Failed to submit application: ' + err.message);
    }
  };

  const closeSuccessOverlay = () => {
    setShowSuccessOverlay(false);
    setSelectedJob(null);
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      
      {/* Intro Header */}
      <div className="border-b border-slate-900 pb-4">
        <h2 className="text-lg font-bold text-slate-200 uppercase tracking-wider">Scouting Board & Careers</h2>
        <p className="text-xs text-slate-500 mt-0.5">Explore local government sports positions, match referee jobs, and professional sports trials.</p>
      </div>

      {/* Opportunity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {jobsList.map(job => {
          const isApplied = appliedJobs.includes(job._id || job.id);
          
          return (
            <div key={job._id || job.id} className="glass-panel border border-slate-850 rounded-3xl p-6 flex flex-col justify-between gap-5 bg-gradient-to-br from-[#0c1220] via-slate-950/60 to-slate-950/20 shadow-xl group">
              <div>
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-md">
                      {job.category}
                    </span>
                    <h3 className="font-extrabold text-base text-slate-200 mt-2 leading-snug group-hover:text-amber-400 transition-colors">
                      {job.title}
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">Due: {job.deadline}</span>
                </div>

                <p className="text-slate-400 text-xs mt-3 leading-relaxed">
                  {job.desc}
                </p>

                <div className="grid grid-cols-2 gap-3 text-[10px] text-slate-500 mt-5 border-t border-slate-900/60 pt-4 font-mono">
                  <div>Org: <strong className="text-slate-300 font-sans">{job.org}</strong></div>
                  <div>Incentive: <strong className="text-amber-500 font-sans">{job.reward}</strong></div>
                  <div>Location: <strong className="text-slate-300 font-sans">{job.location}</strong></div>
                  <div>Eligible: <strong className="text-slate-300 font-sans">{job.eligibility}</strong></div>
                </div>
              </div>

              {isApplied ? (
                <div className="w-full text-center py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-bold uppercase tracking-wider select-none">
                  ✓ Applied Successfully
                </div>
              ) : (
                <button
                  onClick={() => handleApplyClick(job)}
                  className="w-full py-2 bg-slate-900 border border-slate-850 hover:border-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all duration-200 active:scale-98"
                >
                  🚀 Apply For Opportunity
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Application Form Modal */}
      {selectedJob && !showSuccessOverlay && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md rounded-3xl border border-slate-800 p-6 shadow-2xl animate-in zoom-in duration-200">
            
            <div className="flex justify-between items-center border-b border-slate-900 pb-4 mb-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-wider">Application Form</h3>
                <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">{selectedJob.title}</span>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="text-slate-500 hover:text-slate-200 text-xs font-bold font-mono border border-slate-900 p-1.5 rounded-lg"
              >
                ESC
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Contact Phone</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Sports Background & Experience</label>
                <textarea
                  required
                  rows="3"
                  placeholder="Describe your active playing years, positions, or training..."
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50 resize-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Key Achievements / Awards</label>
                <input
                  type="text"
                  placeholder="e.g. Best Raider in Panchayat Cup, school gold medal"
                  value={achievements}
                  onChange={(e) => setAchievements(e.target.value)}
                  className="bg-slate-950/80 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition-all duration-200 active:scale-95 shadow-lg shadow-amber-500/10"
              >
                📝 Submit Application
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success Modal Overlay */}
      {showSuccessOverlay && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-sm rounded-3xl border border-slate-800 p-8 text-center flex flex-col items-center gap-5 shadow-2xl animate-in zoom-in duration-200">
            <span className="text-5xl">🎉</span>
            <div>
              <h3 className="text-base font-extrabold text-slate-200 uppercase tracking-wider">Application Received</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Your application details and NammaOoruGame profile statistics have been forwarded to the scouts of <strong>{selectedJob.org}</strong>. 
                They will contact you soon.
              </p>
            </div>
            <button
              onClick={closeSuccessOverlay}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 rounded-xl text-xs transition-all active:scale-95"
            >
              Okay, Awesome
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
