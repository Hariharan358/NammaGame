import React, { useState, useEffect } from 'react';
import { api } from '../api';
import Certificate from '../components/Certificate';

export default function PlayerView({ user, tournaments = [], teams = [], onRefreshGlobalState }) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [skills, setSkills] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.getPlayerProfile(user._id);
      if (data) {
        setProfile(data);
        setName(data.name || '');
        setAge(data.age || '');
        setSport(data.sport || 'Cricket');
        setSkills(data.skills ? data.skills.join(', ') : '');
        setPhotoPreview(data.photoUrl || '');
      } else {
        setProfile(null);
        setName(user.name || '');
        setAge('');
        setSport('Cricket');
        setSkills('');
        setPhotoPreview('');
      }
    } catch (err) {
      console.error(err);
      setError('Could not load profile details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('userId', user._id);
      formData.append('name', name);
      formData.append('age', age);
      formData.append('sport', sport);
      
      const skillsArray = skills.split(',').map(s => s.trim()).filter(Boolean);
      formData.append('skills', JSON.stringify(skillsArray));
      
      if (photoFile) {
        formData.append('photo', photoFile);
      } else if (profile?.photoUrl) {
        formData.append('photoUrl', profile.photoUrl);
      }

      const updatedProfile = await api.savePlayerProfile(formData);
      setProfile(updatedProfile);
      setIsEditing(false);
      if (onRefreshGlobalState) onRefreshGlobalState();
    } catch (err) {
      setError(err.message || 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  // Find tournaments won by this player's teams
  const getWonTournaments = () => {
    if (!profile) return [];
    
    // Find teams this player is in
    const playerTeams = teams.filter(t => t.players && t.players.includes(profile._id));
    const playerTeamIds = playerTeams.map(t => t._id);

    // Find tournaments won by those teams
    return tournaments.filter(tour => tour.status === 'completed' && playerTeamIds.includes(tour.winner));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
      </div>
    );
  }

  const wonTournaments = getWonTournaments();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">
      
      {/* 1. Main Profile Info Card */}
      <div className="lg:col-span-1 flex flex-col gap-6">
        <div className="glass-panel border border-slate-800/80 rounded-3xl p-6 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-r from-amber-500/20 to-orange-500/20 -z-10" />
          
          {/* Avatar Picture */}
          <div className="w-24 h-24 rounded-full border-4 border-slate-900 bg-slate-800 overflow-hidden mb-4 shadow-xl">
            {profile?.photoUrl ? (
              <img src={profile.photoUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-3xl font-bold font-mono">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <h2 className="font-extrabold text-lg text-slate-100">{profile ? profile.name : name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">@{user.username} • {profile ? `${profile.age} Years` : 'Profile Pending'}</p>
          
          {profile ? (
            <div className="flex flex-wrap gap-1.5 justify-center mt-3">
              <span className={`sport-tag sport-tag-${profile.sport.toLowerCase()}`}>{profile.sport}</span>
              {profile.skills?.map(skill => (
                <span key={skill} className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 border border-slate-800 text-slate-400">
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[10px] font-bold text-red-400 bg-red-400/10 border border-red-500/20 px-2 py-0.5 rounded-full mt-3">
              No Profile Setup
            </span>
          )}

          <div className="h-[1px] bg-slate-800 w-full my-5" />

          {/* Action Trigger Buttons */}
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors active:scale-95"
            >
              {profile ? 'Edit Profile Profile' : 'Setup Profile Profile'}
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(false)}
              className="w-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors active:scale-95"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* QR Code Check-in card */}
        {profile && (
          <div className="glass-panel border border-slate-800/80 rounded-3xl p-6 flex flex-col items-center text-center">
            <h4 className="font-bold text-xs text-slate-300 mb-3 tracking-wider uppercase">Venue Check-in QR</h4>
            
            <div className="bg-white p-3 rounded-2xl shadow-inner mb-3">
              {/* QR Mock code */}
              <svg className="w-32 h-32" viewBox="0 0 100 100">
                <rect width="100" height="100" fill="white" />
                <rect x="5" y="5" width="22" height="22" fill="#000" />
                <rect x="9" y="9" width="14" height="14" fill="white" />
                <rect x="73" y="5" width="22" height="22" fill="#000" />
                <rect x="77" y="9" width="14" height="14" fill="white" />
                <rect x="5" y="73" width="22" height="22" fill="#000" />
                <rect x="9" y="77" width="14" height="14" fill="white" />
                <rect x="40" y="40" width="20" height="20" fill="#000" />
                {/* Micro details */}
                <rect x="45" y="15" width="10" height="10" fill="#000" />
                <rect x="15" y="45" width="10" height="10" fill="#000" />
                <rect x="75" y="45" width="10" height="10" fill="#000" />
                <rect x="45" y="75" width="10" height="10" fill="#000" />
              </svg>
            </div>
            
            <span className="font-mono text-[10px] text-slate-500 font-bold tracking-widest">{profile.qrString}</span>
            <p className="text-[10px] text-slate-500 mt-2 max-w-[180px]">
              Present this QR code to the Tournament Organizer at the venue to check in.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs">
              <span className={`w-2 h-2 rounded-full ${profile.checkedIn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`} />
              <span className={profile.checkedIn ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                {profile.checkedIn ? 'Checked in at Venue' : 'Pending Check-in'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Form panel / Player Details */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        {isEditing ? (
          /* Profile Editor View */
          <div className="glass-panel border border-slate-800/80 rounded-3xl p-6">
            <h3 className="font-extrabold text-base text-slate-200 mb-6">Edit Player Profile</h3>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold">Age</label>
                  <input
                    type="number"
                    required
                    min="10"
                    max="60"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold">Preferred Sport</label>
                  <select
                    value={sport}
                    onChange={(e) => setSport(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                  >
                    <option value="Cricket">Cricket</option>
                    <option value="Kabaddi">Kabaddi</option>
                    <option value="Volleyball">Volleyball</option>
                    <option value="Football">Football</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-semibold">Skills (Comma separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. Raider, Defender, Batsman, Bowler"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              {/* Photo Upload */}
              <div className="flex flex-col gap-2">
                <label className="text-xs text-slate-400 font-semibold">Profile Photo (Cloudinary Upload)</label>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center text-slate-500">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      '📸'
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-amber-500/10 file:text-amber-400 hover:file:bg-amber-500/20 file:cursor-pointer"
                  />
                </div>
              </div>

              {error && <p className="text-red-400 text-xs font-semibold">{error}</p>}

              <button
                type="submit"
                disabled={isSaving}
                className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl transition-all duration-200 text-xs active:scale-95 mt-2"
              >
                {isSaving ? 'Uploading to Database...' : 'Save Profile Profile'}
              </button>
            </form>
          </div>
        ) : profile ? (
          /* Profile Details and Stats View */
          <div className="flex flex-col gap-6">
            
            {/* Player Metrics Card */}
            <div className="glass-panel border border-slate-800/80 rounded-3xl p-6">
              <h3 className="font-extrabold text-base text-slate-200 mb-6 flex items-center gap-2">
                📊 {profile.sport} Match Metrics
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Matches Played</span>
                  <span className="text-2xl font-extrabold text-slate-200 font-mono mt-1">{profile.stats?.matches || 0}</span>
                </div>

                {profile.sport === 'Cricket' && (
                  <>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Runs Scored</span>
                      <span className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{profile.stats?.runs || 0}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Wickets Taken</span>
                      <span className="text-2xl font-extrabold text-cyan-400 font-mono mt-1">{profile.stats?.wickets || 0}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Batting Avg</span>
                      <span className="text-2xl font-extrabold text-slate-200 font-mono mt-1">
                        {profile.stats?.matches > 0 ? (profile.stats.runs / profile.stats.matches).toFixed(1) : '-'}
                      </span>
                    </div>
                  </>
                )}

                {profile.sport === 'Kabaddi' && (
                  <>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Raid Points</span>
                      <span className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{profile.stats?.raids || 0}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Tackle Points</span>
                      <span className="text-2xl font-extrabold text-cyan-400 font-mono mt-1">{profile.stats?.tackles || 0}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Total Points</span>
                      <span className="text-2xl font-extrabold text-slate-200 font-mono mt-1">
                        {(profile.stats?.raids || 0) + (profile.stats?.tackles || 0)}
                      </span>
                    </div>
                  </>
                )}

                {profile.sport === 'Volleyball' && (
                  <>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Sets Won</span>
                      <span className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{profile.stats?.sets || 0}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Service Aces</span>
                      <span className="text-2xl font-extrabold text-cyan-400 font-mono mt-1">{profile.stats?.points || 0}</span>
                    </div>
                  </>
                )}

                {profile.sport === 'Football' && (
                  <>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Goals Scored</span>
                      <span className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{profile.stats?.goals || 0}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 flex flex-col text-center">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Assists Made</span>
                      <span className="text-2xl font-extrabold text-cyan-400 font-mono mt-1">{profile.stats?.assists || 0}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Winner Certificates list */}
            <div className="glass-panel border border-slate-800/80 rounded-3xl p-6">
              <h3 className="font-extrabold text-base text-slate-200 mb-4 flex items-center gap-2">
                🏅 Victory Archives
              </h3>
              
              <div className="flex flex-col gap-4">
                {wonTournaments.length > 0 ? (
                  wonTournaments.map(tour => {
                    const playerTeam = teams.find(t => t.tournaments?.includes(tour._id) && t.players?.includes(profile._id));
                    return (
                      <Certificate
                        key={tour._id}
                        player={profile}
                        tournament={tour}
                        team={playerTeam}
                      />
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-slate-500 text-xs">
                    Tournament certificates will appear here once your team wins a tournament!
                  </div>
                )}
              </div>
            </div>

          </div>
        ) : (
          /* Profile Empty State Setup Prompt */
          <div className="glass-panel border border-slate-800/80 rounded-3xl p-12 text-center flex flex-col items-center justify-center">
            <span className="text-4xl mb-4">🏃‍♂️</span>
            <h3 className="font-extrabold text-slate-200 text-base">Setup Player Profile</h3>
            <p className="text-slate-400 text-xs mt-1 mb-6 max-w-sm">
              Please initialize your tournament profile to join teams, register for cups, and view certificates.
            </p>
            <button
              onClick={() => setIsEditing(true)}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 px-6 rounded-xl text-xs transition-all duration-200 active:scale-95"
            >
              Get Started
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
