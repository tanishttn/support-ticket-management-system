import { Schema, model, HydratedDocument, Types } from "mongoose";
import { TICKET_STATUSES, TicketStatus } from "../constants/enums";

export interface IStatusHistory {
  ticketId: Types.ObjectId;
  fromStatus?: TicketStatus;
  toStatus: TicketStatus;
  changedBy: Types.ObjectId;
}

export type StatusHistoryDocument = HydratedDocument<IStatusHistory>;

const statusHistorySchema = new Schema<IStatusHistory>(
  {
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
      required: [true, "Ticket is required"],
    },
    fromStatus: {
      type: String,
      enum: {
        values: TICKET_STATUSES,
        message:
          "From status must be one of: Open, In Progress, Resolved, Closed, Cancelled",
      },
    },
    toStatus: {
      type: String,
      required: [true, "To status is required"],
      enum: {
        values: TICKET_STATUSES,
        message:
          "To status must be one of: Open, In Progress, Resolved, Closed, Cancelled",
      },
    },
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Changed by user is required"],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

statusHistorySchema.index({ ticketId: 1 });
statusHistorySchema.index({ ticketId: 1, createdAt: -1 });
statusHistorySchema.index({ changedBy: 1 });

const StatusHistory = model<IStatusHistory>(
  "StatusHistory",
  statusHistorySchema,
);

export default StatusHistory;
