const mongoose = require('mongoose');

/**
 * Extract database name from a MongoDB URI if present.
 * @param {string} uri
 * @returns {boolean}
 */
const hasDatabaseInUri = (uri) => {
  const withoutQuery = uri.split('?')[0];
  const match = withoutQuery.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/]+)$/);
  return Boolean(match && match[1]);
};

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  const options = {
    serverSelectionTimeoutMS: 10000
  };

  // Default to a dedicated app database if MONGO_URI omits the database path
  if (!hasDatabaseInUri(mongoUri)) {
    options.dbName = process.env.MONGO_DB_NAME || 'northstar_web_studio';
  }

  try {
    const conn = await mongoose.connect(mongoUri, options);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
