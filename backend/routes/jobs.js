const express = require('express');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const User = require('../models/User');
const { requireAuth, requireAdmin } = require('./auth');

const router = express.Router();

const ALLOWED_JOB_STATUSES = ['Open', 'Closed', 'Completed'];
const ALLOWED_ADMIN_ROLES = ['Homeowner', 'Worker', 'admin', null];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Get all jobs with search, category, price, status, and sort filters
router.get('/', async (req, res) => {
  const { search, category, minPrice, maxPrice, sort, status } = req.query;

  const query = {};
  if (search && search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { title: safeRegex },
      { description: safeRegex },
      { location: safeRegex },
      { category: safeRegex }
    ];
  }

  if (category && category !== 'All') {
    query.category = category;
  }

  if (status && status !== 'All' && ALLOWED_JOB_STATUSES.includes(status)) {
    query.status = status;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter = {};
    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      priceFilter.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      priceFilter.$lte = Number(maxPrice);
    }
    if (Object.keys(priceFilter).length > 0) {
      query.price = priceFilter;
    }
  }

  let sortOptions = { createdAt: -1 };
  if (sort === 'priceLowHigh') sortOptions = { price: 1, createdAt: -1 };
  if (sort === 'priceHighLow') sortOptions = { price: -1, createdAt: -1 };
  if (sort === 'newest') sortOptions = { createdAt: -1 };

  try {
    const jobs = await Job.find(query)
      .sort(sortOptions)
      .populate('homeowner', 'name avatar');
    return res.json(jobs);
  } catch (err) {
    console.error('Error fetching jobs:', err);
    return res.status(500).json({ error: 'Failed to load jobs.' });
  }
});

// Admin: list all jobs with filters and moderation stats
router.get('/admin/jobs', requireAuth, requireAdmin, async (req, res) => {
  const { status, category, search } = req.query;
  const query = {};

  if (status && status !== 'All' && ALLOWED_JOB_STATUSES.includes(status)) {
    query.status = status;
  }
  if (category && category !== 'All') {
    query.category = category;
  }
  if (search && search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: safeRegex }, { description: safeRegex }, { location: safeRegex }];
  }

  try {
    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .populate('homeowner', 'name email role')
      .populate('applicants', 'name email');

    const stats = {
      total: jobs.length,
      open: jobs.filter((j) => (j.status || 'Open') === 'Open').length,
      closed: jobs.filter((j) => j.status === 'Closed').length,
      completed: jobs.filter((j) => j.status === 'Completed').length
    };

    return res.json({ jobs, stats });
  } catch (err) {
    console.error('Admin fetch jobs error:', err);
    return res.status(500).json({ error: 'Failed to load jobs for admin review.' });
  }
});

// Admin: update any job status (moderation)
router.patch('/admin/jobs/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid job ID.' });
  }
  if (!ALLOWED_JOB_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be Open, Closed, or Completed.' });
  }

  try {
    const job = await Job.findByIdAndUpdate(id, { status }, { new: true })
      .populate('homeowner', 'name email role')
      .populate('applicants', 'name email');

    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json({ job });
  } catch (err) {
    console.error('Admin update job status error:', err);
    return res.status(500).json({ error: 'Failed to update job status.' });
  }
});

// Admin: delete a job listing (moderation)
router.delete('/admin/jobs/:id', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid job ID.' });
  }

  try {
    const deleted = await Job.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json({ message: 'Job removed successfully.', id });
  } catch (err) {
    console.error('Admin delete job error:', err);
    return res.status(500).json({ error: 'Failed to remove job.' });
  }
});

// Admin: list all users
router.get('/admin/users', requireAuth, requireAdmin, async (req, res) => {
  const { role, search } = req.query;
  const query = {};

  if (role && role !== 'All') {
    query.role = role === 'Unassigned' ? null : role;
  }
  if (search && search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  try {
    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    const stats = {
      total: users.length,
      homeowners: users.filter((u) => u.role === 'Homeowner').length,
      workers: users.filter((u) => u.role === 'Worker').length,
      admins: users.filter((u) => String(u.role || '').toLowerCase() === 'admin').length
    };
    return res.json({ users, stats });
  } catch (err) {
    console.error('Admin fetch users error:', err);
    return res.status(500).json({ error: 'Failed to load users for admin review.' });
  }
});

// Admin: update a user's role (moderation)
router.patch('/admin/users/:id/role', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { role } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }
  if (!ALLOWED_ADMIN_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid role value.' });
  }
  if (req.user.id === id && String(role || '').toLowerCase() !== 'admin') {
    return res.status(400).json({ error: 'You cannot remove your own admin privileges.' });
  }

  try {
    const user = await User.findByIdAndUpdate(id, { role }, { new: true }).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ user });
  } catch (err) {
    console.error('Admin update user role error:', err);
    return res.status(500).json({ error: 'Failed to update user role.' });
  }
});

// Get jobs applied to by a user (Job Seeker)
router.get('/applied/:userId', async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.json([]);
  }

  try {
    const jobs = await Job.find({ applicants: userId })
      .populate('homeowner', 'name avatar')
      .sort({ createdAt: -1 });
    return res.json(jobs);
  } catch (err) {
    console.error('Error in /applied/:userId:', err);
    return res.status(500).json({ error: 'Failed to load your applications.' });
  }
});

// Get jobs posted by a homeowner (by ObjectId and optional email fallback)
router.get('/user/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    const emailFallback = req.query?.email?.trim().toLowerCase();

    let query;
    if (identifier.includes('@')) {
      query = { homeownerEmail: identifier.trim().toLowerCase() };
    } else if (mongoose.Types.ObjectId.isValid(identifier)) {
      query = emailFallback
        ? { $or: [{ homeowner: identifier }, { homeownerEmail: emailFallback }] }
        : { homeowner: identifier };
    } else if (emailFallback) {
      query = { homeownerEmail: emailFallback };
    } else {
      return res.json([]);
    }

    const jobs = await Job.find(query)
      .populate('applicants', 'name avatar')
      .populate('homeowner', 'name avatar')
      .sort({ createdAt: -1 });

    return res.json(jobs);
  } catch (err) {
    console.error('Error in /user/:identifier:', err);
    return res.status(500).json({ error: 'Failed to load your posted tasks.' });
  }
});

// Create job
router.post('/', async (req, res) => {
  const { title, description, category, price, location, homeowner, homeownerEmail, image } =
    req.body || {};

  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: 'Task title is required.' });
  }
  if (!description || !String(description).trim()) {
    return res.status(400).json({ error: 'Task description is required.' });
  }
  if (!category || !String(category).trim()) {
    return res.status(400).json({ error: 'Category is required.' });
  }
  const numericPrice = Number(price);
  if (Number.isNaN(numericPrice) || numericPrice <= 0) {
    return res.status(400).json({ error: 'Pay rate must be greater than $0.' });
  }
  if (!homeowner || !mongoose.Types.ObjectId.isValid(homeowner)) {
    return res.status(400).json({ error: 'A valid homeowner account is required to post a task.' });
  }

  try {
    const newJob = new Job({
      homeowner,
      homeownerEmail: homeownerEmail ? String(homeownerEmail).trim().toLowerCase() : undefined,
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category).trim(),
      price: numericPrice,
      location: location ? String(location).trim() : '',
      images: image ? [image] : []
    });

    await newJob.save();
    await newJob.populate('homeowner', 'name avatar');
    return res.status(201).json(newJob);
  } catch (err) {
    console.error('Error creating job:', err);
    return res.status(500).json({ error: 'Failed to create task.' });
  }
});

// Update job status (Homeowner owner or Admin)
router.patch('/:id/status', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid job ID.' });
  }
  if (!ALLOWED_JOB_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Status must be Open, Closed, or Completed.' });
  }

  try {
    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const isOwner =
      String(job.homeowner) === String(req.user.id) ||
      (job.homeownerEmail &&
        req.user.email &&
        job.homeownerEmail.toLowerCase() === req.user.email.toLowerCase());
    const isAdmin = String(req.user.role || '').toLowerCase() === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Only the task poster or an admin can update status.' });
    }

    job.status = status;
    await job.save();
    await job.populate('applicants', 'name avatar');
    await job.populate('homeowner', 'name avatar');

    return res.json(job);
  } catch (err) {
    console.error('Error updating job status:', err);
    return res.status(500).json({ error: 'Failed to update task status.' });
  }
});

// Apply to a job
router.post('/:id/apply', async (req, res) => {
  const { id } = req.params;
  const { userId } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid task ID.' });
  }
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ error: 'A valid Job Seeker account is required to apply.' });
  }

  try {
    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    if (job.status && job.status !== 'Open') {
      return res.status(400).json({ error: 'This task is no longer accepting applications.' });
    }
    if (String(job.homeowner) === String(userId)) {
      return res.status(400).json({ error: 'You cannot apply to your own posted task.' });
    }

    const alreadyApplied = job.applicants.some((appId) => String(appId) === String(userId));
    if (!alreadyApplied) {
      job.applicants.push(userId);
      await job.save();
    }

    await job.populate('homeowner', 'name avatar');
    return res.json(job);
  } catch (err) {
    console.error('Error applying to job:', err);
    return res.status(500).json({ error: 'Failed to submit application.' });
  }
});

// Get job details
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid task ID.' });
  }

  try {
    const job = await Job.findById(id)
      .populate('homeowner', 'name avatar email')
      .populate('applicants', 'name avatar email');

    if (!job) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    return res.json(job);
  } catch (err) {
    console.error('Error fetching job details:', err);
    return res.status(500).json({ error: 'Failed to load task details.' });
  }
});

module.exports = router;
