import * as userService from "../services/user.service";
import {
  sendSuccess,
  sendError,
  handleServiceError,
} from "../utils/controllerHelpers";

export const createUser = async (req, res) => {
  try {
    const { name, email, role } = req.body;

    const user = await userService.createUser({ name, email, role });

    return sendSuccess(res, 201, user);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getUsers = async (req, res) => {
  try {
    const { search, role } = req.query;

    const users = await userService.getAllUsers({ search, role });

    return sendSuccess(res, 200, users);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const getUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", ["User id is required"]);
    }

    const user = await userService.getUserById(id);

    return sendSuccess(res, 200, user);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", ["User id is required"]);
    }

    const { name, email, role } = req.body;
    const hasUpdateField = [name, email, role].some(
      (field) => field !== undefined,
    );

    if (!hasUpdateField) {
      return sendError(res, 400, "Validation failed", [
        "Provide at least one of: name, email, role",
      ]);
    }

    const user = await userService.updateUser(id, { name, email, role });

    return sendSuccess(res, 200, user);
  } catch (error) {
    return handleServiceError(error, res);
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return sendError(res, 400, "Validation failed", ["User id is required"]);
    }

    await userService.deleteUser(id);

    return res.status(204).send();
  } catch (error) {
    return handleServiceError(error, res);
  }
};
