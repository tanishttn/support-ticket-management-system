import { Router } from "express";
import {
  createTicket,
  getTickets,
  getTicket,
  updateTicket,
  updateTicketStatus,
  deleteTicket,
} from "../controllers/ticket.controller";
import {
  createTicketValidation,
  updateTicketValidation,
  updateTicketStatusValidation,
  ticketIdParamValidation,
} from "../validators/ticket.validator";
import commentRoutes from "./comment.routes";

const router = Router();

router.post("/", createTicketValidation, createTicket);
router.get("/", getTickets);
router.use("/:ticketId/comments", commentRoutes);
router.get("/:id", ticketIdParamValidation, getTicket);
router.put("/:id", updateTicketValidation, updateTicket);
router.patch("/:id/status", updateTicketStatusValidation, updateTicketStatus);
router.delete("/:id", ticketIdParamValidation, deleteTicket);

export default router;
