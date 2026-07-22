import {
  app,
  request,
  createTestUser,
  createTestTicket,
  patchTicketStatus,
  getTicketStatusFromDb,
  getStatusHistoryCount,
  getLatestStatusHistory,
  advanceTicketToInProgress,
  advanceTicketToResolved,
  advanceTicketToClosed,
  advanceTicketToCancelled,
  TestUser,
  TestTicket,
  TicketStatusInput,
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

    it("should reject direct status on ticket creation", async () => {
      const response = await request(app)
        .post("/api/tickets")
        .send({
          title: "Unable to login",
          description: "Login page throws an error after password reset",
          priority: "HIGH",
          status: "RESOLVED",
          createdBy: user._id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            message: "Status cannot be set directly when creating a ticket",
          }),
        ]),
      );
    });

    it("should reject title longer than the allowed maximum", async () => {
      const response = await request(app)
        .post("/api/tickets")
        .send({
          title: "x".repeat(201),
          description: "Valid description for ticket creation",
          priority: "HIGH",
          createdBy: user._id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "title" }),
        ]),
      );
    });
  });

  describe("GET /api/tickets", () => {
    it("should return all tickets when no filters are provided", async () => {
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

    it("should filter tickets by keyword search", async () => {
      await createTestTicket(user, {
        title: "Unable to login",
        description: "Password reset flow is broken",
      });
      await createTestTicket(user, {
        title: "Printer not working",
        description: "Office printer is offline",
      });

      const response = await request(app)
        .get("/api/tickets")
        .query({ search: "login" })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe("Unable to login");
    });

    it("should filter tickets by keyword search in description", async () => {
      await createTestTicket(user, {
        title: "Account access issue",
        description: "User cannot complete login after password reset",
      });
      await createTestTicket(user, {
        title: "Printer not working",
        description: "Office printer is offline",
      });

      const response = await request(app)
        .get("/api/tickets")
        .query({ search: "password reset" })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe("Account access issue");
    });

    it("should filter tickets by status", async () => {
      const openTicket = await createTestTicket(user, {
        title: "Open ticket item",
        description: "Still waiting for support",
      });
      const inProgressTicket = await createTestTicket(user, {
        title: "In progress ticket item",
        description: "Support is investigating",
      });

      await request(app)
        .patch(`/api/tickets/${inProgressTicket._id}/status`)
        .send({
          status: "IN_PROGRESS",
          changedBy: user._id,
        })
        .expect(200);

      const response = await request(app)
        .get("/api/tickets")
        .query({ status: "In Progress" })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]._id).toBe(inProgressTicket._id);
      expect(response.body.data[0].status).toBe("In Progress");

      const openResponse = await request(app)
        .get("/api/tickets")
        .query({ status: "Open" })
        .expect(200);

      expect(openResponse.body.data).toHaveLength(1);
      expect(openResponse.body.data[0]._id).toBe(openTicket._id);
    });

    it("should combine keyword search and status filters", async () => {
      const matchingTicket = await createTestTicket(user, {
        title: "VPN login failure",
        description: "Cannot connect after password change",
      });
      await createTestTicket(user, {
        title: "Email delivery issue",
        description: "Outbound messages are delayed",
      });
      const wrongSearchTicket = await createTestTicket(user, {
        title: "Printer jam",
        description: "Paper stuck in tray",
      });

      await request(app)
        .patch(`/api/tickets/${matchingTicket._id}/status`)
        .send({
          status: "IN_PROGRESS",
          changedBy: user._id,
        })
        .expect(200);

      const response = await request(app)
        .get("/api/tickets")
        .query({ search: "login", status: "In Progress" })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]._id).toBe(matchingTicket._id);

      const excludedBySearch = response.body.data.find(
        (ticket: TestTicket) => ticket._id === wrongSearchTicket._id,
      );
      expect(excludedBySearch).toBeUndefined();
    });

    it("should reject invalid status filter", async () => {
      await createTestTicket(user);

      const response = await request(app)
        .get("/api/tickets")
        .query({ status: "NotAStatus" })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Invalid status filter");
    });
  });

  describe("PUT /api/tickets/:id", () => {
    it("should update ticket fields", async () => {
      const ticket: TestTicket = await createTestTicket(user);

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({
          title: "Updated ticket title",
          description: "Updated description with more detail",
          priority: "LOW",
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        title: "Updated ticket title",
        description: "Updated description with more detail",
        priority: "Low",
        status: "Open",
      });
    });

    it("should reassign a ticket to a valid user", async () => {
      const assignee = await createTestUser({
        name: "Support Agent",
        email: `support-${Date.now()}@example.com`,
        role: "SUPPORT",
      });
      const ticket: TestTicket = await createTestTicket(user);

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({
          assignedTo: assignee._id,
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.assignedTo).toMatchObject({
        _id: assignee._id,
        name: "Support Agent",
      });
      expect(response.body.data.status).toBe("Open");
    });

    it("should unassign a ticket", async () => {
      const assignee = await createTestUser({
        name: "Support Agent",
        email: `support-unassign-${Date.now()}@example.com`,
        role: "SUPPORT",
      });
      const ticket: TestTicket = await createTestTicket(user);

      await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({ assignedTo: assignee._id })
        .expect(200);

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({ assignedTo: null })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.assignedTo).toBeNull();
    });

    it("should reject invalid input", async () => {
      const ticket: TestTicket = await createTestTicket(user);

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({
          title: "Bad",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Validation failed");
    });

    it("should reject update for non-existent ticket", async () => {
      const missingId = "507f1f77bcf86cd799439011";

      const response = await request(app)
        .put(`/api/tickets/${missingId}`)
        .send({
          title: "Updated ticket title",
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Ticket not found");
    });

    it("should reject invalid assignee", async () => {
      const ticket: TestTicket = await createTestTicket(user);
      const invalidUserId = "507f1f77bcf86cd799439012";

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({
          assignedTo: invalidUserId,
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("assignedTo not found");
    });

    it("should reject direct status updates via PUT", async () => {
      const ticket: TestTicket = await createTestTicket(user);

      const response = await request(app)
        .put(`/api/tickets/${ticket._id}`)
        .send({
          title: "Updated ticket title",
          status: "IN_PROGRESS",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            message: "Use PATCH /api/tickets/:id/status to update ticket status",
          }),
        ]),
      );

      const statusInDb = await getTicketStatusFromDb(ticket._id);
      expect(statusInDb).toBe("Open");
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

  describe("PATCH /api/tickets/:id/status", () => {
    describe("valid transitions", () => {
      const validTransitionCases = [
        {
          name: "Open to In Progress",
          targetStatus: "IN_PROGRESS" as const,
          expectedStatus: "In Progress",
          prepare: async () => undefined,
        },
        {
          name: "In Progress to Resolved",
          targetStatus: "RESOLVED" as const,
          expectedStatus: "Resolved",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToInProgress(ticketId, changedBy);
          },
        },
        {
          name: "Resolved to Closed",
          targetStatus: "CLOSED" as const,
          expectedStatus: "Closed",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToResolved(ticketId, changedBy);
          },
        },
        {
          name: "Open to Cancelled",
          targetStatus: "CANCELLED" as const,
          expectedStatus: "Cancelled",
          prepare: async () => undefined,
        },
        {
          name: "In Progress to Cancelled",
          targetStatus: "CANCELLED" as const,
          expectedStatus: "Cancelled",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToInProgress(ticketId, changedBy);
          },
        },
      ];

      it.each(validTransitionCases)(
        "should allow $name",
        async ({ targetStatus, expectedStatus, prepare }) => {
          const ticket: TestTicket = await createTestTicket(user);
          await prepare(ticket._id, user._id);

          const response = await patchTicketStatus(
            ticket._id,
            targetStatus,
            user._id,
          ).expect(200);

          expect(response.body.success).toBe(true);
          expect(response.body.data.status).toBe(expectedStatus);
          expect(await getTicketStatusFromDb(ticket._id)).toBe(expectedStatus);
        },
      );

      it("should follow the full happy path Open to Closed", async () => {
        const ticket: TestTicket = await createTestTicket(user);

        await patchTicketStatus(ticket._id, "IN_PROGRESS", user._id).expect(
          200,
        );
        await patchTicketStatus(ticket._id, "RESOLVED", user._id).expect(200);
        const response = await patchTicketStatus(
          ticket._id,
          "CLOSED",
          user._id,
        ).expect(200);

        expect(response.body.data.status).toBe("Closed");
        expect(await getTicketStatusFromDb(ticket._id)).toBe("Closed");
        expect(await getStatusHistoryCount(ticket._id)).toBe(3);

        const latestHistory = await getLatestStatusHistory(ticket._id);
        expect(latestHistory).toMatchObject({
          fromStatus: "Resolved",
          toStatus: "Closed",
          changedBy: expect.anything(),
        });
      });

      it("should record status history on a successful transition", async () => {
        const ticket: TestTicket = await createTestTicket(user);

        await patchTicketStatus(ticket._id, "IN_PROGRESS", user._id).expect(
          200,
        );

        expect(await getStatusHistoryCount(ticket._id)).toBe(1);

        const history = await getLatestStatusHistory(ticket._id);
        expect(history).toMatchObject({
          fromStatus: "Open",
          toStatus: "In Progress",
        });
        expect(String(history?.changedBy)).toBe(user._id);
      });
    });

    describe("invalid transitions", () => {
      const expectRejectedTransition = async (
        ticketId: string,
        targetStatus: TicketStatusInput,
        expectedStatus: string,
        fromStatusLabel: string,
        toStatusLabel: string,
      ) => {
        const historyBefore = await getStatusHistoryCount(ticketId);

        const response = await patchTicketStatus(
          ticketId,
          targetStatus,
          user._id,
        ).expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Invalid status transition");
        expect(response.body.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              field: "status",
              message: `Cannot transition from ${fromStatusLabel} to ${toStatusLabel}`,
            }),
          ]),
        );
        expect(await getTicketStatusFromDb(ticketId)).toBe(expectedStatus);
        expect(await getStatusHistoryCount(ticketId)).toBe(historyBefore);
      };

      const invalidTransitionCases = [
        {
          name: "Open to Resolved",
          targetStatus: "RESOLVED" as const,
          fromStatus: "Open",
          toStatus: "Resolved",
          prepare: async () => undefined,
        },
        {
          name: "Open to Closed",
          targetStatus: "CLOSED" as const,
          fromStatus: "Open",
          toStatus: "Closed",
          prepare: async () => undefined,
        },
        {
          name: "Resolved to Cancelled",
          targetStatus: "CANCELLED" as const,
          fromStatus: "Resolved",
          toStatus: "Cancelled",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToResolved(ticketId, changedBy);
          },
        },
        {
          name: "Resolved to Open",
          targetStatus: "OPEN" as const,
          fromStatus: "Resolved",
          toStatus: "Open",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToResolved(ticketId, changedBy);
          },
        },
        {
          name: "Closed to Open",
          targetStatus: "OPEN" as const,
          fromStatus: "Closed",
          toStatus: "Open",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToClosed(ticketId, changedBy);
          },
        },
        {
          name: "Cancelled to Open",
          targetStatus: "OPEN" as const,
          fromStatus: "Cancelled",
          toStatus: "Open",
          prepare: async (ticketId: string, changedBy: string) => {
            await advanceTicketToCancelled(ticketId, changedBy);
          },
        },
      ];

      it.each(invalidTransitionCases)(
        "should reject $name",
        async ({ targetStatus, fromStatus, toStatus, prepare }) => {
          const ticket: TestTicket = await createTestTicket(user);
          await prepare(ticket._id, user._id);

          await expectRejectedTransition(
            ticket._id,
            targetStatus,
            fromStatus,
            fromStatus,
            toStatus,
          );
        },
      );
    });

    it("should reject invalid ticket id", async () => {
      const response = await request(app)
        .patch("/api/tickets/invalid-id/status")
        .send({
          status: "IN_PROGRESS",
          changedBy: user._id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it("should reject invalid status value", async () => {
      const ticket: TestTicket = await createTestTicket(user);

      const response = await request(app)
        .patch(`/api/tickets/${ticket._id}/status`)
        .send({
          status: "NOT_A_STATUS",
          changedBy: user._id,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Validation failed");
      expect(await getTicketStatusFromDb(ticket._id)).toBe("Open");
    });
  });
});
