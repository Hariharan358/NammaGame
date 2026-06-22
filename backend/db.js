import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_DB_DIR = path.join(__dirname, 'data');
const JSON_DB_PATH = path.join(JSON_DB_DIR, 'db.json');

// Mongoose Schemas definitions
const UserSchema = new mongoose.Schema({
  _id: { type: String },
  username: { type: String, required: true, unique: true },
  role: { type: String, required: true, enum: ['admin', 'organizer', 'captain', 'player', 'audience'] },
  name: { type: String, required: true },
  badges: { type: [String], default: [] },
  email: { type: String, default: '' },
  password: { type: String, default: '' }
}, { timestamps: true });

const QuizSchema = new mongoose.Schema({
  _id: { type: String },
  title: { type: String, required: true },
  sport: { type: String, required: true },
  org: { type: String, required: true },
  reward: { type: String, required: true },
  deadline: { type: String, required: true },
  questions: [{
    q: String,
    options: [String],
    ans: Number
  }],
  posterUrl: { type: String, default: '' }
}, { timestamps: true });

const WorkshopSchema = new mongoose.Schema({
  _id: { type: String },
  title: { type: String, required: true },
  sport: { type: String, required: true },
  org: { type: String, required: true },
  reward: { type: String, required: true },
  deadline: { type: String, required: true },
  desc: { type: String, required: true },
  posterUrl: { type: String, default: '' }
}, { timestamps: true });

const JobSchema = new mongoose.Schema({
  _id: { type: String },
  title: { type: String, required: true },
  category: { type: String, required: true },
  org: { type: String, required: true },
  location: { type: String, required: true },
  reward: { type: String, required: true },
  eligibility: { type: String, required: true },
  deadline: { type: String, required: true },
  desc: { type: String, required: true }
}, { timestamps: true });

const JobApplicationSchema = new mongoose.Schema({
  _id: { type: String },
  jobId: { type: String, required: true },
  userId: { type: String, required: true },
  phone: { type: String, required: true },
  experience: { type: String, required: true },
  achievements: { type: String, default: '' }
}, { timestamps: true });

const QuizAttemptSchema = new mongoose.Schema({
  _id: { type: String },
  quizId: { type: String, required: true },
  userId: { type: String, required: true },
  score: { type: Number, required: true },
  passed: { type: Boolean, required: true }
}, { timestamps: true });

const PlayerSchema = new mongoose.Schema({
  _id: { type: String },
  userId: { type: String, required: true },
  name: { type: String, required: true },
  photoUrl: { type: String, default: '' },
  age: { type: Number, required: true },
  sport: { type: String, required: true },
  skills: [String],
  stats: { type: Object, default: {} },
  qrString: { type: String, unique: true },
  checkedIn: { type: Boolean, default: false }
}, { timestamps: true });

const TeamSchema = new mongoose.Schema({
  _id: { type: String },
  name: { type: String, required: true },
  captainId: { type: String, required: true },
  sport: { type: String, required: true },
  players: [String],
  tournaments: [String],
  paymentStatus: { type: Map, of: String, default: {} } // tournamentId -> 'pending' | 'paid'
}, { timestamps: true });

const TournamentSchema = new mongoose.Schema({
  _id: { type: String },
  name: { type: String, required: true },
  sport: { type: String, required: true },
  format: { type: String, required: true, enum: ['knockout', 'league'] },
  teamLimit: { type: Number, default: 8 },
  registrationFee: { type: Number, default: 0 },
  startDate: { type: String, required: true },
  status: { type: String, default: 'registration_open', enum: ['registration_open', 'active', 'completed'] },
  winner: { type: String, default: '' },
  approved: { type: Boolean, default: true },
  organizerId: { type: String, required: true },
  posterUrl: { type: String, default: '' }
}, { timestamps: true });

const MatchSchema = new mongoose.Schema({
  _id: { type: String },
  tournamentId: { type: String, required: true },
  round: { type: Number, default: 1 },
  sport: { type: String, required: true },
  teamA: {
    id: String,
    name: String,
    score: { type: Number, default: 0 },
    stats: { type: Object, default: {} }
  },
  teamB: {
    id: String,
    name: String,
    score: { type: Number, default: 0 },
    stats: { type: Object, default: {} }
  },
  status: { type: String, default: 'scheduled', enum: ['scheduled', 'live', 'completed'] },
  winner: { type: String, default: '' },
  date: { type: String },
  events: [{
    time: String,
    message: String
  }]
}, { timestamps: true });

let models = {};
let useMongoose = false;
let localDb = {
  users: [],
  players: [],
  teams: [],
  tournaments: [],
  matches: [],
  quizzes: [],
  workshops: [],
  jobs: [],
  jobapplications: [],
  quizattempts: []
};

// Seed mock data
const SEED_USERS = [
  { _id: 'u_admin', username: 'admin', role: 'admin', name: 'Super Admin Office' },
  { _id: 'u_org1', username: 'org_ramesh', role: 'organizer', name: 'Ramesh Kumar', email: 'ramesh@nammaoorugame.in', password: 'ramesh123' },
  { _id: 'u_cap1', username: 'cap_virat', role: 'captain', name: 'Virat Singh' },
  { _id: 'u_cap2', username: 'cap_dhoni', role: 'captain', name: 'MS Dhoni' },
  { _id: 'u_play1', username: 'play_rahul', role: 'player', name: 'Rahul Prasad' },
  { _id: 'u_play2', username: 'play_sachin', role: 'player', name: 'Sachin Tendulkar' }
];

const SEED_PLAYERS = [
  { _id: 'p_rahul', userId: 'u_play1', name: 'Rahul Prasad', age: 22, sport: 'Kabaddi', skills: ['Raider'], stats: { matches: 5, raids: 38, tackles: 2, points: 40 }, qrString: 'KHEL-QR-RAHUL-102', checkedIn: true },
  { _id: 'p_sachin', userId: 'u_play2', name: 'Sachin Tendulkar', age: 24, sport: 'Cricket', skills: ['Batsman', 'Captain'], stats: { matches: 10, runs: 450, wickets: 2 }, qrString: 'KHEL-QR-SACHIN-456', checkedIn: true },
  { _id: 'p_virat', userId: 'u_cap1', name: 'Virat Singh', age: 23, sport: 'Cricket', skills: ['Batsman'], stats: { matches: 8, runs: 320, wickets: 0 }, qrString: 'KHEL-QR-VIRAT-018', checkedIn: false },
  { _id: 'p_dhoni', userId: 'u_cap2', name: 'MS Dhoni', age: 25, sport: 'Kabaddi', skills: ['Defender'], stats: { matches: 6, raids: 5, tackles: 22, points: 27 }, qrString: 'KHEL-QR-DHONI-007', checkedIn: false },
  { _id: 'p_kapil', userId: 'u_play1', name: 'Kapil Dev', age: 26, sport: 'Cricket', skills: ['All-rounder'], stats: { matches: 12, runs: 280, wickets: 18 }, qrString: 'KHEL-QR-KAPIL-111', checkedIn: true },
  { _id: 'p_anup', userId: 'u_play2', name: 'Anup Kumar', age: 28, sport: 'Kabaddi', skills: ['Raider', 'Captain'], stats: { matches: 15, raids: 95, tackles: 8, points: 103 }, qrString: 'KHEL-QR-ANUP-222', checkedIn: true }
];

const SEED_TEAMS = [
  { _id: 't_royal_kings', name: 'Royal Kings', captainId: 'u_cap1', sport: 'Cricket', players: ['p_virat', 'p_sachin', 'p_kapil'], tournaments: ['tour_cricket_2026'], paymentStatus: { 'tour_cricket_2026': 'paid' } },
  { _id: 't_kabaddi_warriors', name: 'Kabaddi Warriors', captainId: 'u_cap2', sport: 'Kabaddi', players: ['p_dhoni', 'p_rahul', 'p_anup'], tournaments: ['tour_kabaddi_2026'], paymentStatus: { 'tour_kabaddi_2026': 'paid' } },
  { _id: 't_deshi_boys', name: 'Deshi Boys', captainId: 'u_cap1', sport: 'Kabaddi', players: ['p_virat', 'p_rahul'], tournaments: ['tour_kabaddi_2026'], paymentStatus: { 'tour_kabaddi_2026': 'pending' } }
];

const SEED_TOURNAMENTS = [
  {
    _id: 'tour_kabaddi_2026',
    name: 'Dangal Kabaddi Championship 2026',
    sport: 'Kabaddi',
    format: 'knockout',
    teamLimit: 4,
    registrationFee: 200,
    startDate: '2026-06-12',
    status: 'active',
    winner: '',
    approved: true,
    organizerId: 'u_org1'
  },
  {
    _id: 'tour_cricket_2026',
    name: 'Gram Panchayat T20 Cup',
    sport: 'Cricket',
    format: 'league',
    teamLimit: 8,
    registrationFee: 500,
    startDate: '2026-06-25',
    status: 'registration_open',
    winner: '',
    approved: true,
    organizerId: 'u_org1'
  },
  {
    _id: 'tour_volleyball_2026',
    name: 'Monsoon Volleyball League',
    sport: 'Volleyball',
    format: 'league',
    teamLimit: 4,
    registrationFee: 100,
    startDate: '2026-06-05',
    status: 'active',
    winner: '',
    approved: true,
    organizerId: 'u_org1'
  },
  {
    _id: 'tour_football_2026',
    name: 'Rural United Football Cup',
    sport: 'Football',
    format: 'knockout',
    teamLimit: 4,
    registrationFee: 300,
    startDate: '2026-05-10',
    status: 'completed',
    winner: 't_royal_kings', // mock winner
    approved: true,
    organizerId: 'u_org1'
  }
];

const SEED_MATCHES = [
  {
    _id: 'm_kabaddi_1',
    tournamentId: 'tour_kabaddi_2026',
    round: 1,
    sport: 'Kabaddi',
    teamA: { id: 't_kabaddi_warriors', name: 'Kabaddi Warriors', score: 14, stats: { raids: 8, tackles: 6 } },
    teamB: { id: 't_deshi_boys', name: 'Deshi Boys', score: 10, stats: { raids: 5, tackles: 5 } },
    status: 'live',
    winner: '',
    date: '2026-06-08',
    events: [
      { time: '17:15', message: 'Match started!' },
      { time: '17:18', message: 'Kabaddi Warriors Raider Ramesh gets 2 points in raid' },
      { time: '17:21', message: 'Deshi Boys executes a super tackle, gets 2 points' }
    ]
  },
  {
    _id: 'm_volleyball_1',
    tournamentId: 'tour_volleyball_2026',
    round: 1,
    sport: 'Volleyball',
    teamA: { id: 't_royal_kings', name: 'Royal Kings', score: 2, stats: { sets: 2 } },
    teamB: { id: 't_kabaddi_warriors', name: 'Kabaddi Warriors', score: 1, stats: { sets: 1 } },
    status: 'live',
    winner: '',
    date: '2026-06-08',
    events: [
      { time: '16:00', message: 'Match started!' },
      { time: '16:30', message: 'Royal Kings wins Set 1: 25-21' },
      { time: '17:00', message: 'Kabaddi Warriors wins Set 2: 25-23' },
      { time: '17:30', message: 'Royal Kings wins Set 3: 15-10' }
    ]
  }
];

const SEED_QUIZZES = [
  {
    _id: 'quiz_kabaddi',
    title: 'Panchayat Kabaddi Rules Challenge',
    sport: 'Kabaddi',
    org: 'Sports Authority of India',
    reward: 'Kabaddi Master Badge',
    deadline: 'July 10, 2026',
    questions: [
      { q: 'What is the maximum duration of a standard Kabaddi match raid?', options: ['20 Seconds', '30 Seconds', '45 Seconds'], ans: 1 },
      { q: 'How many points are awarded to the defending team for a Super Tackle?', options: ['1 Point', '2 Points', '3 Points'], ans: 1 },
      { q: 'How many defenders must be on the court for a Super Tackle to be active?', options: ['3 or fewer', '5 or fewer', '7 (full court)'], ans: 0 }
    ],
    posterUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=600'
  },
  {
    _id: 'quiz_cricket',
    title: 'Cricket Umpiring Trivia Assessment',
    sport: 'Cricket',
    org: 'District Cricket Association',
    reward: 'Cricket Official Badge',
    deadline: 'July 02, 2026',
    questions: [
      { q: 'How many ball deliveries constitute a single standard Cricket over?', options: ['4 balls', '6 balls', '8 balls'], ans: 1 },
      { q: 'What is the official height of a cricket wicket stump above ground?', options: ['28 Inches', '30 Inches', '32 Inches'], ans: 0 },
      { q: 'What occurs when a bowler step-crosses the bowling crease on delivery?', options: ['Wide Ball', 'Dead Ball', 'No Ball'], ans: 2 }
    ],
    posterUrl: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&q=80&w=600'
  }
];

const SEED_WORKSHOPS = [
  {
    _id: 'work_1',
    title: 'Modern Raiding & Escaping Techniques',
    sport: 'Kabaddi',
    org: 'Coached by Anup Kumar',
    reward: 'Certified Raider Badge',
    deadline: 'June 28, 2026',
    desc: 'Learn high-level footwork, hand touches, and escapes from professional league coaches. Held at Panchayat Center Court.',
    posterUrl: 'https://images.unsplash.com/photo-1592656094267-764a45068526?auto=format&fit=crop&q=80&w=600'
  },
  {
    _id: 'work_2',
    title: 'Yoga, Nutrition & Mindfulness Camp',
    sport: 'All',
    org: 'District Health Council',
    reward: 'Mindfulness Certificate',
    deadline: 'July 05, 2026',
    desc: 'Improve flexibility, stamina, and recovery speed under government physical health directors.',
    posterUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=600'
  }
];

const SEED_JOBS = [
  {
    _id: 'job_1',
    title: 'State Under-21 Kabaddi League Trials',
    category: 'Scouting Trial',
    org: 'Punjab Kabaddi Association',
    location: 'Block Panchayat Arena',
    reward: 'Pro Academy Contract',
    eligibility: 'Age 16-21, Kabaddi Player Profile',
    deadline: 'July 15, 2026',
    desc: 'Annual scouting trials for State Junior league. National selectors and scouts will review player metrics. Checked-in status on NammaOoruGame is mandatory for registration.'
  },
  {
    _id: 'job_2',
    title: 'Gram Panchayat Sports Instructor',
    category: 'Government Contract',
    org: 'Block Development Council',
    location: 'Ludhiana Panchayat Schools',
    reward: '₹18,000 / month',
    eligibility: 'Age 20-35, Experienced Captain/Player',
    deadline: 'June 30, 2026',
    desc: 'Deliver physical education curriculum and oversee village volleyball & football camps for school children. Part-time contract, renewable based on reviews.'
  },
  {
    _id: 'job_3',
    title: 'Rural Football League Referee',
    category: 'Match Official',
    org: 'District Football League',
    location: 'Village Turf Arenas',
    reward: '₹800 / match + Training',
    eligibility: 'Knowledge of Football Rules',
    deadline: 'July 05, 2026',
    desc: 'Officiate village league matches. Includes a 3-day referee workshop and official Panchayat badge certification.'
  },
  {
    _id: 'job_4',
    title: 'Under-19 Cricket Selection Camp',
    category: 'Scouting Trial',
    org: 'State Cricket Development Cell',
    location: 'Sub-Division Ground',
    reward: 'State Academy Selection',
    eligibility: 'Under-19 Residents only',
    deadline: 'July 20, 2026',
    desc: 'Scouting camp for batsmen, fast bowlers, and wicketkeepers. Outstanding players receive full scholarship programs.'
  },
  {
    _id: 'job_5',
    title: 'Women’s Volleyball Coach',
    category: 'Coaching Position',
    org: 'District Youth Sports Council',
    location: 'Panchayat Center Court',
    reward: '₹15,000 stipend / camp',
    eligibility: 'Advanced Volleyball background',
    deadline: 'June 28, 2026',
    desc: 'Train women’s team for the upcoming Gram Panchayat Monsoon tournament. Coordinate training, strategies, and roster management.'
  }
];

// JSON Database Filesystem Helpers
const saveJsonDb = () => {
  try {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(localDb, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving local JSON database:', err);
  }
};

const loadJsonDb = () => {
  try {
    if (!fs.existsSync(JSON_DB_DIR)) {
      fs.mkdirSync(JSON_DB_DIR, { recursive: true });
    }
    if (fs.existsSync(JSON_DB_PATH)) {
      const data = fs.readFileSync(JSON_DB_PATH, 'utf-8');
      localDb = JSON.parse(data);
      let dirty = false;
      if (localDb.users) {
        const ramesh = localDb.users.find(u => u._id === 'u_org1' || u.username === 'org_ramesh');
        if (ramesh) {
          if (!ramesh.email || !ramesh.password || ramesh.email === 'ramesh@khelpragati.in') {
            ramesh.email = 'ramesh@nammaoorugame.in';
            ramesh.password = 'ramesh123';
            dirty = true;
          }
        }
      }
      if (!localDb.quizzes || localDb.quizzes.length === 0) {
        localDb.quizzes = [...SEED_QUIZZES];
        dirty = true;
      }
      if (!localDb.workshops || localDb.workshops.length === 0) {
        localDb.workshops = [...SEED_WORKSHOPS];
        dirty = true;
      }
      if (!localDb.jobs || localDb.jobs.length === 0) {
        localDb.jobs = [...SEED_JOBS];
        dirty = true;
      }
      if (!localDb.jobapplications) {
        localDb.jobapplications = [];
        dirty = true;
      }
      if (!localDb.quizattempts) {
        localDb.quizattempts = [];
        dirty = true;
      }
      if (dirty) {
        saveJsonDb();
      }
    } else {
      // Seed initial data
      localDb = {
        users: [...SEED_USERS],
        players: [...SEED_PLAYERS],
        teams: [...SEED_TEAMS],
        tournaments: [...SEED_TOURNAMENTS],
        matches: [...SEED_MATCHES],
        quizzes: [...SEED_QUIZZES],
        workshops: [...SEED_WORKSHOPS],
        jobs: [...SEED_JOBS],
        jobapplications: [],
        quizattempts: []
      };
      saveJsonDb();
    }
  } catch (err) {
    console.error('Error loading local JSON database:', err);
  }
};

// Connect Database Function
export const connectDB = async (mongoUri) => {
  if (!mongoUri) {
    console.warn('⚠️ MONGO_URI not provided. Falling back to local JSON database.');
    loadJsonDb();
    useMongoose = false;
    return;
  }

  try {
    // Attempt Mongoose connection with a 3-second timeout
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log('🔌 Connected to MongoDB successfully.');
    
    // Register schemas
    models.User = mongoose.model('User', UserSchema);
    models.Player = mongoose.model('Player', PlayerSchema);
    models.Team = mongoose.model('Team', TeamSchema);
    models.Tournament = mongoose.model('Tournament', TournamentSchema);
    models.Match = mongoose.model('Match', MatchSchema);
    models.Quiz = mongoose.model('Quiz', QuizSchema);
    models.Workshop = mongoose.model('Workshop', WorkshopSchema);
    models.Job = mongoose.model('Job', JobSchema);
    models.JobApplication = mongoose.model('JobApplication', JobApplicationSchema);
    models.QuizAttempt = mongoose.model('QuizAttempt', QuizAttemptSchema);
    
    useMongoose = true;

    // Seed database collections individually if empty
    const usersCount = await models.User.countDocuments();
    if (usersCount === 0) {
      console.log('🌱 MongoDB Users collection is empty. Seeding...');
      await models.User.insertMany(SEED_USERS);
    }
    
    const playersCount = await models.Player.countDocuments();
    if (playersCount === 0) {
      console.log('🌱 MongoDB Players collection is empty. Seeding...');
      await models.Player.insertMany(SEED_PLAYERS);
    }

    const teamsCount = await models.Team.countDocuments();
    if (teamsCount === 0) {
      console.log('🌱 MongoDB Teams collection is empty. Seeding...');
      await models.Team.insertMany(SEED_TEAMS);
    }

    const tournamentsCount = await models.Tournament.countDocuments();
    if (tournamentsCount === 0) {
      console.log('🌱 MongoDB Tournaments collection is empty. Seeding...');
      await models.Tournament.insertMany(SEED_TOURNAMENTS);
    }

    const matchesCount = await models.Match.countDocuments();
    if (matchesCount === 0) {
      console.log('🌱 MongoDB Matches collection is empty. Seeding...');
      await models.Match.insertMany(SEED_MATCHES);
    }


    // Ensure ramesh has email and password in MongoDB if it exists
    const rameshDoc = await models.User.findOne({ _id: 'u_org1' });
    if (rameshDoc && (!rameshDoc.email || !rameshDoc.password || rameshDoc.email === 'ramesh@khelpragati.in')) {
      console.log('🌱 Updating ramesh email and password in MongoDB...');
      await models.User.updateOne({ _id: 'u_org1' }, { email: 'ramesh@nammaoorugame.in', password: 'ramesh123' });
    }

    // Seed quizzes, workshops, and jobs if missing
    const quizCount = await models.Quiz.countDocuments();
    if (quizCount === 0) {
      console.log('🌱 Seeding Quizzes, Workshops, and Jobs...');
      await models.Quiz.insertMany(SEED_QUIZZES);
      await models.Workshop.insertMany(SEED_WORKSHOPS);
      await models.Job.insertMany(SEED_JOBS);
      console.log('🌱 Opportunities seeding completed.');
    }
  } catch (err) {
    console.warn('⚠️ Failed to connect to MongoDB:', err.message);
    console.warn('⚠️ Falling back to local JSON database.');
    loadJsonDb();
    useMongoose = false;
  }
};

// Plural key helper for local JSON database mapping
const getPluralKey = (collection) => {
  const name = collection.toLowerCase();
  if (name === 'match') return 'matches';
  if (name === 'quiz') return 'quizzes';
  if (name === 'workshop') return 'workshops';
  if (name === 'job') return 'jobs';
  if (name === 'jobapplication') return 'jobapplications';
  if (name === 'quizattempt') return 'quizattempts';
  return name + 's';
};

// Generic DB Access interface that transparently handles Mongoose OR local JSON
export const db = {
  find: async (collection, query = {}) => {
    if (useMongoose) {
      return await models[collection].find(query).lean();
    } else {
      return localDb[getPluralKey(collection)].filter(item => {
        for (let key in query) {
          if (query[key] !== item[key]) return false;
        }
        return true;
      });
    }
  },

  findOne: async (collection, query = {}) => {
    if (useMongoose) {
      return await models[collection].findOne(query).lean();
    } else {
      const results = await db.find(collection, query);
      return results.length > 0 ? results[0] : null;
    }
  },

  findById: async (collection, id) => {
    if (useMongoose) {
      return await models[collection].findById(id).lean();
    } else {
      const list = localDb[getPluralKey(collection)];
      return list.find(item => item._id === id) || null;
    }
  },

  create: async (collection, data) => {
    if (useMongoose) {
      const docData = {
        _id: data._id || `${collection.toLowerCase().substring(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        ...data
      };
      const newDoc = new models[collection](docData);
      return (await newDoc.save()).toObject();
    } else {
      const list = localDb[getPluralKey(collection)];
      const newDoc = {
        _id: data._id || `${collection.toLowerCase().substring(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      list.push(newDoc);
      saveJsonDb();
      return newDoc;
    }
  },

  update: async (collection, id, updateData) => {
    if (useMongoose) {
      return await models[collection].findByIdAndUpdate(id, updateData, { new: true }).lean();
    } else {
      const list = localDb[getPluralKey(collection)];
      const index = list.findIndex(item => item._id === id);
      if (index !== -1) {
        list[index] = {
          ...list[index],
          ...updateData,
          updatedAt: new Date().toISOString()
        };
        saveJsonDb();
        return list[index];
      }
      return null;
    }
  },

  delete: async (collection, id) => {
    if (useMongoose) {
      return await models[collection].findByIdAndDelete(id).lean();
    } else {
      const list = localDb[getPluralKey(collection)];
      const index = list.findIndex(item => item._id === id);
      if (index !== -1) {
        const deleted = list.splice(index, 1)[0];
        saveJsonDb();
        return deleted;
      }
      return null;
    }
  }
};
