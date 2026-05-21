const mongoose = require('mongoose');
require('dotenv').config();

const Job = require('./models/Job');
const User = require('./models/User');

async function checkData() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('DB Connected');
  
  const jobs = await Job.find().populate('homeowner');
  console.log('Total Jobs:', jobs.length);
  
  jobs.forEach(job => {
    console.log(`Job: ${job.title}, Homeowner: ${job.homeowner?.name}, ID: ${job.homeowner?._id}, Email: ${job.homeownerEmail}`);
  });

  const users = await User.find();
  console.log('Total Users:', users.length);
  users.forEach(u => {
    console.log(`User: ${u.name}, ID: ${u._id}, Email: ${u.email}, Role: ${u.role}`);
  });

  mongoose.connection.close();
}

checkData();
