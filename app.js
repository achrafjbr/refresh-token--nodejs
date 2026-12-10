import express from "express";
import { configDotenv } from "dotenv";
import cookieParser from "cookie-parser";
import bootstrap from "./utils/bootstarp.js";
import connectDataBase from "./config/database.config.js";
import { authRoute } from "./routes/auth.route.js";

configDotenv();

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRoute);

app.use((error, req, res, _) => {
  return res
    .status(error.statusCode)
    .json({ message: error.message, statusCode: error.statusCode });
});

// Starting the server.
bootstrap(() =>
  app.listen(process.env.PORT, async (error) => {
    if (!error) {
      await connectDataBase(process.env.DB_NAME);
      console.log("Server listening");
    }
  }),
);
