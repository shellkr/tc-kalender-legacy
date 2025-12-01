const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3001;

// Storage directories
const STORAGE_DIR = path.join(__dirname, 'storage');
const USERS_DIR = path.join(STORAGE_DIR, 'users');
const SETTINGS_DIR = path.join(STORAGE_DIR, 'settings');

// Encryption key (generated once on first run)
const ENCRYPTION_KEY_FILE = path.join(STORAGE_DIR, '.encryption_key');
let ENCRYPTION_KEY;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Initialize storage directories and encryption key
async function initializeStorage() {
  try {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
    await fs.mkdir(USERS_DIR, { recursive: true });
    await fs.mkdir(SETTINGS_DIR, { recursive: true });
    
    // Load or generate encryption key
    try {
      ENCRYPTION_KEY = await fs.readFile(ENCRYPTION_KEY_FILE, 'utf8');
    } catch (error) {
      ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
      await fs.writeFile(ENCRYPTION_KEY_FILE, ENCRYPTION_KEY);
      console.log('Generated new encryption key');
    }
    
    console.log('Storage initialized');
  } catch (error) {
    console.error('Failed to initialize storage:', error);
    process.exit(1);
  }
}

// Encryption utilities
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text) {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedText = parts[1];
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// User file helpers
function getUserFilePath(username) {
  return path.join(USERS_DIR, `${username}.json`);
}

function getSettingsFilePath(username) {
  return path.join(SETTINGS_DIR, `${username}.encrypted`);
}

// Register endpoint
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    
    const userFile = getUserFilePath(username);
    
    // Check if user exists
    try {
      await fs.access(userFile);
      return res.status(400).json({ error: 'User already exists' });
    } catch (error) {
      // User doesn't exist, continue
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Save user
    await fs.writeFile(userFile, JSON.stringify({ username, password: hashedPassword }));
    
    res.json({ success: true, message: 'User registered successfully' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    
    const userFile = getUserFilePath(username);
    
    // Check if user exists
    let userData;
    try {
      const fileContent = await fs.readFile(userFile, 'utf8');
      userData = JSON.parse(fileContent);
    } catch (error) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Verify password
    const validPassword = await bcrypt.compare(password, userData.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate session token (simple implementation)
    const token = crypto.randomBytes(32).toString('hex');
    
    res.json({ success: true, token, username });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get settings endpoint
app.post('/api/settings/get', async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }
    
    const settingsFile = getSettingsFilePath(username);
    
    try {
      const encryptedData = await fs.readFile(settingsFile, 'utf8');
      const decryptedData = decrypt(encryptedData);
      const settings = JSON.parse(decryptedData);
      
      res.json({ success: true, settings });
    } catch (error) {
      // No settings file yet, return empty settings
      res.json({ success: true, settings: null });
    }
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

// Save settings endpoint
app.post('/api/settings/save', async (req, res) => {
  try {
    const { username, settings } = req.body;
    
    if (!username || !settings) {
      return res.status(400).json({ error: 'Username and settings required' });
    }
    
    const settingsFile = getSettingsFilePath(username);
    
    // Encrypt and save settings
    const settingsJson = JSON.stringify(settings);
    const encryptedData = encrypt(settingsJson);
    
    await fs.writeFile(settingsFile, encryptedData);
    
    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (error) {
    console.error('Save settings error:', error);
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Start server
initializeStorage().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
