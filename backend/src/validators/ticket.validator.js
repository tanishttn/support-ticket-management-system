import { body, param } from "express-validator";
import { handleValidationErrors } from "../utils/validation";

const PRIORITY_VALUES = ["LOW", "MEDIUM", "HIGH"];
const STATUS_VALUES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

const PRIORITY_MAP = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

const STATUS_MAP = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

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
    .optional()
    .isIn(STATUS_VALUES)
    .withMessage(`Status must be one of: ${STATUS_VALUES.join(", ")}`)
    .customSanitizer((value) => STATUS_MAP[value] ?? value),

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

  handleValidationErrors,
];
