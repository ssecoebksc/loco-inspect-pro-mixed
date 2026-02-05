
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');
const os = require('os');

const app = express();
const PORT = 5000;
const DB_FILE = './db.json';
const UPLOADS_DIR = './uploads';

function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const k in interfaces) {
    for (const k2 in interfaces[k]) {
      const address = interfaces[k][k2];
      if (address.family === 'IPv4' && !address.internal) {
        addresses.push(address.address);
      }
    }
  }
  return addresses;
}

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning']
}));

app.use(bodyParser.json({ limit: '50mb' }));

app.use('/photos', express.static(UPLOADS_DIR, {
  setHeaders: (res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cache-Control', 'no-store');
  }
}));

const DEFAULT_USERS = [
  { id: 'admin-root', username: 'Admin1', hrmsId: 'ADMIN1', password: 'password', role: 'admin' },
  { id: 'staff-2', username: 'S. Kumar', hrmsId: 'KUMARS', password: 'password', role: 'technician' },
  { id: 'staff-3', username: 'R. Singh', hrmsId: 'SINGHR', password: 'password', role: 'supervisor' }
];

function initDB() {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);
  if (!fs.existsSync(DB_FILE)) {
    fs.writeJsonSync(DB_FILE, { inspections: [], users: DEFAULT_USERS });
  } else {
    try {
      const db = fs.readJsonSync(DB_FILE);
      if (!db.users || db.users.length === 0) {
        db.users = DEFAULT_USERS;
        fs.writeJsonSync(DB_FILE, db);
      }
    } catch (e) {
      fs.writeJsonSync(DB_FILE, { inspections: [], users: DEFAULT_USERS });
    }
  }
}

initDB();

const getDB = () => {
  try { return fs.readJsonSync(DB_FILE); } catch(e) { return { inspections: [], users: DEFAULT_USERS }; }
};

const saveDB = (data) => {
  try {
    fs.writeJsonSync(DB_FILE, data, { spaces: 2 });
    return true;
  } catch(e) {
    console.error("DB SAVE ERROR:", e);
    return false;
  }
};

app.get('/api/status', (req, res) => {
  res.json({ status: 'online', timestamp: new Date().toISOString() });
});

app.get('/api/inspections', (req, res) => {
  const db = getDB();
  res.json(db.inspections || []);
});

app.post('/api/inspections', async (req, res) => {
  const db = getDB();
  const inspection = req.body;
  
  if (!inspection.id) {
    return res.status(400).json({ error: "Missing inspection ID" });
  }

  if (inspection.photoUrl && inspection.photoUrl.startsWith('data:image')) {
    try {
      if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);
      const base64Data = inspection.photoUrl.replace(/^data:image\/\w+;base64,/, "");
      const fileName = `${inspection.id}.jpg`;
      const filePath = path.join(UPLOADS_DIR, fileName);
      await fs.writeFile(filePath, base64Data, 'base64');
      inspection.photoUrl = `/photos/${fileName}`;
      console.log(`[STORAGE] Image saved: ${fileName}`);
    } catch (err) {
      console.error("[ERROR] Image file write failed:", err);
    }
  }
  
  if (!db.inspections) db.inspections = [];
  
  // Update if exists, otherwise push
  const existingIdx = db.inspections.findIndex(i => String(i.id) === String(inspection.id));
  if (existingIdx !== -1) {
    db.inspections[existingIdx] = inspection;
  } else {
    db.inspections.push(inspection);
  }

  const success = saveDB(db);
  if (success) {
    console.log(`[${new Date().toLocaleTimeString()}] SAVED OK: Loco #${inspection.locoNumber}`);
    res.status(201).json(inspection);
  } else {
    res.status(500).json({ error: "Failed to write to local database file" });
  }
});

app.delete('/api/inspections/:id', (req, res) => {
  const db = getDB();
  const targetId = String(req.params.id);
  const initialCount = (db.inspections || []).length;
  
  db.inspections = (db.inspections || []).filter(i => String(i.id) !== targetId);
  
  const finalCount = db.inspections.length;
  saveDB(db);
  
  console.log(`[${new Date().toLocaleTimeString()}] DELETE REQ: ID ${targetId}`);
  if (initialCount === finalCount) {
    console.log(`[WARNING] ID ${targetId} not found in database.`);
  } else {
    console.log(`[SUCCESS] Record removed.`);
  }
  res.status(204).send();
});

app.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIPs();
  console.log(`\n==========================================`);
  console.log(`LOCOINSPECT PRO - LOCAL BACKEND ACTIVE`);
  console.log(`==========================================`);
  ips.forEach(ip => console.log(` -> http://${ip}:${PORT}`));
  console.log(`==========================================\n`);
});
