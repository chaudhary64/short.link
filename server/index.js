import { port } from "./config/settings.js";
import app from "./app.js";
import { redisClient } from "./db/index.js";

redisClient.on("error", (err) => console.error("Redis Client Error:", err));
redisClient.on("connect", () => console.log("Connected to Redis successfully"));

const startServer = async () => {
  try {
    await redisClient.connect();

    app.listen(port, (err) => {
      if (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
      }
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
