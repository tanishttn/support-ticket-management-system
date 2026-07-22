import { body, param } from "express-validator";
import { handleValidationErrors } from "../utils/validation";

export const createCommentValidation = [
  param("ticketId").isMongoId().withMessage("Ticket id must be a valid id"),

  body("message")
    .trim()
    .notEmpty()
    .withMessage("Message is required")
    .isLength({ max: 2000 })
    .withMessage("Message cannot exceed 2000 characters"),

  body("createdBy")
    .notEmpty()
    .withMessage("createdBy is required")
    .isMongoId()
    .withMessage("createdBy must be a valid id"),

  handleValidationErrors,
];

export const ticketIdParamValidation = [
  param("ticketId").isMongoId().withMessage("Ticket id must be a valid id"),
  handleValidationErrors,
];
