import Ticket from "../models/Ticket";
import User from "../models/User";
import Comment from "../models/Comment";
import StatusHistory from "../models/StatusHistory";
import { TICKET_PRIORITIES, TICKET_STATUSES } from "../constants/enums";
import {
  ServiceError,
  handleDatabaseError,
  assertValidObjectId,
} from "../utils/serviceError";

const ALLOWED_UPDATE_FIELDS = [
  "title",
  "description",
  "priority",
  "assignedTo",
];

const POPULATE_FIELDS = [
  { path: "createdBy", select: "name email role" },
  { path: "assignedTo", select: "name email role" },
];

const assertUserExists = async (userId, fieldName = "user") => {
  assertValidObjectId(userId, fieldName);

  const user = await User.findById(userId).select("_id");

  if (!user) {
    throw new ServiceError(`${fieldName} not found`, 404, [
      `No user found for ${fieldName}`,
    ]);
  }

  return user;
};

const buildTicketQuery = (filters = {}) => {
  const query = {};

  if (filters.status) {
    if (!TICKET_STATUSES.includes(filters.status)) {
      throw new ServiceError("Invalid status filter", 400, [
        `Status must be one of: ${TICKET_STATUSES.join(", ")}`,
      ]);
    }

    query.status = filters.status;
  }

  if (filters.priority) {
    if (!TICKET_PRIORITIES.includes(filters.priority)) {
      throw new ServiceError("Invalid priority filter", 400, [
        `Priority must be one of: ${TICKET_PRIORITIES.join(", ")}`,
      ]);
    }

    query.priority = filters.priority;
  }

  if (filters.search?.trim()) {
    const searchRegex = new RegExp(filters.search.trim(), "i");
    query.$or = [{ title: searchRegex }, { description: searchRegex }];
  }

  return query;
};

export const createTicket = async (data) => {
  try {
    const { title, description, priority, status, createdBy, assignedTo } = data;

    if (!title || !description || !priority || !createdBy) {
      throw new ServiceError("Missing required fields", 400, [
        "title, description, priority, and createdBy are required",
      ]);
    }

    if (status && !TICKET_STATUSES.includes(status)) {
      throw new ServiceError("Invalid status", 400, [
        `Status must be one of: ${TICKET_STATUSES.join(", ")}`,
      ]);
    }

    await assertUserExists(createdBy, "createdBy");

    if (assignedTo) {
      await assertUserExists(assignedTo, "assignedTo");
    }

    const ticket = await Ticket.create({
      title,
      description,
      priority,
      createdBy,
      ...(status && { status }),
      ...(assignedTo && { assignedTo }),
    });

    return ticket.populate(POPULATE_FIELDS);
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getAllTickets = async (filters = {}) => {
  try {
    const query = buildTicketQuery(filters);

    return Ticket.find(query)
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 });
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getTicketById = async (id) => {
  try {
    assertValidObjectId(id, "ticket id");

    const ticket = await Ticket.findById(id).populate(POPULATE_FIELDS);

    if (!ticket) {
      throw new ServiceError("Ticket not found", 404, [
        "No ticket found with the provided id",
      ]);
    }

    return ticket;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const updateTicket = async (id, data) => {
  try {
    assertValidObjectId(id, "ticket id");

    const updateData = {};

    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (data[field] === undefined) {
        continue;
      }

      if (field === "assignedTo") {
        if (data.assignedTo === null || data.assignedTo === "") {
          updateData.assignedTo = null;
        } else {
          await assertUserExists(data.assignedTo, "assignedTo");
          updateData.assignedTo = data.assignedTo;
        }

        continue;
      }

      updateData[field] = data[field];
    }

    if (Object.keys(updateData).length === 0) {
      throw new ServiceError("No valid fields provided for update", 400, [
        "Provide at least one of: title, description, priority, assignedTo",
      ]);
    }

    const ticket = await Ticket.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate(POPULATE_FIELDS);

    if (!ticket) {
      throw new ServiceError("Ticket not found", 404, [
        "No ticket found with the provided id",
      ]);
    }

    return ticket;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const deleteTicket = async (id) => {
  try {
    assertValidObjectId(id, "ticket id");

    const ticket = await Ticket.findById(id).select("_id");

    if (!ticket) {
      throw new ServiceError("Ticket not found", 404, [
        "No ticket found with the provided id",
      ]);
    }

    await Promise.all([
      Comment.deleteMany({ ticketId: id }),
      StatusHistory.deleteMany({ ticketId: id }),
      Ticket.findByIdAndDelete(id),
    ]);

    return { id: ticket._id };
  } catch (error) {
    handleDatabaseError(error);
  }
};
