import request from "supertest";
import app from "../../src/app";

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

export { app, request };
