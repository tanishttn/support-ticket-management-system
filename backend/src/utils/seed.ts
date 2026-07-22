import dotenv from "dotenv";

dotenv.config();

import mongoose from "mongoose";
import connectDB from "../config/db";
import User from "../models/User";
import Ticket from "../models/Ticket";
import Comment from "../models/Comment";
import StatusHistory from "../models/StatusHistory";

const SEED_EMAIL_DOMAIN = "@support-ticket-seed.local";

const log = {
  section: (title: string) => console.log(`\n--- ${title} ---`),
  info: (message: string) => console.log(`  ${message}`),
  success: (message: string) => console.log(`  ✓ ${message}`),
};

const cleanupSeedData = async () => {
  log.section("Cleaning up existing seed data");

  const seedUsers = await User.find({
    email: { $regex: `${SEED_EMAIL_DOMAIN.replace(".", "\\.")}$` },
  }).select("_id email");

  if (seedUsers.length === 0) {
    log.info("No existing seed data found");
    return;
  }

  const seedUserIds = seedUsers.map((user) => user._id);
  const seedTickets = await Ticket.find({
    createdBy: { $in: seedUserIds },
  }).select("_id title");
  const seedTicketIds = seedTickets.map((ticket) => ticket._id);

  const commentsResult = await Comment.deleteMany({
    ticketId: { $in: seedTicketIds },
  });
  const historyResult = await StatusHistory.deleteMany({
    ticketId: { $in: seedTicketIds },
  });
  const ticketsResult = await Ticket.deleteMany({
    _id: { $in: seedTicketIds },
  });
  const usersResult = await User.deleteMany({ _id: { $in: seedUserIds } });

  log.success(`Removed ${commentsResult.deletedCount} comment(s)`);
  log.success(`Removed ${historyResult.deletedCount} status history record(s)`);
  log.success(`Removed ${ticketsResult.deletedCount} ticket(s)`);
  log.success(`Removed ${usersResult.deletedCount} user(s)`);
};

const seedDatabase = async () => {
  log.section("Seeding users");

  const [admin, supportAgent, alice, bob] = await User.insertMany([
    {
      name: "Admin User",
      email: `admin${SEED_EMAIL_DOMAIN}`,
      role: "Admin",
    },
    {
      name: "Support Agent",
      email: `support${SEED_EMAIL_DOMAIN}`,
      role: "Support",
    },
    {
      name: "Alice Johnson",
      email: `alice${SEED_EMAIL_DOMAIN}`,
      role: "User",
    },
    {
      name: "Bob Smith",
      email: `bob${SEED_EMAIL_DOMAIN}`,
      role: "User",
    },
  ]);

  log.success(`Created ${admin.name} (${admin.email})`);
  log.success(`Created ${supportAgent.name} (${supportAgent.email})`);
  log.success(`Created ${alice.name} (${alice.email})`);
  log.success(`Created ${bob.name} (${bob.email})`);

  log.section("Seeding tickets");

  const [loginTicket, emailTicket, printerTicket, vpnTicket, cancelledTicket] =
    await Ticket.insertMany([
      {
        title: "Unable to login to portal",
        description:
          "User receives an invalid credentials error when logging in with the correct password.",
        priority: "High",
        status: "Open",
        createdBy: alice._id,
      },
      {
        title: "Email notifications not received",
        description:
          "Support team reports that ticket update emails are not being delivered.",
        priority: "Medium",
        status: "In Progress",
        assignedTo: supportAgent._id,
        createdBy: bob._id,
      },
      {
        title: "Printer offline on 3rd floor",
        description:
          "The shared printer has been offline since this morning and is blocking document printing.",
        priority: "Low",
        status: "Resolved",
        assignedTo: supportAgent._id,
        createdBy: alice._id,
      },
      {
        title: "VPN access request",
        description:
          "Remote employee needs VPN access provisioned for the new project.",
        priority: "Medium",
        status: "Closed",
        assignedTo: supportAgent._id,
        createdBy: bob._id,
      },
      {
        title: "Duplicate ticket - ignore",
        description: "This ticket was created by mistake and should be cancelled.",
        priority: "Low",
        status: "Cancelled",
        createdBy: alice._id,
      },
    ]);

  log.success(`Created "${loginTicket.title}" [${loginTicket.status}]`);
  log.success(`Created "${emailTicket.title}" [${emailTicket.status}]`);
  log.success(`Created "${printerTicket.title}" [${printerTicket.status}]`);
  log.success(`Created "${vpnTicket.title}" [${vpnTicket.status}]`);
  log.success(
    `Created "${cancelledTicket.title}" [${cancelledTicket.status}]`,
  );

  log.section("Seeding comments");

  const comments = await Comment.insertMany([
    {
      ticketId: loginTicket._id,
      message: "I have tried resetting my password twice with no success.",
      createdBy: alice._id,
    },
    {
      ticketId: loginTicket._id,
      message: "Can you confirm whether this happens on mobile as well?",
      createdBy: supportAgent._id,
    },
    {
      ticketId: emailTicket._id,
      message: "Checking the mail server logs for delivery failures.",
      createdBy: supportAgent._id,
    },
    {
      ticketId: printerTicket._id,
      message: "Restarted the printer service and it is responding again.",
      createdBy: supportAgent._id,
    },
    {
      ticketId: vpnTicket._id,
      message: "VPN credentials have been sent to the user.",
      createdBy: admin._id,
    },
  ]);

  comments.forEach((comment) => {
    log.success(`Added comment on ticket ${comment.ticketId}`);
  });

  log.section("Seeding status history");

  const statusHistory = await StatusHistory.insertMany([
    {
      ticketId: emailTicket._id,
      fromStatus: "Open",
      toStatus: "In Progress",
      changedBy: supportAgent._id,
    },
    {
      ticketId: printerTicket._id,
      fromStatus: "Open",
      toStatus: "In Progress",
      changedBy: supportAgent._id,
    },
    {
      ticketId: printerTicket._id,
      fromStatus: "In Progress",
      toStatus: "Resolved",
      changedBy: supportAgent._id,
    },
    {
      ticketId: vpnTicket._id,
      fromStatus: "Open",
      toStatus: "In Progress",
      changedBy: supportAgent._id,
    },
    {
      ticketId: vpnTicket._id,
      fromStatus: "In Progress",
      toStatus: "Resolved",
      changedBy: supportAgent._id,
    },
    {
      ticketId: vpnTicket._id,
      fromStatus: "Resolved",
      toStatus: "Closed",
      changedBy: admin._id,
    },
    {
      ticketId: cancelledTicket._id,
      fromStatus: "Open",
      toStatus: "Cancelled",
      changedBy: alice._id,
    },
  ]);

  statusHistory.forEach((entry) => {
    const transition = entry.fromStatus
      ? `${entry.fromStatus} → ${entry.toStatus}`
      : entry.toStatus;
    log.success(`Recorded transition: ${transition}`);
  });

  log.section("Seed summary");
  log.info("Users:          4");
  log.info("Tickets:        5");
  log.info(`Comments:       ${comments.length}`);
  log.info(`Status history: ${statusHistory.length}`);
};

const runSeed = async () => {
  console.log("Support Ticket Management System — Database Seed");
  console.log("================================================");

  try {
    await connectDB();
    await cleanupSeedData();
    await seedDatabase();

    log.section("Done");
    log.success("Database seeded successfully");
  } catch (error) {
    console.error("\nSeed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    log.info("Database connection closed");
  }
};

void runSeed();
