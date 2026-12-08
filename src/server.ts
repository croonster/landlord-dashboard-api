import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connectDb } from "./db.js";
import { cognitoVerifier } from "./middleware/auth.js";

const config = loadConfig();
await connectDb(config);
const verifyToken = await cognitoVerifier(config.COGNITO_USER_POOL_ID, config.COGNITO_CLIENT_IDS);
createApp({ verifyToken, corsOrigins: config.CORS_ORIGINS }).listen(config.PORT, () => {
  console.log(`API listening on http://localhost:${config.PORT}`);
});
