export {
  API_BASE_URL,
  toApiPath,
} from "./config";

export {
  ApiError,
  getErrorMessage,
  request,
  requestPaginated,
  type ApiErrorDetail,
  type ApiFailureResponse,
  type ApiPaginatedSuccessResponse,
  type ApiResponse,
  type ApiSuccessResponse,
  type FieldValidationError,
} from "./client";

export type {
  PaginatedResult,
  PaginationMeta,
  PaginationParams,
  TicketPriority,
  TicketPriorityInput,
  TicketStatus,
  TicketStatusInput,
  UserRole,
  UserRoleInput,
  UserSummary,
} from "./types";

export {
  createTicket,
  deleteTicket,
  getTicketById,
  getTickets,
  updateTicket,
  updateTicketStatus,
  type CreateTicketPayload,
  type GetTicketsParams,
  type Ticket,
  type UpdateTicketPayload,
  type UpdateTicketStatusPayload,
} from "./ticketApi";

export {
  createUser,
  deleteUser,
  getUserById,
  getUsers,
  updateUser,
  type CreateUserPayload,
  type GetUsersParams,
  type UpdateUserPayload,
  type User,
} from "./userApi";

export {
  createTicketComment,
  getTicketComments,
  type Comment,
  type CreateTicketCommentPayload,
  type GetTicketCommentsParams,
} from "./commentApi";
