import { Router } from "express";
import {
  createUser,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
} from "../controllers/user.controller";
import {
  createUserValidation,
  updateUserValidation,
  userIdParamValidation,
} from "../validators/user.validator";

const router = Router();

router.post("/", createUserValidation, createUser);
router.get("/", getUsers);
router.get("/:id", userIdParamValidation, getUser);
router.put("/:id", updateUserValidation, updateUser);
router.delete("/:id", userIdParamValidation, deleteUser);

export default router;
