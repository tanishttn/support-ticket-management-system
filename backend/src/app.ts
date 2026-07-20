import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import ticketRoutes from "./routes/ticket.routes";
import userRoutes from "./routes/user.routes";

const app = express();

app.use(cors());
app.use(express.json());
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "Server is running",
  });
});

app.use(
  "/api/tickets",
  ticketRoutes,
);

app.use(
  "/api/users",
  userRoutes,
);

export default app;
