import request from "supertest";
import app from "../../src/app";
import Ticket from "../../src/models/Ticket";
import StatusHistory from "../../src/models/StatusHistory";

export interface TestUser {
  _id: string;
  name: string;
  email: string;
  role: string;
}

export interface TestTicket {
  _id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  createdBy: TestUser;
}

export type TicketStatusInput =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELLED";

export const createTestUser = async (
  overrides: Record<string, string> = {},
): Promise<TestUser> => {
  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const payload = {
    name: "Test User",
    email: `user-${uniqueId}@example.com`,
    role: "USER",
    ...overrides,
  };

  const response = await request(app).post("/api/users").send(payload).expect(201);

  return response.body.data;
};

export const createTestTicket = async (
  createdBy: TestUser,
  overrides: Record<string, string> = {},
): Promise<TestTicket> => {
  const payload = {
    title: "Test support ticket",
    description: "Detailed description for the test ticket",
    priority: "HIGH",
    createdBy: createdBy._id,
    ...overrides,
  };

  const response = await request(app)
    .post("/api/tickets")
    .send(payload)
    .expect(201);

  return response.body.data;
};

export const patchTicketStatus = (
  ticketId: string,
  status: TicketStatusInput,
  changedBy: string,
) =>
  request(app)
    .patch(`/api/tickets/${ticketId}/status`)
    .send({ status, changedBy });

export const getTicketStatusFromDb = async (
  ticketId: string,
): Promise<string> => {
  const ticket = await Ticket.findById(ticketId).select("status");

  if (!ticket) {
    throw new Error("Ticket not found in database");
  }

  return ticket.status;
};

export const getStatusHistoryCount = async (ticketId: string): Promise<number> =>
  StatusHistory.countDocuments({ ticketId });

export const getLatestStatusHistory = async (ticketId: string) => {
  const entry = await StatusHistory.findOne({ ticketId })
    .sort({ createdAt: -1 })
    .lean();

  return entry;
};

export const advanceTicketToInProgress = async (
  ticketId: string,
  changedBy: string,
) => {
  await patchTicketStatus(ticketId, "IN_PROGRESS", changedBy).expect(200);
};

export const advanceTicketToResolved = async (
  ticketId: string,
  changedBy: string,
) => {
  await advanceTicketToInProgress(ticketId, changedBy);
  await patchTicketStatus(ticketId, "RESOLVED", changedBy).expect(200);
};

export const advanceTicketToClosed = async (
  ticketId: string,
  changedBy: string,
) => {
  await advanceTicketToResolved(ticketId, changedBy);
  await patchTicketStatus(ticketId, "CLOSED", changedBy).expect(200);
};

export const advanceTicketToCancelled = async (
  ticketId: string,
  changedBy: string,
  from: "open" | "in_progress" = "open",
) => {
  if (from === "in_progress") {
    await advanceTicketToInProgress(ticketId, changedBy);
  }

  await patchTicketStatus(ticketId, "CANCELLED", changedBy).expect(200);
};

export { app, request };
