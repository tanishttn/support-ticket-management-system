import type { Request, Response } from "express";
import * as ticketService from "../services/ticket.service";
import {
  sendSuccess,
  sendPaginatedSuccess,
  sendError,
  handleServiceError,
  fieldError,
} from "../utils/controllerHelpers";
import { getQueryValue, getRouteParam } from "../utils/requestHelpers";
import { getPaginationParams } from "../utils/paginationHelpers";

export const createTicket = async (req: Request, res: Response) => {
  try {
    const { title, description, priority, createdBy, assignedTo } = req.body;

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

export const getTickets = async (req: Request, res: Response) => {
  try {
    const pagination = getPaginationParams(req.query);
    const result = await ticketService.getAllTickets(
      {
        search: getQueryValue(req.query.search),
        status: getQueryValue(req.query.status),
        priority: getQueryValue(req.query.priority),
      },
      pagination,
    );

    return sendPaginatedSuccess(
      res,
      200,
      result!.items,
      result!.pagination,
    );
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getTicket = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const ticket = await ticketService.getTicketById(getRouteParam(id!));

    return sendSuccess(res, 200, ticket);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const updateTicket = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", [
        fieldError("id", "Ticket id is required"),
      ]);
    }

    const { title, description, priority, assignedTo } = req.body;
    const hasUpdateField = [title, description, priority, assignedTo].some(
      (field) => field !== undefined,
    );

    if (!hasUpdateField) {
      return sendError(res, 400, "Validation failed", [
        fieldError(
          "unknown",
          "Provide at least one of: title, description, priority, assignedTo",
        ),
      ]);
    }

    const ticket = await ticketService.updateTicket(getRouteParam(id), {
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

export const updateTicketStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, changedBy } = req.body;

    const ticket = await ticketService.updateTicketStatus(getRouteParam(id!), {
      status,
      changedBy,
    });

    return sendSuccess(res, 200, ticket);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const deleteTicket = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await ticketService.deleteTicket(getRouteParam(id!));

    return res.status(204).send();
  } catch (error) {
    return handleServiceError(error, res);
  }
};
