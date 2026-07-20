import { Router } from "express";
import {
  createTicket,
  getTickets,
  getTicket,
  updateTicket,
  deleteTicket,
} from "../controllers/ticket.controller";
import { createTicketValidation, updateTicketValidation } from "../validators/ticket.validator";
import commentRoutes from "./comment.routes";

const router = Router();

router.post("/", createTicketValidation, createTicket);
router.get("/", getTickets);
router.use("/:ticketId/comments", commentRoutes);
router.get("/:id", getTicket);
router.put("/:id", updateTicketValidation, updateTicket);
router.delete("/:id", deleteTicket);

export default router;
