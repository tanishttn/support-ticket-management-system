import type { Request, Response } from "express";
import * as userService from "../services/user.service";
import {
  sendSuccess,
  sendPaginatedSuccess,
  sendError,
  handleServiceError,
  fieldError,
} from "../utils/controllerHelpers";
import { getQueryValue, getRouteParam } from "../utils/requestHelpers";
import { getPaginationParams } from "../utils/paginationHelpers";

export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, role } = req.body;

    const user = await userService.createUser({ name, email, role });

    return sendSuccess(res, 201, user);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    const pagination = getPaginationParams(req.query);
    const result = await userService.getAllUsers(
      {
        search: getQueryValue(req.query.search),
        role: getQueryValue(req.query.role),
      },
      pagination,
    );

    return sendPaginatedSuccess(res, 200, result!.items, result!.pagination);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", [
        fieldError("id", "User id is required"),
      ]);
    }

    const user = await userService.getUserById(getRouteParam(id));

    return sendSuccess(res, 200, user);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", [
        fieldError("id", "User id is required"),
      ]);
    }

    const { name, email, role } = req.body;
    const hasUpdateField = [name, email, role].some(
      (field) => field !== undefined,
    );

    if (!hasUpdateField) {
      return sendError(res, 400, "Validation failed", [
        fieldError("unknown", "Provide at least one of: name, email, role"),
      ]);
    }

    const user = await userService.updateUser(getRouteParam(id), {
      name,
      email,
      role,
    });

    return sendSuccess(res, 200, user);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", [
        fieldError("id", "User id is required"),
      ]);
    }

    await userService.deleteUser(getRouteParam(id));

    return res.status(204).send();
  } catch (error) {
    return handleServiceError(error, res);
  }
};
