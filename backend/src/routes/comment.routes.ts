import { Router } from "express";
import {
  createComment,
  getComments,
} from "../controllers/comment.controller";
import {
  createCommentValidation,
  ticketIdParamValidation,
} from "../validators/comment.validator";

const router = Router({ mergeParams: true });

router.post("/", createCommentValidation, createComment);
router.get("/", ticketIdParamValidation, getComments);

export default router;
