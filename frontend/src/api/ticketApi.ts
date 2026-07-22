import { request, requestPaginated } from "./client";
import { toApiPath } from "./config";
import type {
  PaginatedResult,
  PaginationParams,
  TicketPriority,
  TicketPriorityInput,
  TicketStatus,
  TicketStatusInput,
  UserSummary,
} from "./types";

export type {
  TicketPriority,
  TicketPriorityInput,
  TicketStatus,
  TicketStatusInput,
  UserSummary,
} from "./types";

export type Ticket = {
  _id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo: UserSummary | null;
  createdBy: UserSummary;
  createdAt: string;
  updatedAt: string;
};

export type CreateTicketPayload = {
  title: string;
  description: string;
  priority: TicketPriorityInput;
  createdBy: string;
  assignedTo?: string;
};

export type UpdateTicketPayload = {
  title?: string;
  description?: string;
  priority?: TicketPriorityInput;
  assignedTo?: string | null;
};

export type UpdateTicketStatusPayload = {
  status: TicketStatusInput;
  changedBy: string;
};

export type GetTicketsParams = PaginationParams & {
  search?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
};

const TICKETS_PATH = toApiPath("tickets");

export function getTickets(
  params?: GetTicketsParams,
): Promise<PaginatedResult<Ticket>> {
  return requestPaginated<Ticket>(TICKETS_PATH, {
    params: {
      search: params?.search,
      status: params?.status,
      priority: params?.priority,
      page: params?.page,
      limit: params?.limit,
    },
  });
}

export function getTicketById(id: string): Promise<Ticket> {
  return request<Ticket>(`${TICKETS_PATH}/${id}`);
}

export function createTicket(payload: CreateTicketPayload): Promise<Ticket> {
  return request<Ticket>(TICKETS_PATH, {
    method: "POST",
    body: payload,
  });
}

export function updateTicket(
  id: string,
  payload: UpdateTicketPayload,
): Promise<Ticket> {
  return request<Ticket>(`${TICKETS_PATH}/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export function updateTicketStatus(
  id: string,
  payload: UpdateTicketStatusPayload,
): Promise<Ticket> {
  return request<Ticket>(`${TICKETS_PATH}/${id}/status`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteTicket(id: string): Promise<void> {
  return request<void>(`${TICKETS_PATH}/${id}`, {
    method: "DELETE",
  });
}
