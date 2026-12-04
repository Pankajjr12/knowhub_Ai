
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import authRoutes from "./modules/auth/auth.routes";
import workspaceRoutes from "./modules/workspaces/workspace.routes";
import documentRoutes from "./modules/documents/document.routes";
import chatRoutes from "./modules/chat/chat.routes";
import searchRoutes from "./modules/search/search.routes";
import { apiRateLimiter } from "./middleware/rate-limit.middleware";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

app.use(helmet());

// app.use(cors({
//   origin: process.env.WEB_URL || "http://localhost:5173",
//   credentials: true,
// }));

const allowedOrigins = [
  "https://knowhub-ai.vercel.app",
  "http://localhost:5173",
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked origin: ${origin}`));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(apiRateLimiter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/search", searchRoutes);

app.use(errorHandler);
export default app;
