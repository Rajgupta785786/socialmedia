const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/social_media_db';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000 // Fast fail in 4s instead of hanging 10s
    });
    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error(`\n❌ MongoDB Connection Error: ${error.message}`);
    console.log(`
======================================================================
  ⚠️  ACTION REQUIRED: MONGODB IS NOT RUNNING OR UNREACHABLE
======================================================================
  To fix this error, choose either Option 1 or Option 2:

  👉 OPTION 1 (EASIEST - Free Cloud DB in 1 minute):
     1. Create a free cluster on https://www.mongodb.com/cloud/atlas
     2. Copy your connection URI
     3. Open .env in this project and paste your URI:
        MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/social_media_db?retryWrites=true&w=majority

  👉 OPTION 2 (Local MongoDB on Windows):
     1. Download MongoDB Community Server: https://www.mongodb.com/try/download/community
     2. Open Command Prompt as Administrator and run:
        net start MongoDB
======================================================================\n`);
  }
};

module.exports = connectDB;
