import mongoose from 'mongoose';
import { env } from './env';
import { DatabaseConnectionStatus } from '../types/api.types';

let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on('error', (err: Error) => {
    console.error('MongoDB runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    if (env.NODE_ENV !== 'test') {
      console.warn('MongoDB disconnected');
    }
  });

  mongoose.connection.on('reconnected', () => {
    if (env.NODE_ENV !== 'test') {
      console.log('MongoDB reconnected');
    }
  });
}

export async function connectDatabase(): Promise<void> {
  registerConnectionListeners();

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(
    `✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`,
  );
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export function getDatabaseStatus(): DatabaseConnectionStatus {
  switch (mongoose.connection.readyState) {
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'disconnected';
  }
}

