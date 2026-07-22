import {
  app,
  request,
  createTestUser,
  createTestTicket,
} from "./helpers/testData";

describe("Comment API", () => {
  describe("POST /api/tickets/:ticketId/comments", () => {
    it("should create a comment", async () => {
      const user = await createTestUser();
      const ticket = await createTestTicket(user);

      const response = await request(app)
        .post(`/api/tickets/${ticket._id}/comments`)
        .send({
          message: "Looking into the issue",
          createdBy: user._id,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        message: "Looking into the issue",
        ticketId: ticket._id,
      });
      expect(response.body.data.createdBy._id).toBe(user._id);
    });

    it("should reject an empty message", async () => {
      const user = await createTestUser();
      const ticket = await createTestTicket(user);

      const response = await request(app)
        .post(`/api/tickets/${ticket._id}/comments`)
        .send({
          message: "   ",
          createdBy: user._id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "message",
            message: "Message is required",
          }),
        ]),
      );
    });

    it("should reject an invalid ticket id", async () => {
      const user = await createTestUser();

      const response = await request(app)
        .post("/api/tickets/invalid-id/comments")
        .send({
          message: "This should fail",
          createdBy: user._id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "ticketId" }),
        ]),
      );
    });

    it("should return 404 for a missing ticket", async () => {
      const user = await createTestUser();

      const response = await request(app)
        .post("/api/tickets/507f1f77bcf86cd799439011/comments")
        .send({
          message: "Comment on missing ticket",
          createdBy: user._id,
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "ticketId",
          }),
        ]),
      );
    });

    it("should reject missing createdBy", async () => {
      const user = await createTestUser();
      const ticket = await createTestTicket(user);

      const response = await request(app)
        .post(`/api/tickets/${ticket._id}/comments`)
        .send({
          message: "Missing author",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "createdBy" }),
        ]),
      );
    });
  });

  describe("GET /api/tickets/:ticketId/comments", () => {
    it("should list comments for a ticket", async () => {
      const user = await createTestUser();
      const ticket = await createTestTicket(user);

      await request(app)
        .post(`/api/tickets/${ticket._id}/comments`)
        .send({
          message: "First comment",
          createdBy: user._id,
        })
        .expect(201);

      const response = await request(app)
        .get(`/api/tickets/${ticket._id}/comments`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toMatchObject({
        message: "First comment",
      });
    });
  });
});
