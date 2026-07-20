import { Schema, model, HydratedDocument, Types } from "mongoose";

export interface IComment {
  ticketId: Types.ObjectId;
  message: string;
  createdBy: Types.ObjectId;
}

export type CommentDocument = HydratedDocument<IComment>;

const commentSchema = new Schema<IComment>(
  {
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
      required: [true, "Ticket is required"],
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator is required"],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

commentSchema.index({ ticketId: 1 });
commentSchema.index({ createdBy: 1 });

const Comment = model<IComment>("Comment", commentSchema);

export default Comment;
