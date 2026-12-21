require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || 'aura_florist';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let flowersCollection;

function validateFlower(body) {
  const errors = [];
  if (!body.name || typeof body.name !== 'string' || body.name.trim().length < 2) {
    errors.push('Bouquet name must be at least 2 characters.');
  }
  const price = Number(body.price);
  if (Number.isNaN(price) || price <= 0) {
    errors.push('Price must be a positive number.');
  }
  if (!body.vaseLife || !body.wateringFrequency || !body.idealPlacement) {
    errors.push('Care guide fields (vaseLife, wateringFrequency, idealPlacement) are required.');
  }
  return errors;
}

// GET - Read all flowers
app.get('/api/flowers', async (req, res) => {
  try {
    const flowers = await flowersCollection.find({}).sort({ _id: 1 }).toArray();
    res.json(flowers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch flowers.' });
  }
});

// POST - Create a new flower
app.post('/api/flowers', async (req, res) => {
  const errors = validateFlower(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });

  try {
    const newFlower = {
      name: req.body.name.trim(),
      price: Number(req.body.price),
      image: (req.body.image || 'images/whiterose.webp').trim(),
      vaseLife: req.body.vaseLife.trim(),
      wateringFrequency: req.body.wateringFrequency.trim(),
      idealPlacement: req.body.idealPlacement.trim(),
      stockQty: Number(req.body.stockQty) || 10,
      createdAt: new Date()
    };
    const result = await flowersCollection.insertOne(newFlower);
    res.status(201).json({ _id: result.insertedId, ...newFlower });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create flower.' });
  }
});

// PUT - Update an existing flower
app.put('/api/flowers/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid flower ID.' });
  }
  const errors = validateFlower(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });

  try {
    const updatedData = {
      name: req.body.name.trim(),
      price: Number(req.body.price),
      image: (req.body.image || 'images/whiterose.webp').trim(),
      vaseLife: req.body.vaseLife.trim(),
      wateringFrequency: req.body.wateringFrequency.trim(),
      idealPlacement: req.body.idealPlacement.trim(),
      stockQty: Number(req.body.stockQty) || 0,
      updatedAt: new Date()
    };
    const result = await flowersCollection.findOneAndUpdate(
      { _id: new ObjectId(req.params.id) },
      { $set: updatedData },
      { returnDocument: 'after' }
    );
    if (!result) return res.status(404).json({ error: 'Flower not found.' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update flower.' });
  }
});

// DELETE - Delete a flower
app.delete('/api/flowers/:id', async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid flower ID.' });
  }
  try {
    const result = await flowersCollection.deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Flower not found.' });
    res.json({ message: 'Flower deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete flower.' });
  }
});

async function start() {
  if (!MONGODB_URI) {
    console.error('Missing MONGODB_URI in environment variables.');
    process.exit(1);
  }
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  flowersCollection = db.collection('flowers');
  console.log(`Connected to MongoDB Atlas (${DB_NAME})`);
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch(err => {
  console.error(err);
  process.exit(1);
});