import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  database: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    name: process.env.DB_NAME || "biglogistics",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "123456",
    dialect: process.env.DB_DIALECT || "mysql",
    logging: process.env.DB_LOGGING === "true",
    sync: process.env.DB_SYNC !== "false",
    forceSync: process.env.DB_FORCE_SYNC === "true",
    seedAdmin: process.env.DB_SEED_ADMIN !== "false",
  },
};
