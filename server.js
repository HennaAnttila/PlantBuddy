import express from 'express';
import cors from 'cors';
import { nanoid } from 'nanoid';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const app = express();
app.use(cors());            // Allow cross-origin requests (frontend ↔ backend)
app.use(express.json());    // Parse JSON bodies in requests

// Path to the local data file (our "database")
const DATA_FILE = path.join(process.cwd(), 'db.json');

// If data file does not exist, create it with an empty "plants" array
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ plants: [] }, null, 2));
}

// Helpers to read and write data
const readData = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const writeData = (d) => fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));

/* ------------------- ROUTES ------------------- */

// Health check route to verify the API is running
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// GET all plants
app.get('/api/plants', (req, res) => {
  const data = readData();
  res.json(data.plants);
});

// POST: Create a new plant
app.post('/api/plants', (req, res) => {
  const {
    name,
    location = 'Home',
    originCountry = '',
    waterIntervalDays = 7,
    lastWatered = '',
    notes = ''
  } = req.body;

  // Validation: name is required
  if (!name) return res.status(400).json({ error: 'name is required' });

  const data = readData();

  // Create a new plant object
  const plant = {
    id: nanoid(8), // unique id
    name,
    location,
    originCountry,
    waterIntervalDays: Number(waterIntervalDays),
    lastWatered,
    notes
  };

  // Add to data and save
  data.plants.push(plant);
  writeData(data);

  res.status(201).json(plant);
});

// PUT: Update an existing plant
app.put('/api/plants/:id', (req, res) => {
  const { id } = req.params;
  const data = readData();

  // Find the plant index
  const i = data.plants.findIndex(p => p.id === id);
  if (i === -1) return res.status(404).json({ error: 'not found' });

  // Incoming update values
  const incoming = { ...req.body };

  // Make sure waterIntervalDays is always a number
  if (incoming.waterIntervalDays != null) {
    incoming.waterIntervalDays = Number(incoming.waterIntervalDays);
  }

  // Merge existing plant with new values
  data.plants[i] = { ...data.plants[i], ...incoming };
  writeData(data);

  res.json(data.plants[i]);
});

// DELETE: Remove a plant by id
app.delete('/api/plants/:id', (req, res) => {
  const { id } = req.params;
  const data = readData();

  // Find the plant index
  const i = data.plants.findIndex(p => p.id === id);
  if (i === -1) return res.status(404).json({ error: 'not found' });

  // Remove the plant
  const [removed] = data.plants.splice(i, 1);
  writeData(data);

  res.json(removed);
});



// Start the server
const port = process.env.PORT || 8080;
const server = app.listen(port, '0.0.0.0', () => {
  const addr = server.address();
  console.log('API listening on', addr);
});
