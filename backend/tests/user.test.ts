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

    it("should reject missing required fields", async () => {
      const response = await request(app)
        .post("/api/users")
        .send({
          name: "Alice Johnson",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "email" }),
        ]),
      );
    });

    it("should reject invalid email", async () => {
      const response = await request(app)
        .post("/api/users")
        .send({
          name: "Alice Johnson",
          email: "not-an-email",
          role: "USER",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "email",
            message: "Email must be valid",
          }),
        ]),
      );
    });

    it("should reject invalid role", async () => {
      const response = await request(app)
        .post("/api/users")
        .send({
          name: "Alice Johnson",
          email: "alice-invalid-role@example.com",
          role: "MANAGER",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "role" }),
        ]),
      );
    });

    it("should reject duplicate email", async () => {
      await request(app)
        .post("/api/users")
        .send({
          name: "Alice Johnson",
          email: "duplicate@example.com",
          role: "USER",
        })
        .expect(201);

      const response = await request(app)
        .post("/api/users")
        .send({
          name: "Another User",
          email: "duplicate@example.com",
          role: "USER",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Duplicate value");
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

  describe("GET /api/users/:id", () => {
    it("should fetch a user by id", async () => {
      const user = await createTestUser({
        name: "Carol White",
        email: "carol@example.com",
        role: "USER",
      });

      const response = await request(app)
        .get(`/api/users/${user._id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        _id: user._id,
        name: "Carol White",
        email: "carol@example.com",
      });
    });

    it("should return 404 for a missing user", async () => {
      const response = await request(app)
        .get("/api/users/507f1f77bcf86cd799439011")
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "id",
            message: "No user found with the provided id",
          }),
        ]),
      );
    });
  });

  describe("PUT /api/users/:id", () => {
    it("should update a user", async () => {
      const user = await createTestUser({
        name: "Dana Lee",
        email: "dana@example.com",
        role: "USER",
      });

      const response = await request(app)
        .put(`/api/users/${user._id}`)
        .send({
          name: "Dana Lee Updated",
          role: "SUPPORT",
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        name: "Dana Lee Updated",
        role: "Support",
      });
    });

    it("should reject empty update payload", async () => {
      const user = await createTestUser();

      const response = await request(app)
        .put(`/api/users/${user._id}`)
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe("DELETE /api/users/:id", () => {
    it("should delete a user", async () => {
      const user = await createTestUser({
        name: "Eve Adams",
        email: "eve@example.com",
        role: "USER",
      });

      await request(app).delete(`/api/users/${user._id}`).expect(204);

      await request(app).get(`/api/users/${user._id}`).expect(404);
    });

    it("should return 404 when deleting a missing user", async () => {
      const response = await request(app)
        .delete("/api/users/507f1f77bcf86cd799439011")
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });
});
