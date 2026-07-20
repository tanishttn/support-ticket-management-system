import Comment from "../models/Comment";
import Ticket from "../models/Ticket";
import User from "../models/User";
import {
  ServiceError,
  handleDatabaseError,
  assertValidObjectId,
} from "../utils/serviceError";

const POPULATE_FIELDS = [
  { path: "createdBy", select: "name email role" },
];

const assertTicketExists = async (ticketId) => {
  assertValidObjectId(ticketId, "ticket id");

  const ticket = await Ticket.findById(ticketId).select("_id");

  if (!ticket) {
    throw new ServiceError("Ticket not found", 404, [
      "No ticket found with the provided id",
    ]);
  }

  return ticket;
};

const assertUserExists = async (userId, fieldName = "createdBy") => {
  assertValidObjectId(userId, fieldName);

  const user = await User.findById(userId).select("_id");

  if (!user) {
    throw new ServiceError(`${fieldName} not found`, 404, [
      `No user found for ${fieldName}`,
    ]);
  }

  return user;
};

export const createComment = async (ticketId, data) => {
  try {
    const { message, createdBy } = data;

    if (!message || !createdBy) {
      throw new ServiceError("Missing required fields", 400, [
        "message and createdBy are required",
      ]);
    }

    await assertTicketExists(ticketId);
    await assertUserExists(createdBy, "createdBy");

    const comment = await Comment.create({
      ticketId,
      message,
      createdBy,
    });

    return comment.populate(POPULATE_FIELDS);
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getCommentsByTicketId = async (ticketId) => {
  try {
    await assertTicketExists(ticketId);

    return Comment.find({ ticketId })
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: 1 });
  } catch (error) {
    handleDatabaseError(error);
  }
};
