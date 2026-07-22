import type { Request, Response } from "express";
import * as commentService from "../services/comment.service";
import {
  sendSuccess,
  sendPaginatedSuccess,
  handleServiceError,
} from "../utils/controllerHelpers";
import { getRouteParam } from "../utils/requestHelpers";
import { getPaginationParams } from "../utils/paginationHelpers";

export const createComment = async (req: Request, res: Response) => {
  try {
    const { ticketId } = req.params;
    const { message, createdBy } = req.body;

    const comment = await commentService.createComment(getRouteParam(ticketId!), {
      message,
      createdBy,
    });

    return sendSuccess(res, 201, comment);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getComments = async (req: Request, res: Response) => {
  try {
    const { ticketId } = req.params;
    const pagination = getPaginationParams(req.query);
    const result = await commentService.getCommentsByTicketId(
      getRouteParam(ticketId!),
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
