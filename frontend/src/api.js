const API_BASE = 'http://localhost:5000/api';

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
};

export const api = {
  // Authentication / User APIs
  login: async (username, role, name) => {
    const res = await fetch(`${API_BASE}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, role, name })
    });
    return handleResponse(res);
  },

  loginOrganizer: async (email, password) => {
    const res = await fetch(`${API_BASE}/users/organizer-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  getUsers: async () => {
    const res = await fetch(`${API_BASE}/users`);
    return handleResponse(res);
  },

  // Player Profile APIs
  getPlayers: async () => {
    const res = await fetch(`${API_BASE}/players`);
    return handleResponse(res);
  },

  getPlayerProfile: async (userId) => {
    const res = await fetch(`${API_BASE}/players/profile/${userId}`);
    return handleResponse(res);
  },

  savePlayerProfile: async (formData) => {
    // If photos are uploaded, body is FormData, otherwise json. Let's support FormData.
    const res = await fetch(`${API_BASE}/players/profile`, {
      method: 'POST',
      body: formData // Fetch automatically sets correct Content-Type for FormData
    });
    return handleResponse(res);
  },

  checkInPlayer: async (qrString) => {
    const res = await fetch(`${API_BASE}/players/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrString })
    });
    return handleResponse(res);
  },

  // Team Management APIs
  getTeams: async () => {
    const res = await fetch(`${API_BASE}/teams`);
    return handleResponse(res);
  },

  getCaptainTeams: async (captainId) => {
    const res = await fetch(`${API_BASE}/teams/captain/${captainId}`);
    return handleResponse(res);
  },

  createTeam: async (teamData) => {
    const res = await fetch(`${API_BASE}/teams`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teamData)
    });
    return handleResponse(res);
  },

  updateTeamRoster: async (teamId, players) => {
    const res = await fetch(`${API_BASE}/teams/${teamId}/roster`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ players })
    });
    return handleResponse(res);
  },

  registerTeamForTournament: async (teamId, tournamentId, upiTxnId) => {
    const res = await fetch(`${API_BASE}/teams/${teamId}/register-tournament`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tournamentId, upiTxnId })
    });
    return handleResponse(res);
  },

  // Tournament APIs
  getTournaments: async () => {
    const res = await fetch(`${API_BASE}/tournaments`);
    return handleResponse(res);
  },

  createTournament: async (tournamentData) => {
    const isFormData = tournamentData instanceof FormData;
    const headers = isFormData ? {} : { 'Content-Type': 'application/json' };
    const body = isFormData ? tournamentData : JSON.stringify(tournamentData);

    const res = await fetch(`${API_BASE}/tournaments`, {
      method: 'POST',
      headers,
      body
    });
    return handleResponse(res);
  },

  approveTournament: async (tournamentId) => {
    const res = await fetch(`${API_BASE}/tournaments/${tournamentId}/approve`, {
      method: 'POST'
    });
    return handleResponse(res);
  },

  generateFixtures: async (tournamentId) => {
    const res = await fetch(`${API_BASE}/tournaments/${tournamentId}/generate-fixtures`, {
      method: 'POST'
    });
    return handleResponse(res);
  },

  // Match Scoring APIs
  getMatches: async () => {
    const res = await fetch(`${API_BASE}/matches`);
    return handleResponse(res);
  },

  updateMatchScore: async (matchId, scoreData) => {
    const res = await fetch(`${API_BASE}/matches/${matchId}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scoreData)
    });
    return handleResponse(res);
  },

  endMatch: async (matchId, winnerId) => {
    const res = await fetch(`${API_BASE}/matches/${matchId}/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winnerId })
    });
    return handleResponse(res);
  },

  // Opportunities: Quizzes
  getQuizzes: async () => {
    const res = await fetch(`${API_BASE}/quizzes`);
    return handleResponse(res);
  },

  attemptQuiz: async (quizId, userId, answers) => {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}/attempt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, answers })
    });
    return handleResponse(res);
  },

  // Opportunities: Workshops
  getWorkshops: async () => {
    const res = await fetch(`${API_BASE}/workshops`);
    return handleResponse(res);
  },

  registerWorkshop: async (workshopId, userId) => {
    const res = await fetch(`${API_BASE}/workshops/${workshopId}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    return handleResponse(res);
  },

  // Opportunities: Jobs & Scouting Trials
  getJobs: async () => {
    const res = await fetch(`${API_BASE}/jobs`);
    return handleResponse(res);
  },

  applyForJob: async (jobId, userId, applicationData) => {
    const res = await fetch(`${API_BASE}/jobs/${jobId}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...applicationData })
    });
    return handleResponse(res);
  }
};

// Server-Sent Events Live Stream Listener
export const connectLiveStream = (onMatchUpdate, onNotification) => {
  const eventSource = new EventSource(`${API_BASE}/live-stream`);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'match_update' && onMatchUpdate) {
        onMatchUpdate(data.match);
      } else if (data.type === 'notification' && onNotification) {
        onNotification(data.message);
      } else if (data.type === 'connected') {
        console.log('SSE Stream: ' + data.message);
      }
    } catch (err) {
      console.error('Error parsing SSE event:', err);
    }
  };

  eventSource.onerror = (err) => {
    console.error('EventSource failed:', err);
    eventSource.close();
    // Try reconnecting in 5 seconds
    setTimeout(() => connectLiveStream(onMatchUpdate, onNotification), 5000);
  };

  return () => {
    eventSource.close();
  };
};
