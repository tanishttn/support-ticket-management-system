import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import ticketRoutes from "./routes/ticket.routes";
import userRoutes from "./routes/user.routes";
import { notFoundHandler } from "./middlewares/notFound.middleware";
import { errorHandler } from "./middlewares/error.middleware";
import { sendSuccess } from "./utils/controllerHelpers";

const app = express();

app.use(cors());
app.use(express.json());
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health", (_req, res) => {
  return sendSuccess(res, 200, { message: "Server is running" });
});

app.use("/api/tickets", ticketRoutes);
app.use("/api/users", userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
