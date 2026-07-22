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
      const wrongStatusTicket = await createTestTicket(user, {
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
<<<<<<< Updated upstream
=======

  describe("PATCH /api/tickets/:id/status", () => {
    describe("valid transitions", () => {
      it("should transition Open to In Progress", async () => {
        const ticket: TestTicket = await createTestTicket(user);

        const response = await patchTicketStatus(
          ticket._id,
          "IN_PROGRESS",
          user._id,
        ).expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("In Progress");
        expect(await getTicketStatusFromDb(ticket._id)).toBe("In Progress");
      });

      it("should transition In Progress to Resolved", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToInProgress(ticket._id, user._id);

        const response = await patchTicketStatus(
          ticket._id,
          "RESOLVED",
          user._id,
        ).expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Resolved");
        expect(await getTicketStatusFromDb(ticket._id)).toBe("Resolved");
      });

      it("should transition Resolved to Closed", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToResolved(ticket._id, user._id);

        const response = await patchTicketStatus(
          ticket._id,
          "CLOSED",
          user._id,
        ).expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Closed");
        expect(await getTicketStatusFromDb(ticket._id)).toBe("Closed");
      });

      it("should transition Open to Cancelled", async () => {
        const ticket: TestTicket = await createTestTicket(user);

        const response = await patchTicketStatus(
          ticket._id,
          "CANCELLED",
          user._id,
        ).expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Cancelled");
        expect(await getTicketStatusFromDb(ticket._id)).toBe("Cancelled");
      });

      it("should transition In Progress to Cancelled", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToInProgress(ticket._id, user._id);

        const response = await patchTicketStatus(
          ticket._id,
          "CANCELLED",
          user._id,
        ).expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Cancelled");
        expect(await getTicketStatusFromDb(ticket._id)).toBe("Cancelled");
      });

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
        targetStatus: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" | "CANCELLED",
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
            `Cannot transition from ${fromStatusLabel} to ${toStatusLabel}`,
          ]),
        );
        expect(await getTicketStatusFromDb(ticketId)).toBe(expectedStatus);
        expect(await getStatusHistoryCount(ticketId)).toBe(historyBefore);
      };

      it("should reject Open to Closed", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await expectRejectedTransition(
          ticket._id,
          "CLOSED",
          "Open",
          "Open",
          "Closed",
        );
      });

      it("should reject Open to Resolved", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await expectRejectedTransition(
          ticket._id,
          "RESOLVED",
          "Open",
          "Open",
          "Resolved",
        );
      });

      it("should reject Open to Open", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await expectRejectedTransition(
          ticket._id,
          "OPEN",
          "Open",
          "Open",
          "Open",
        );
      });

      it("should reject In Progress to Open", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToInProgress(ticket._id, user._id);
        await expectRejectedTransition(
          ticket._id,
          "OPEN",
          "In Progress",
          "In Progress",
          "Open",
        );
      });

      it("should reject In Progress to Closed", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToInProgress(ticket._id, user._id);
        await expectRejectedTransition(
          ticket._id,
          "CLOSED",
          "In Progress",
          "In Progress",
          "Closed",
        );
      });

      it("should reject Resolved to In Progress", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToResolved(ticket._id, user._id);
        await expectRejectedTransition(
          ticket._id,
          "IN_PROGRESS",
          "Resolved",
          "Resolved",
          "In Progress",
        );
      });

      it("should reject Resolved to Cancelled", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToResolved(ticket._id, user._id);
        await expectRejectedTransition(
          ticket._id,
          "CANCELLED",
          "Resolved",
          "Resolved",
          "Cancelled",
        );
      });

      it("should reject Closed to In Progress", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToClosed(ticket._id, user._id);
        await expectRejectedTransition(
          ticket._id,
          "IN_PROGRESS",
          "Closed",
          "Closed",
          "In Progress",
        );
      });

      it("should reject Closed to Resolved", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await advanceTicketToClosed(ticket._id, user._id);
        await expectRejectedTransition(
          ticket._id,
          "RESOLVED",
          "Closed",
          "Closed",
          "Resolved",
        );
      });

      it("should reject Cancelled to Open", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await patchTicketStatus(ticket._id, "CANCELLED", user._id).expect(200);
        await expectRejectedTransition(
          ticket._id,
          "OPEN",
          "Cancelled",
          "Cancelled",
          "Open",
        );
      });

      it("should reject Cancelled to In Progress", async () => {
        const ticket: TestTicket = await createTestTicket(user);
        await patchTicketStatus(ticket._id, "CANCELLED", user._id).expect(200);
        await expectRejectedTransition(
          ticket._id,
          "IN_PROGRESS",
          "Cancelled",
          "Cancelled",
          "In Progress",
        );
      });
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
  });
>>>>>>> Stashed changes
});
