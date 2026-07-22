import { body, param } from "express-validator";
import { handleValidationErrors } from "../utils/validation";

<<<<<<< Updated upstream:backend/src/validators/ticket.validator.js
const PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH"];
const STATUS_VALUES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

const PRIORITY_MAP = {
=======
const PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH"] as const;
const PRIORITY_MAP: Record<(typeof PRIORITY_VALUES)[number], string> = {
>>>>>>> Stashed changes:backend/src/validators/ticket.validator.ts
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

<<<<<<< Updated upstream:backend/src/validators/ticket.validator.js
const STATUS_MAP = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

=======
>>>>>>> Stashed changes:backend/src/validators/ticket.validator.ts
export const createTicketValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ min: 5 })
    .withMessage("Title must be at least 5 characters"),

  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required"),

  body("priority")
    .notEmpty()
    .withMessage("Priority is required")
    .isIn(PRIORITY_VALUES)
    .withMessage(`Priority must be one of: ${PRIORITY_VALUES.join(", ")}`)
    .customSanitizer((value) => PRIORITY_MAP[value] ?? value),

  body("status")
<<<<<<< Updated upstream:backend/src/validators/ticket.validator.js
    .optional()
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(", ")}`)
    .customSanitizer((value) => STATUS_MAP[value] ?? value),
=======
    .optional({ values: "null" })
    .custom((value) => {
      if (value !== undefined && value !== null && value !== "") {
        throw new Error(
          "Status cannot be set directly when creating a ticket",
        );
      }

      return true;
    }),
>>>>>>> Stashed changes:backend/src/validators/ticket.validator.ts

  body("createdBy")
    .notEmpty()
    .withMessage("createdBy is required")
    .isMongoId()
    .withMessage("createdBy must be a valid id"),

  body("assignedTo")
    .optional({ values: "null" })
    .isMongoId()
    .withMessage("assignedTo must be a valid id"),

  handleValidationErrors,
];

export const updateTicketValidation = [
  param("id").isMongoId().withMessage("Ticket id must be a valid id"),

  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Title cannot be empty")
    .isLength({ min: 5 })
    .withMessage("Title must be at least 5 characters"),

  body("description")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty"),

  body("priority")
    .optional()
    .isIn(PRIORITY_VALUES)
    .withMessage(`Priority must be one of: ${PRIORITY_VALUES.join(", ")}`)
    .customSanitizer((value) => PRIORITY_MAP[value] ?? value),

  body("assignedTo")
    .optional({ values: "null" })
    .isMongoId()
    .withMessage("assignedTo must be a valid id"),

  body("status")
    .optional({ values: "null" })
    .custom((value) => {
      if (value !== undefined && value !== null && value !== "") {
        throw new Error(
          "Use PATCH /api/tickets/:id/status to update ticket status",
        );
      }

      return true;
    }),

  handleValidationErrors,
];
