import {
  app,
  request,
  createTestUser,
  createTestTicket,
  TestUser,
  TestTicket,
} from "./helpers/testData";

describe("Ticket API", () => {
  let user: TestUser;

  beforeEach(async () => {
    user = await createTestUser();
  });

  describe("POST /api/tickets", () => {
    it("should create a ticket", async () => {
      const response = await request(app)
        .post("/api/tickets")
        .send({
          title: "Unable to login",
          description: "Login page throws an error after password reset",
          priority: "HIGH",
          createdBy: user._id,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        title: "Unable to login",
        description: "Login page throws an error after password reset",
        priority: "High",
        status: "Open",
      });
      expect(response.body.data.createdBy._id).toBe(user._id);
    });
  });

  describe("GET /api/tickets", () => {
    it("should fetch tickets", async () => {
      await createTestTicket(user, {
        title: "Printer not working",
        description: "Office printer is offline on the third floor",
        priority: "MEDIUM",
      });

      const response = await request(app).get("/api/tickets").expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toMatchObject({
        title: "Printer not working",
        priority: "Medium",
        status: "Open",
      });
    });
  });

  describe("PUT /api/tickets/:id", () => {
    it("should update a ticket", async () => {
      const ticket: TestTicket = await createTestTicket(user);

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({
          title: "Updated ticket title",
          priority: "LOW",
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        title: "Updated ticket title",
        priority: "Low",
      });
    });
  });

  describe("DELETE /api/tickets/:id", () => {
    it("should delete a ticket", async () => {
      const ticket: TestTicket = await createTestTicket(user);

      await request(app).delete(`/api/tickets/${ticket._id}`).expect(204);

      const response = await request(app).get("/api/tickets").expect(200);

      expect(response.body.data).toHaveLength(0);
    });
  });
});
