import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, db } from './db.js';
import { handleUpload } from './config/cloudinary.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Server-Sent Events (SSE) Client Connections
let sseClients = [];

const sendEventsToAll = (data) => {
  sseClients.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};

// SSE Stream endpoint
app.get('/api/live-stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });

  res.write('data: {"type":"connected","message":"Live Score Stream Connected"}\n\n');

  const clientId = Date.now();
  const newClient = { id: clientId, write: (data) => res.write(data) };
  sseClients.push(newClient);

  req.on('close', () => {
    sseClients = sseClients.filter(c => c.id !== clientId);
  });
});

// --- API ROUTES ---

// 1. Users API
app.post('/api/users/login', async (req, res) => {
  const { username, role, name } = req.body;
  if (!username) return res.status(400).json({ error: 'Username is required' });

  try {
    let user = await db.findOne('User', { username });
    if (!user) {
      // Create user if not exists
      user = await db.create('User', { username, role: role || 'audience', name: name || username });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users/organizer-login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await db.findOne('User', { 
      email: email.toLowerCase().trim(),
      role: 'organizer'
    });

    if (!user || user.password !== password.trim()) {
      return res.status(401).json({ error: 'Invalid organizer email or password' });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await db.find('User');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Players API
app.get('/api/players', async (req, res) => {
  try {
    const players = await db.find('Player');
    res.json(players);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/players/profile/:userId', async (req, res) => {
  try {
    const player = await db.findOne('Player', { userId: req.params.userId });
    res.json(player);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create/Update Player Profile
app.post('/api/players/profile', handleUpload('photo'), async (req, res) => {
  const { userId, name, age, sport, skills } = req.body;
  const photoUrl = req.uploadedFileUrl || req.body.photoUrl || '';

  try {
    let player = await db.findOne('Player', { userId });
    const parsedSkills = typeof skills === 'string' ? JSON.parse(skills) : (skills || []);
    
    // Default stats based on sport
    const defaultStats = {
      Cricket: { matches: 0, runs: 0, wickets: 0 },
      Kabaddi: { matches: 0, raids: 0, tackles: 0, points: 0 },
      Volleyball: { matches: 0, sets: 0, points: 0 },
      Football: { matches: 0, goals: 0, assists: 0 }
    }[sport] || { matches: 0 };

    const qrString = `KHEL-QR-${userId.substring(2,6).toUpperCase()}-${Date.now().toString().slice(-4)}`;

    if (player) {
      // Update
      player = await db.update('Player', player._id, {
        name,
        age: parseInt(age),
        sport,
        skills: parsedSkills,
        photoUrl: photoUrl || player.photoUrl
      });
    } else {
      // Create
      player = await db.create('Player', {
        userId,
        name,
        age: parseInt(age),
        sport,
        skills: parsedSkills,
        photoUrl,
        stats: defaultStats,
        qrString,
        checkedIn: false
      });
    }
    res.json(player);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// QR Check-in scanner
app.post('/api/players/checkin', async (req, res) => {
  const { qrString } = req.body;
  try {
    const player = await db.findOne('Player', { qrString });
    if (!player) return res.status(404).json({ error: 'Invalid Player QR Code' });

    const updatedPlayer = await db.update('Player', player._id, { checkedIn: true });
    
    // Broadcast check-in notification
    sendEventsToAll({
      type: 'notification',
      message: `Player ${player.name} checked in successfully at the venue.`
    });

    res.json({ success: true, player: updatedPlayer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Teams API
app.get('/api/teams', async (req, res) => {
  try {
    const teams = await db.find('Team');
    res.json(teams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teams/captain/:captainId', async (req, res) => {
  try {
    const teams = await db.find('Team', { captainId: req.params.captainId });
    res.json(teams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teams', async (req, res) => {
  const { name, captainId, sport, players } = req.body;
  try {
    // Get captain player profile
    const captainPlayer = await db.findOne('Player', { userId: captainId });
    const captainPlayerId = captainPlayer ? captainPlayer._id : null;

    const teamPlayers = players || [];
    if (captainPlayerId && !teamPlayers.includes(captainPlayerId)) {
      teamPlayers.unshift(captainPlayerId);
    }

    const team = await db.create('Team', {
      name,
      captainId,
      sport,
      players: teamPlayers,
      tournaments: [],
      paymentStatus: {}
    });
    res.json(team);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manage Team Roster
app.post('/api/teams/:id/roster', async (req, res) => {
  const { players } = req.body;
  try {
    const team = await db.update('Team', req.params.id, { players });
    res.json(team);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Tournament Registration with UPI Payment Integration Mock
app.post('/api/teams/:id/register-tournament', async (req, res) => {
  const { tournamentId, upiTxnId } = req.body;
  try {
    const team = await db.findById('Team', req.params.id);
    const tournament = await db.findById('Tournament', tournamentId);

    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

    const tournaments = team.tournaments || [];
    if (tournaments.includes(tournamentId)) {
      return res.status(400).json({ error: 'Team already registered' });
    }

    tournaments.push(tournamentId);

    const paymentStatus = team.paymentStatus || {};
    paymentStatus[tournamentId] = tournament.registrationFee > 0 ? 'paid' : 'paid'; // Automatically approve simulation

    const updatedTeam = await db.update('Team', team._id, {
      tournaments,
      paymentStatus
    });

    sendEventsToAll({
      type: 'notification',
      message: `Team ${team.name} registered for ${tournament.name} (Txn: ${upiTxnId || 'FREE'})`
    });

    res.json(updatedTeam);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Tournaments API
app.get('/api/tournaments', async (req, res) => {
  try {
    const tournaments = await db.find('Tournament');
    res.json(tournaments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create Tournament
app.post('/api/tournaments', handleUpload('poster'), async (req, res) => {
  const { name, sport, format, teamLimit, registrationFee, startDate, organizerId } = req.body;
  const posterUrl = req.uploadedFileUrl || req.body.posterUrl || '';
  try {
    const tournament = await db.create('Tournament', {
      name,
      sport,
      format,
      teamLimit: parseInt(teamLimit) || 8,
      registrationFee: parseFloat(registrationFee) || 0,
      startDate,
      status: 'registration_open',
      winner: '',
      approved: true, // Automatically approved on creation
      organizerId,
      posterUrl
    });
    res.json(tournament);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Approve Tournament (Admin feature)
app.post('/api/tournaments/:id/approve', async (req, res) => {
  try {
    const tournament = await db.update('Tournament', req.params.id, { approved: true });
    sendEventsToAll({
      type: 'notification',
      message: `Tournament "${tournament.name}" is approved & open for registrations!`
    });
    res.json(tournament);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auto Fixture Generator (Knockout & League rounds)
app.post('/api/tournaments/:id/generate-fixtures', async (req, res) => {
  try {
    const tournament = await db.findById('Tournament', req.params.id);
    if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

    // Fetch registered teams
    const allTeams = await db.find('Team');
    const registeredTeams = allTeams.filter(t => t.tournaments && t.tournaments.includes(req.params.id));

    if (registeredTeams.length < 2) {
      return res.status(400).json({ error: 'At least 2 registered teams required to generate fixtures' });
    }

    // Delete existing matches of this tournament first
    const matches = await db.find('Match', { tournamentId: req.params.id });
    for (let m of matches) {
      await db.delete('Match', m._id);
    }

    const createdMatches = [];

    if (tournament.format === 'knockout') {
      // Scaffold round-1 fixtures. Pad with bye if not power of 2.
      const teams = [...registeredTeams];
      
      // Shuffle teams
      teams.sort(() => Math.random() - 0.5);

      for (let i = 0; i < teams.length; i += 2) {
        if (i + 1 < teams.length) {
          const match = await db.create('Match', {
            tournamentId: tournament._id,
            round: 1,
            sport: tournament.sport,
            teamA: { id: teams[i]._id, name: teams[i].name, score: 0, stats: {} },
            teamB: { id: teams[i+1]._id, name: teams[i+1].name, score: 0, stats: {} },
            status: 'scheduled',
            winner: '',
            date: tournament.startDate,
            events: [{ time: '00:00', message: 'Match Scheduled' }]
          });
          createdMatches.push(match);
        } else {
          // Bye team gets automatically forwarded or waits
          const match = await db.create('Match', {
            tournamentId: tournament._id,
            round: 1,
            sport: tournament.sport,
            teamA: { id: teams[i]._id, name: teams[i].name, score: 0, stats: {} },
            teamB: { id: 'bye', name: 'BYE (No Opponent)', score: 0, stats: {} },
            status: 'completed',
            winner: teams[i]._id,
            date: tournament.startDate,
            events: [{ time: '00:00', message: `${teams[i].name} advances via BYE.` }]
          });
          createdMatches.push(match);
        }
      }
    } else {
      // League round-robin scheduler
      const teams = [...registeredTeams];
      const numTeams = teams.length;
      
      // Standard round-robin scheduler (Berger tables / Round robin algorithm)
      if (numTeams % 2 !== 0) {
        teams.push({ _id: 'bye', name: 'BYE' });
      }
      
      const rounds = teams.length - 1;
      const matchesPerRound = teams.length / 2;

      for (let round = 1; round <= rounds; round++) {
        for (let matchIdx = 0; matchIdx < matchesPerRound; matchIdx++) {
          const home = teams[matchIdx];
          const away = teams[teams.length - 1 - matchIdx];

          if (home._id !== 'bye' && away._id !== 'bye') {
            const match = await db.create('Match', {
              tournamentId: tournament._id,
              round: round,
              sport: tournament.sport,
              teamA: { id: home._id, name: home.name, score: 0, stats: {} },
              teamB: { id: away._id, name: away.name, score: 0, stats: {} },
              status: 'scheduled',
              winner: '',
              date: tournament.startDate,
              events: [{ time: '00:00', message: `Round ${round} Match` }]
            });
            createdMatches.push(match);
          }
        }
        // Rotate team list (hold first team index, shift rest)
        teams.splice(1, 0, teams.pop());
      }
    }

    // Set tournament status to Active
    await db.update('Tournament', tournament._id, { status: 'active' });

    sendEventsToAll({
      type: 'notification',
      message: `Generated fixtures for "${tournament.name}" (${createdMatches.length} matches created).`
    });

    res.json({ success: true, matches: createdMatches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Matches & Scoring API
app.get('/api/matches', async (req, res) => {
  try {
    const matches = await db.find('Match');
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/matches/:id/score', async (req, res) => {
  const { teamAScore, teamBScore, events, status, teamAStats, teamBStats } = req.body;
  try {
    const match = await db.findById('Match', req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const updateData = {};
    if (teamAScore !== undefined) updateData['teamA.score'] = teamAScore;
    if (teamBScore !== undefined) updateData['teamB.score'] = teamBScore;
    if (teamAStats !== undefined) updateData['teamA.stats'] = teamAStats;
    if (teamBStats !== undefined) updateData['teamB.stats'] = teamBStats;
    if (status !== undefined) updateData.status = status;
    if (events !== undefined) updateData.events = events;

    // Direct object structure mapper for local database update support
    const updatedMatchData = {
      ...match,
      teamA: { ...match.teamA, score: teamAScore ?? match.teamA.score, stats: teamAStats ?? match.teamA.stats },
      teamB: { ...match.teamB, score: teamBScore ?? match.teamB.score, stats: teamBStats ?? match.teamB.stats },
      status: status ?? match.status,
      events: events ?? match.events
    };

    const updatedMatch = await db.update('Match', req.params.id, updatedMatchData);

    // Broadcast live update
    sendEventsToAll({
      type: 'match_update',
      match: updatedMatch
    });

    res.json(updatedMatch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Declare Match Winner & update Tournament
app.post('/api/matches/:id/end', async (req, res) => {
  const { winnerId } = req.body;
  try {
    const match = await db.findById('Match', req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const updatedMatchData = {
      ...match,
      status: 'completed',
      winner: winnerId,
      events: [
        ...match.events,
        { time: new Date().toLocaleTimeString().slice(0, 5), message: `Match concluded! Winner: ${winnerId === 'draw' ? 'Draw' : (winnerId === match.teamA.id ? match.teamA.name : match.teamB.name)}` }
      ]
    };

    const updatedMatch = await db.update('Match', req.params.id, updatedMatchData);
    
    // Broadcast match complete
    sendEventsToAll({
      type: 'match_update',
      match: updatedMatch
    });

    // Check if tournament is finished (for knockout brackets, see if next round is needed or if this is the final)
    const tournament = await db.findById('Tournament', match.tournamentId);
    if (tournament && tournament.format === 'knockout') {
      const allMatches = await db.find('Match', { tournamentId: match.tournamentId });
      const currentRoundMatches = allMatches.filter(m => m.round === match.round);
      const allCompleted = currentRoundMatches.every(m => m.status === 'completed');

      if (allCompleted) {
        if (currentRoundMatches.length === 1) {
          // This was the final!
          await db.update('Tournament', tournament._id, { status: 'completed', winner: winnerId });
          sendEventsToAll({
            type: 'notification',
            message: `🏆 Tournament "${tournament.name}" is COMPLETED! Winner: ${winnerId === match.teamA.id ? match.teamA.name : match.teamB.name}`
          });
        } else {
          // Generate next round
          const winners = currentRoundMatches.map(m => m.winner);
          const nextRound = match.round + 1;

          for (let i = 0; i < winners.length; i += 2) {
            const teamAId = winners[i];
            const teamBId = winners[i+1];
            
            const teamA = await db.findById('Team', teamAId);
            const teamB = teamBId ? await db.findById('Team', teamBId) : null;

            await db.create('Match', {
              tournamentId: tournament._id,
              round: nextRound,
              sport: tournament.sport,
              teamA: { id: teamAId, name: teamA.name, score: 0, stats: {} },
              teamB: teamB ? { id: teamBId, name: teamB.name, score: 0, stats: {} } : { id: 'bye', name: 'BYE', score: 0, stats: {} },
              status: teamB ? 'scheduled' : 'completed',
              winner: teamB ? '' : teamAId,
              date: tournament.startDate,
              events: [{ time: '00:00', message: `Round ${nextRound} Fixture` }]
            });
          }

          sendEventsToAll({
            type: 'notification',
            message: `Fixtures generated for Round ${nextRound} in "${tournament.name}".`
          });
        }
      }
    } else if (tournament && tournament.format === 'league') {
      // Check if all league matches are done
      const allMatches = await db.find('Match', { tournamentId: match.tournamentId });
      const allCompleted = allMatches.every(m => m.status === 'completed');

      if (allCompleted) {
        // Calculate points standings to find winner
        // Teams score: Win = 3 points, Draw = 1, Loss = 0
        const standings = {};
        allMatches.forEach(m => {
          if (!standings[m.teamA.id]) standings[m.teamA.id] = { id: m.teamA.id, name: m.teamA.name, pts: 0 };
          if (!standings[m.teamB.id]) standings[m.teamB.id] = { id: m.teamB.id, name: m.teamB.name, pts: 0 };

          if (m.winner === 'draw') {
            standings[m.teamA.id].pts += 1;
            standings[m.teamB.id].pts += 1;
          } else if (m.winner === m.teamA.id) {
            standings[m.teamA.id].pts += 3;
          } else {
            standings[m.teamB.id].pts += 3;
          }
        });

        const sortedStandings = Object.values(standings).sort((a,b) => b.pts - a.pts);
        const leagueWinner = sortedStandings[0];

        if (leagueWinner) {
          await db.update('Tournament', tournament._id, { status: 'completed', winner: leagueWinner.id });
          sendEventsToAll({
            type: 'notification',
            message: `🏆 League Tournament "${tournament.name}" is COMPLETED! Champion: ${leagueWinner.name}`
          });
        }
      }
    }

    res.json(updatedMatch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Quizzes & Assessments API
app.get('/api/quizzes', async (req, res) => {
  try {
    const quizzes = await db.find('Quiz');
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/quizzes/:quizId/attempt', async (req, res) => {
  const { userId, answers } = req.body;
  const { quizId } = req.params;
  if (!userId) return res.status(400).json({ error: 'User ID is required' });

  try {
    const quiz = await db.findById('Quiz', quizId);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (answers && answers[idx] === q.ans) {
        score += 1;
      }
    });

    const passed = score === quiz.questions.length;

    const attempt = await db.create('QuizAttempt', {
      quizId,
      userId,
      score,
      passed
    });

    if (passed) {
      const user = await db.findById('User', userId);
      if (user) {
        const currentBadges = user.badges || [];
        if (!currentBadges.includes(quiz.reward)) {
          await db.update('User', userId, {
            badges: [...currentBadges, quiz.reward]
          });
          sendEventsToAll({
            type: 'notification',
            message: `🎉 User ${user.name} passed "${quiz.title}" and earned the "${quiz.reward}" badge!`
          });
        }
      }
    }

    res.json({ attempt, score, passed, reward: passed ? quiz.reward : null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Workshops & Training camps API
app.get('/api/workshops', async (req, res) => {
  try {
    const workshops = await db.find('Workshop');
    res.json(workshops);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/workshops/:workshopId/register', async (req, res) => {
  const { userId } = req.body;
  const { workshopId } = req.params;
  if (!userId) return res.status(400).json({ error: 'User ID is required' });

  try {
    const workshop = await db.findById('Workshop', workshopId);
    if (!workshop) return res.status(404).json({ error: 'Workshop not found' });

    const user = await db.findById('User', userId);

    sendEventsToAll({
      type: 'notification',
      message: `📅 User ${user ? user.name : userId} registered for workshop: "${workshop.title}"`
    });

    res.json({ success: true, message: `Successfully registered for ${workshop.title}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Scouting Trials & Sports Jobs API
app.get('/api/jobs', async (req, res) => {
  try {
    const jobs = await db.find('Job');
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/jobs/:jobId/apply', async (req, res) => {
  const { userId, phone, experience, achievements } = req.body;
  const { jobId } = req.params;
  if (!userId || !phone || !experience) {
    return res.status(400).json({ error: 'User ID, phone, and experience are required' });
  }

  try {
    const job = await db.findById('Job', jobId);
    if (!job) return res.status(404).json({ error: 'Job/Trial not found' });

    const application = await db.create('JobApplication', {
      jobId,
      userId,
      phone,
      experience,
      achievements
    });

    const user = await db.findById('User', userId);

    sendEventsToAll({
      type: 'notification',
      message: `🚀 User ${user ? user.name : userId} applied for opportunity: "${job.title}"`
    });

    res.json({ success: true, application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- AUTOMATED MATCH SIMULATOR RUNNER ---
// Every 15 seconds, randomly update one of the active live matches to simulate scores
setInterval(async () => {
  try {
    const matches = await db.find('Match', { status: 'live' });
    if (matches.length === 0) return;

    // Pick a random live match
    const randomMatch = matches[Math.floor(Math.random() * matches.length)];
    let scoreA = randomMatch.teamA.score;
    let scoreB = randomMatch.teamB.score;
    let eventMessage = '';

    const time = new Date().toLocaleTimeString().slice(0, 5);

    if (randomMatch.sport === 'Kabaddi') {
      // Kabaddi scores raids and tackles
      const teamSelector = Math.random() > 0.5 ? 'teamA' : 'teamB';
      const scoringTeam = teamSelector === 'teamA' ? randomMatch.teamA : randomMatch.teamB;
      const opposingTeam = teamSelector === 'teamA' ? randomMatch.teamB : randomMatch.teamA;
      
      const currentStats = scoringTeam.stats || { raids: 0, tackles: 0 };
      
      if (Math.random() > 0.4) {
        // Successful Raid (1-3 pts)
        const pts = Math.floor(Math.random() * 3) + 1;
        if (teamSelector === 'teamA') scoreA += pts; else scoreB += pts;
        currentStats.raids = (currentStats.raids || 0) + 1;
        eventMessage = `⚡ Raid successful! ${scoringTeam.name} gains ${pts} point(s).`;
      } else {
        // Successful Tackle (1 pt)
        if (teamSelector === 'teamA') scoreA += 1; else scoreB += 1;
        currentStats.tackles = (currentStats.tackles || 0) + 1;
        eventMessage = `🛡️ Strong tackle! ${scoringTeam.name} gains 1 point.`;
      }

      if (teamSelector === 'teamA') randomMatch.teamA.stats = currentStats; 
      else randomMatch.teamB.stats = currentStats;

    } else if (randomMatch.sport === 'Cricket') {
      // Cricket runs / wickets update
      // For simplicity in score representing runs: e.g. Score = 84 represents runs
      const currentBatting = Math.random() > 0.5 ? 'teamA' : 'teamB';
      const team = currentBatting === 'teamA' ? randomMatch.teamA : randomMatch.teamB;
      const stats = team.stats || { runs: 0, wickets: 0, overs: 0 };
      
      if (Math.random() > 0.2) {
        const runs = [1, 2, 4, 6][Math.floor(Math.random() * 4)];
        if (currentBatting === 'teamA') scoreA += runs; else scoreB += runs;
        stats.runs = (stats.runs || 0) + runs;
        eventMessage = `🏏 Hit! ${team.name} scores ${runs} run(s).`;
      } else {
        stats.wickets = (stats.wickets || 0) + 1;
        eventMessage = `🔴 OUT! ${team.name} loses a wicket.`;
      }
      stats.overs = parseFloat(((stats.overs || 0) + 0.1).toFixed(1));
      if (stats.overs % 1 >= 0.6) stats.overs = Math.floor(stats.overs) + 1;

      if (currentBatting === 'teamA') randomMatch.teamA.stats = stats;
      else randomMatch.teamB.stats = stats;

    } else {
      // Football / Volleyball (1 pt increase)
      if (Math.random() > 0.5) {
        scoreA += 1;
        eventMessage = `⚽ Goal! ${randomMatch.teamA.name} scores.`;
      } else {
        scoreB += 1;
        eventMessage = `⚽ Goal! ${randomMatch.teamB.name} scores.`;
      }
    }

    const updatedMatchData = {
      ...randomMatch,
      teamA: { ...randomMatch.teamA, score: scoreA },
      teamB: { ...randomMatch.teamB, score: scoreB },
      events: [...(randomMatch.events || []), { time, message: eventMessage }]
    };

    const updated = await db.update('Match', randomMatch._id, updatedMatchData);
    
    // Broadcast live event update
    sendEventsToAll({
      type: 'match_update',
      match: updated
    });

    sendEventsToAll({
      type: 'notification',
      message: `${randomMatch.sport} Live: ${eventMessage} (${randomMatch.teamA.name} ${scoreA} - ${scoreB} ${randomMatch.teamB.name})`
    });

  } catch (err) {
    console.error('Simulator error:', err.message);
  }
}, 15000);

// Initialize DB and Listen
connectDB(process.env.MONGO_URI).then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 NammaOoruGame Backend running on http://localhost:${PORT}`);
  });
});
