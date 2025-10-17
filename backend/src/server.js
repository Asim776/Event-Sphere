import app from './app.js';
import { connectMongo } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  await connectMongo();
  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

start();

