import { app, request, createTestUser } from "./helpers/testData";

describe("User API", () => {
  describe("POST /api/users", () => {
    it("should create a user", async () => {
      const response = await request(app)
        .post("/api/users")
        .send({
          name: "Alice Johnson",
          email: "alice@example.com",
          role: "ADMIN",
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        name: "Alice Johnson",
        email: "alice@example.com",
        role: "Admin",
      });
      expect(response.body.data._id).toBeDefined();
    });
  });

  describe("GET /api/users", () => {
    it("should fetch all users", async () => {
      await createTestUser({
        name: "Bob Smith",
        email: "bob@example.com",
        role: "SUPPORT",
      });

      const response = await request(app).get("/api/users").expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toMatchObject({
        name: "Bob Smith",
        email: "bob@example.com",
        role: "Support",
      });
    });
  });
});
