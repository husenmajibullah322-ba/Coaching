import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`[JNV MISSIONS API] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(`[JNV MISSIONS API] Allowed CLIENT_URL: ${env.clientUrl}`);
  if (!env.mongodbUri) {
    console.warn('[JNV MISSIONS API] Warning: MONGODB_URI is not set in .env yet.');
  }
});
