const mongoose = require('mongoose');

module.exports = async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('MONGO_URI .env faylida berilmagan');
  await mongoose.connect(uri);
  console.log('MongoDB ulandi');
  return mongoose.connection;
};
