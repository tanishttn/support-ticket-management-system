import { request, requestPaginated } from "./client";
import { toApiPath } from "./config";
import type { PaginatedResult, PaginationParams, UserSummary } from "./types";

export type Comment = {
  _id: string;
  ticketId: string;
  message: string;
  createdBy: UserSummary;
  createdAt: string;
};

export type CreateTicketCommentPayload = {
  message: string;
  createdBy: string;
};

export type GetTicketCommentsParams = PaginationParams;

function commentsPath(ticketId: string): string {
  return toApiPath(`tickets/${ticketId}/comments`);
}

export function getTicketComments(
  ticketId: string,
  params?: GetTicketCommentsParams,
): Promise<PaginatedResult<Comment>> {
  return requestPaginated<Comment>(commentsPath(ticketId), {
    params: {
      page: params?.page,
      limit: params?.limit,
    },
  });
}

export function createTicketComment(
  ticketId: string,
  payload: CreateTicketCommentPayload,
): Promise<Comment> {
  return request<Comment>(commentsPath(ticketId), {
    method: "POST",
    body: payload,
  });
}
