import mongoose from "mongoose";
import Ticket from "../models/Ticket";
import Comment from "../models/Comment";
import StatusHistory from "../models/StatusHistory";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from "../constants/enums";
import { isValidStatusTransition } from "../constants/statusTransitions";
import { fieldError } from "../types/apiErrors";
import {
  ServiceError,
  handleDatabaseError,
  assertValidObjectId,
} from "../utils/serviceError";
import { assertUserExists } from "../utils/userHelpers";
import { buildSearchRegex } from "../utils/searchHelpers";
import {
  buildPaginationMeta,
  type PaginationParams,
} from "../utils/paginationHelpers";

const ALLOWED_UPDATE_FIELDS = [
  "title",
  "description",
  "priority",
  "assignedTo",
] as const;

const POPULATE_FIELDS = [
  { path: "createdBy", select: "name email role" },
  { path: "assignedTo", select: "name email role" },
];

type TicketFilters = {
  search?: string;
  status?: string;
  priority?: string;
};

type CreateTicketData = {
  title: string;
  description: string;
  priority: TicketPriority;
  createdBy: string;
  assignedTo?: string;
};

type UpdateTicketData = {
  title?: string;
  description?: string;
  priority?: TicketPriority;
  assignedTo?: string | null;
};

type UpdateTicketStatusData = {
  status: TicketStatus;
  changedBy: string;
};

const buildTicketQuery = (filters: TicketFilters = {}) => {
  const query: {
    status?: TicketStatus;
    priority?: TicketPriority;
    $or?: Array<{ title: RegExp } | { description: RegExp }>;
  } = {};

  if (filters.status) {
    if (!TICKET_STATUSES.includes(filters.status as TicketStatus)) {
      throw new ServiceError("Invalid status filter", 400, [
        fieldError(
          "status",
          `Status must be one of: ${TICKET_STATUSES.join(", ")}`,
        ),
      ]);
    }

    query.status = filters.status as TicketStatus;
  }

  if (filters.priority) {
    if (!TICKET_PRIORITIES.includes(filters.priority as TicketPriority)) {
      throw new ServiceError("Invalid priority filter", 400, [
        fieldError(
          "priority",
          `Priority must be one of: ${TICKET_PRIORITIES.join(", ")}`,
        ),
      ]);
    }

    query.priority = filters.priority as TicketPriority;
  }

  if (filters.search?.trim()) {
    const searchRegex = buildSearchRegex(filters.search);
    query.$or = [{ title: searchRegex }, { description: searchRegex }];
  }

  return query;
};

export const createTicket = async (data: CreateTicketData) => {
  try {
    const { title, description, priority, createdBy, assignedTo } = data;

    if (!title || !description || !priority || !createdBy) {
      throw new ServiceError("Missing required fields", 400, [
        fieldError(
          "unknown",
          "title, description, priority, and createdBy are required",
        ),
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
      ...(assignedTo && { assignedTo }),
    });

    return ticket.populate(POPULATE_FIELDS);
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getAllTickets = async (
  filters: TicketFilters = {},
  pagination: PaginationParams,
) => {
  try {
    const query = buildTicketQuery(filters);

    const [items, total] = await Promise.all([
      Ticket.find(query)
        .populate(POPULATE_FIELDS)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Ticket.countDocuments(query),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, pagination.page, pagination.limit),
    };
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getTicketById = async (id: string) => {
  try {
    assertValidObjectId(id, "ticket id");

    const ticket = await Ticket.findById(id).populate(POPULATE_FIELDS);

    if (!ticket) {
      throw new ServiceError("Ticket not found", 404, [
        fieldError("id", "No ticket found with the provided id"),
      ]);
    }

    return ticket;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const updateTicket = async (id: string, data: UpdateTicketData) => {
  try {
    assertValidObjectId(id, "ticket id");

    const updateData: Record<string, unknown> = {};

    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (data[field] === undefined) {
        continue;
      }

      if (field === "assignedTo") {
        const assigneeId = data.assignedTo;

        if (assigneeId === null || assigneeId === "") {
          updateData.assignedTo = null;
        } else if (assigneeId) {
          await assertUserExists(assigneeId, "assignedTo");
          updateData.assignedTo = assigneeId;
        }

        continue;
      }

      updateData[field] = data[field];
    }

    if (Object.keys(updateData).length === 0) {
      throw new ServiceError("No valid fields provided for update", 400, [
        fieldError(
          "unknown",
          "Provide at least one of: title, description, priority, assignedTo",
        ),
      ]);
    }

    const ticket = await Ticket.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate(POPULATE_FIELDS);

    if (!ticket) {
      throw new ServiceError("Ticket not found", 404, [
        fieldError("id", "No ticket found with the provided id"),
      ]);
    }

    return ticket;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const updateTicketStatus = async (
  id: string,
  { status, changedBy }: UpdateTicketStatusData,
) => {
  const session = await mongoose.startSession();

  try {
    assertValidObjectId(id, "ticket id");

    if (!status) {
      throw new ServiceError("Status is required", 400, [
        fieldError("status", "status is required"),
      ]);
    }

    if (!TICKET_STATUSES.includes(status)) {
      throw new ServiceError("Invalid status", 400, [
        fieldError(
          "status",
          `Status must be one of: ${TICKET_STATUSES.join(", ")}`,
        ),
      ]);
    }

    await assertUserExists(changedBy, "changedBy");

    let updatedTicket;

    await session.withTransaction(async () => {
      const ticket = await Ticket.findById(id).session(session);

      if (!ticket) {
        throw new ServiceError("Ticket not found", 404, [
          "No ticket found with the provided id",
        ]);
      }

      if (!isValidStatusTransition(ticket.status, status)) {
        throw new ServiceError("Invalid status transition", 400, [
          fieldError(
            "status",
            `Cannot transition from ${ticket.status} to ${status}`,
          ),
        ]);
      }

      const fromStatus = ticket.status;
      ticket.status = status;
      await ticket.save({ session });

      await StatusHistory.create(
        [
          {
            ticketId: ticket._id,
            fromStatus,
            toStatus: status,
            changedBy,
          },
        ],
        { session },
      );

      updatedTicket = await Ticket.findById(id)
        .session(session)
        .populate(POPULATE_FIELDS);
    });

    if (!updatedTicket) {
      throw new ServiceError("Ticket not found", 404, [
        fieldError("id", "No ticket found with the provided id"),
      ]);
    }

    return updatedTicket;
  } catch (error) {
    handleDatabaseError(error);
  } finally {
    await session.endSession();
  }
};

export const deleteTicket = async (id: string) => {
  const session = await mongoose.startSession();

  try {
    assertValidObjectId(id, "ticket id");

    let deletedId;

    await session.withTransaction(async () => {
      const ticket = await Ticket.findById(id).session(session).select("_id");

      if (!ticket) {
        throw new ServiceError("Ticket not found", 404, [
          fieldError("id", "No ticket found with the provided id"),
        ]);
      }

      await Comment.deleteMany({ ticketId: id }).session(session);
      await StatusHistory.deleteMany({ ticketId: id }).session(session);
      await Ticket.findByIdAndDelete(id).session(session);

      deletedId = ticket._id;
    });

    return { id: deletedId };
  } catch (error) {
    handleDatabaseError(error);
  } finally {
    await session.endSession();
  }
};
