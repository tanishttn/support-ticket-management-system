import * as ticketService from "../services/ticket.service";
import {
  sendSuccess,
  sendError,
  handleServiceError,
} from "../utils/controllerHelpers";

export const createTicket = async (req, res) => {
  try {
    const { title, description, priority, createdBy, assignedTo } = req.body;

    const missingFields = [];

    if (!title?.trim()) missingFields.push("title");
    if (!description?.trim()) missingFields.push("description");
    if (!priority) missingFields.push("priority");
    if (!createdBy) missingFields.push("createdBy");

    if (missingFields.length > 0) {
      return sendError(res, 400, "Validation failed", [
        `Missing required fields: ${missingFields.join(", ")}`,
      ]);
    }

    const ticket = await ticketService.createTicket({
      title,
      description,
      priority,
      createdBy,
      assignedTo,
    });

    return sendSuccess(res, 201, ticket);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getTickets = async (req, res) => {
  try {
    const { search, status, priority } = req.query;

    const tickets = await ticketService.getAllTickets({
      search,
      status,
      priority,
    });

    return sendSuccess(res, 200, tickets);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", ["Ticket id is required"]);
    }

    const ticket = await ticketService.getTicketById(id);

    return sendSuccess(res, 200, ticket);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const updateTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", ["Ticket id is required"]);
    }

    const { title, description, priority, assignedTo } = req.body;
    const hasUpdateField = [title, description, priority, assignedTo].some(
      (field) => field !== undefined,
    );

    if (!hasUpdateField) {
      return sendError(res, 400, "Validation failed", [
        "Provide at least one of: title, description, priority, assignedTo",
      ]);
    }

    const ticket = await ticketService.updateTicket(id, {
      title,
      description,
      priority,
      assignedTo,
    });

    return sendSuccess(res, 200, ticket);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", ["Ticket id is required"]);
    }

    await ticketService.deleteTicket(id);

    return res.status(204).send();
  } catch (error) {
    return handleServiceError(error, res);
  }
};
