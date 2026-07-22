import { body, param } from "express-validator";
import {
  TICKET_DESCRIPTION_MAX_LENGTH,
  TICKET_TITLE_MAX_LENGTH,
  TICKET_TITLE_MIN_LENGTH,
} from "../../../shared/ticketValidation";
import { handleValidationErrors } from "../utils/validation";

const PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH"] as const;

const PRIORITY_MAP: Record<(typeof PRIORITY_VALUES)[number], string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export const createTicketValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ min: TICKET_TITLE_MIN_LENGTH, max: TICKET_TITLE_MAX_LENGTH })
    .withMessage(
      `Title must be between ${TICKET_TITLE_MIN_LENGTH} and ${TICKET_TITLE_MAX_LENGTH} characters`,
    ),

  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ max: TICKET_DESCRIPTION_MAX_LENGTH })
    .withMessage(
      `Description must be at most ${TICKET_DESCRIPTION_MAX_LENGTH} characters`,
    ),

  body("priority")
    .notEmpty()
    .withMessage("Priority is required")
    .isIn(PRIORITY_VALUES)
    .withMessage(`Priority must be one of: ${PRIORITY_VALUES.join(", ")}`)
    .customSanitizer(
      (value: string) =>
        PRIORITY_MAP[value as keyof typeof PRIORITY_MAP] ?? value,
    ),

  body("status")
    .optional({ values: "null" })
    .custom((value) => {
      if (value !== undefined && value !== null && value !== "") {
        throw new Error(
          "Status cannot be set directly when creating a ticket",
        );
      }

      return true;
    }),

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
    .isLength({ min: TICKET_TITLE_MIN_LENGTH, max: TICKET_TITLE_MAX_LENGTH })
    .withMessage(
      `Title must be between ${TICKET_TITLE_MIN_LENGTH} and ${TICKET_TITLE_MAX_LENGTH} characters`,
    ),

  body("description")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty")
    .isLength({ max: TICKET_DESCRIPTION_MAX_LENGTH })
    .withMessage(
      `Description must be at most ${TICKET_DESCRIPTION_MAX_LENGTH} characters`,
    ),

  body("priority")
    .optional()
    .isIn(PRIORITY_VALUES)
    .withMessage(`Priority must be one of: ${PRIORITY_VALUES.join(", ")}`)
    .customSanitizer(
      (value: string) =>
        PRIORITY_MAP[value as keyof typeof PRIORITY_MAP] ?? value,
    ),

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

const STATUS_UPDATE_VALUES = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
] as const;

const STATUS_UPDATE_MAP: Record<(typeof STATUS_UPDATE_VALUES)[number], string> =
  {
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    RESOLVED: "Resolved",
    CLOSED: "Closed",
    CANCELLED: "Cancelled",
  };

export const updateTicketStatusValidation = [
  param("id").isMongoId().withMessage("Ticket id must be a valid id"),

  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn(STATUS_UPDATE_VALUES)
    .withMessage(`Status must be one of: ${STATUS_UPDATE_VALUES.join(", ")}`)
    .customSanitizer(
      (value: string) =>
        STATUS_UPDATE_MAP[value as keyof typeof STATUS_UPDATE_MAP] ?? value,
    ),

  body("changedBy")
    .notEmpty()
    .withMessage("changedBy is required")
    .isMongoId()
    .withMessage("changedBy must be a valid id"),

  handleValidationErrors,
];

export const ticketIdParamValidation = [
  param("id").isMongoId().withMessage("Ticket id must be a valid id"),
  handleValidationErrors,
];
