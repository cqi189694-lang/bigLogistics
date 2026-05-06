import cors from "cors";
import express from "express";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import apiRouter from "./routes/index.js";

const app = express();

app.use((req, res, next) => {
  res.charset = "utf-8";
  next();
});

app.use(
  cors({
    origin: env.frontendOrigin,
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
  })
);
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({
    code: 0,
    message: "Biglogistics backend is running",
    data: { docs: "/api/health" },
  });
});

app.use("/api", apiRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
