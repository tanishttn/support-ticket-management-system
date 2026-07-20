import * as commentService from "../services/comment.service";
import {
  sendSuccess,
  sendError,
  handleServiceError,
} from "../utils/controllerHelpers";

export const createComment = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { message, createdBy } = req.body;

    if (!ticketId) {
      return sendError(res, 400, "Validation failed", ["Ticket id is required"]);
    }

    const comment = await commentService.createComment(ticketId, {
      message,
      createdBy,
    });

    return sendSuccess(res, 201, comment);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getComments = async (req, res) => {
  try {
    const { ticketId } = req.params;

    if (!ticketId) {
      return sendError(res, 400, "Validation failed", ["Ticket id is required"]);
    }

    const comments = await commentService.getCommentsByTicketId(ticketId);

    return sendSuccess(res, 200, comments);
  } catch (error) {
    return handleServiceError(error, res);
  }
};
