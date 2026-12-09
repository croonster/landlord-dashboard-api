import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connectDb } from "./db.js";
import { verifierFor } from "./middleware/auth.js";

const config = loadConfig();
await connectDb(config);
const verifyToken = await verifierFor(config);
createApp({ verifyToken, corsOrigins: config.CORS_ORIGINS }).listen(config.PORT, () => {
  console.log(`API listening on http://localhost:${config.PORT} (auth: ${config.AUTH_MODE})`);
});
