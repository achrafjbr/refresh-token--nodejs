import express from "express";
import connectDataBase from "./config/database.config.js";
import { configDotenv } from "dotenv";
configDotenv();
import cookieParser from "cookie-parser";
const app = express();

app.use(express.json());
app.use(cookieParser());

const bootstrap = async () => {
  app.listen(process.env.PORT, async (error) => {
    if (!error) {
      await connectDataBase(process.env.DB_NAME);
      console.log("Server listening");
    }
  });
};

// Starting the server.
bootstrap();
