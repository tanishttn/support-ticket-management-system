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
  });
});
