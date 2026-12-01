import { Server } from 'http';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/db';
import { migrateLegacyUserRoles, seedAdmin } from './config/seedAdmin';
import { seedDefaultDepartments } from './services/department.service';
import app from './app';

let server: Server | undefined;
let isShuttingDown = false;

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Gracefully shutting down server...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    }

    await disconnectDatabase();
    console.log('Server and MongoDB connection closed cleanly.');
    process.exit(exitCode);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
}

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    await migrateLegacyUserRoles();
    await seedDefaultDepartments();
    await seedAdmin();

    server = app.listen(env.PORT, () => {
      console.log(
        `🚀 TaskFlow server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`,
      );
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`❌ Failed to start server: ${message}`);
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT', 0);
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM', 0);
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('Unhandled Promise Rejection:', reason);
  void shutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error.message);
  void shutdown('uncaughtException', 1);
});

void startServer();

