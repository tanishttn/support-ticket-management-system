import { body, param } from "express-validator";
import { handleValidationErrors } from "../utils/validation";

const ROLE_VALUES = ["ADMIN", "SUPPORT", "USER"] as const;

const ROLE_MAP: Record<(typeof ROLE_VALUES)[number], string> = {
  ADMIN: "Admin",
  SUPPORT: "Support",
  USER: "User",
};

export const createUserValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 100 })
    .withMessage("Name cannot exceed 100 characters"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Email must be valid")
    .normalizeEmail(),

  body("role")
    .notEmpty()
    .withMessage("Role is required")
    .isIn(ROLE_VALUES)
    .withMessage(`Role must be one of: ${ROLE_VALUES.join(", ")}`)
    .customSanitizer(
      (value: string) => ROLE_MAP[value as keyof typeof ROLE_MAP] ?? value,
    ),

  handleValidationErrors,
];

export const updateUserValidation = [
  param("id").isMongoId().withMessage("User id must be a valid id"),

  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Name cannot be empty")
    .isLength({ max: 100 })
    .withMessage("Name cannot exceed 100 characters"),

  body("email")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Email cannot be empty")
    .isEmail()
    .withMessage("Email must be valid")
    .normalizeEmail(),

  body("role")
    .optional()
    .isIn(ROLE_VALUES)
    .withMessage(`Role must be one of: ${ROLE_VALUES.join(", ")}`)
    .customSanitizer(
      (value: string) => ROLE_MAP[value as keyof typeof ROLE_MAP] ?? value,
    ),

  handleValidationErrors,
];

export const userIdParamValidation = [
  param("id").isMongoId().withMessage("User id must be a valid id"),
  handleValidationErrors,
];
