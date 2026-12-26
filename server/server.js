import app from './app.js';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';

export async function startServer() {
  try {
    await connectDB();

    const server = app.listen(config.port, () => {
      console.log(`E-COM API listening on port ${config.port}.`);
    });

    server.on('error', (error) => {
      console.error(
        `HTTP server failed to start (${error.code || error.name || 'UnknownError'}).`,
      );
      process.exitCode = 1;
    });
  } catch (error) {
    console.error('Server startup aborted because the database connection failed.');
    process.exitCode = 1;
  }
}
