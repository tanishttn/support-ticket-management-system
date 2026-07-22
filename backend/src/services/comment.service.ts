import Comment from "../models/Comment";
import Ticket from "../models/Ticket";
import { fieldError } from "../types/apiErrors";
import {
  ServiceError,
  handleDatabaseError,
  assertValidObjectId,
} from "../utils/serviceError";
import { assertUserExists } from "../utils/userHelpers";
import {
  buildPaginationMeta,
  type PaginationParams,
} from "../utils/paginationHelpers";

const POPULATE_FIELDS = [{ path: "createdBy", select: "name email role" }];

type CreateCommentData = {
  message: string;
  createdBy: string;
};

const assertTicketExists = async (ticketId: string) => {
  assertValidObjectId(ticketId, "ticket id");

  const ticket = await Ticket.findById(ticketId).select("_id");

  if (!ticket) {
    throw new ServiceError("Ticket not found", 404, [
      fieldError("ticketId", "No ticket found with the provided id"),
    ]);
  }

  return ticket;
};

export const createComment = async (
  ticketId: string,
  data: CreateCommentData,
) => {
  try {
    const { message, createdBy } = data;

    if (!message || !createdBy) {
      throw new ServiceError("Missing required fields", 400, [
        fieldError("unknown", "message and createdBy are required"),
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

export const getCommentsByTicketId = async (
  ticketId: string,
  pagination: PaginationParams,
) => {
  try {
    await assertTicketExists(ticketId);

    const query = { ticketId };

    const [items, total] = await Promise.all([
      Comment.find(query)
        .populate(POPULATE_FIELDS)
        .sort({ createdAt: 1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Comment.countDocuments(query),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(
        total,
        pagination.page,
        pagination.limit,
      ),
    };
  } catch (error) {
    handleDatabaseError(error);
  }
};
