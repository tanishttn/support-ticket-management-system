import { Schema, model, HydratedDocument, Types } from "mongoose";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketPriority,
  TicketStatus,
} from "../constants/enums";

export interface ITicket {
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo?: Types.ObjectId;
  createdBy: Types.ObjectId;
}

export type TicketDocument = HydratedDocument<ITicket>;

const ticketSchema = new Schema<ITicket>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    priority: {
      type: String,
      required: [true, "Priority is required"],
      enum: {
        values: TICKET_PRIORITIES,
        message: "Priority must be one of: Low, Medium, High",
      },
    },
    status: {
      type: String,
      required: [true, "Status is required"],
      enum: {
        values: TICKET_STATUSES,
        message:
          "Status must be one of: Open, In Progress, Resolved, Closed, Cancelled",
      },
      default: "Open",
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator is required"],
    },
  },
  {
    timestamps: true,
  },
);

ticketSchema.index({ status: 1 });
ticketSchema.index({ priority: 1 });
ticketSchema.index({ title: "text" });
ticketSchema.index({ createdBy: 1 });
ticketSchema.index({ assignedTo: 1 });

const Ticket = model<ITicket>("Ticket", ticketSchema);

export default Ticket;
