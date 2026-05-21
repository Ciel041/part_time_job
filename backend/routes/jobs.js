const express = require('express');
const Job = require('../models/Job');
const router = express.Router();

// Get all jobs
router.get('/', async (req, res) => {
  const { search, category, minPrice, maxPrice, sort } = req.query;
  
  let query = {};
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }
  if (category) query.category = category;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  let sortOptions = { createdAt: -1 };
  if (sort === 'priceLowHigh') sortOptions = { price: 1 };
  if (sort === 'priceHighLow') sortOptions = { price: -1 };
  if (sort === 'newest') sortOptions = { createdAt: -1 };

  try {
    const jobs = await Job.find(query).sort(sortOptions).populate('homeowner', 'name avatar');
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get jobs applied to by a user (Job Seeker)
router.get('/applied/:userId', async (req, res) => {
  try {
    const jobs = await Job.find({ applicants: req.params.userId }).populate('homeowner', 'name').sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    console.error('Error in /applied/:userId:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get jobs by user (Homeowner)
router.get('/user/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    console.log('Fetching jobs for identifier:', identifier);
    
    let query = { homeowner: identifier };
    
    // If identifier is an email (contains @), search by email
    if (identifier.includes('@')) {
      query = { homeownerEmail: identifier };
    }
    
    const jobs = await Job.find(query).populate('applicants', 'name').sort({ createdAt: -1 });
    console.log('Found jobs count:', jobs.length);
    res.json(jobs);
  } catch (err) {
    console.error('Error in /user/:identifier:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create job
router.post('/', async (req, res) => {
  try {
    const newJob = new Job(req.body);
    await newJob.save();
    res.status(201).json(newJob);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get job details
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('homeowner', 'name avatar email').populate('applicants', 'name avatar email');
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Apply to a job
router.post('/:id/apply', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job.applicants.includes(req.body.userId)) {
      job.applicants.push(req.body.userId);
      await job.save();
    }
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
