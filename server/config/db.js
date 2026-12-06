const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const looksLikePlaceholder =
    !uri ||
    /<[^>]+>/.test(uri) ||
    /your_mongodb_connection_string|cluster-host|username:password/i.test(uri);

  if (looksLikePlaceholder) {
    throw new Error('MONGODB_URI is missing or still contains example placeholders.');
  }

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected (${conn.connection.name})`);
  } catch (error) {
    const safeMessage = String(error.message || 'Unknown connection error')
      .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted MongoDB connection string]')
      .replace(/(password|pwd)=\S+/gi, '$1=[redacted]');
    error.message = safeMessage;
    throw error;
  }
};

module.exports = connectDB;
