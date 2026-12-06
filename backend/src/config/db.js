import 'dotenv/config';
import mongoose from 'mongoose';
import { MongoClient } from 'mongodb';

// Native MongoDB client used by Better Auth
export const mongoClient = new MongoClient(process.env.MONGO_URI);
export const mongoDb = mongoClient.db();

const connectDB = async () => {
  try {
    // Connect Mongoose (for your app models) and native MongoClient (for Better Auth)
    const conn = await mongoose.connect(process.env.MONGO_URI);
    await mongoClient.connect();
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1); // Exit process with failure
  }
};

export default connectDB;
