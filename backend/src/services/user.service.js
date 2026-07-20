import User from "../models/User";
import Ticket from "../models/Ticket";
import Comment from "../models/Comment";
import StatusHistory from "../models/StatusHistory";
import { USER_ROLES } from "../constants/enums";
import {
  ServiceError,
  handleDatabaseError,
  assertValidObjectId,
} from "../utils/serviceError";

const ALLOWED_UPDATE_FIELDS = ["name", "email", "role"];

const buildUserQuery = (filters = {}) => {
  const query = {};

  if (filters.role) {
    if (!USER_ROLES.includes(filters.role)) {
      throw new ServiceError("Invalid role filter", 400, [
        `Role must be one of: ${USER_ROLES.join(", ")}`,
      ]);
    }

    query.role = filters.role;
  }

  if (filters.search?.trim()) {
    const searchRegex = new RegExp(filters.search.trim(), "i");
    query.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  return query;
};

const assertUserHasNoReferences = async (id) => {
  const [createdTickets, assignedTickets, comments, statusChanges] =
    await Promise.all([
      Ticket.exists({ createdBy: id }),
      Ticket.exists({ assignedTo: id }),
      Comment.exists({ createdBy: id }),
      StatusHistory.exists({ changedBy: id }),
    ]);

  if (createdTickets || assignedTickets || comments || statusChanges) {
    throw new ServiceError("User cannot be deleted", 400, [
      "User is referenced by tickets, comments, or status history",
    ]);
  }
};

export const createUser = async (data) => {
  try {
    const { name, email, role } = data;

    if (!name || !email || !role) {
      throw new ServiceError("Missing required fields", 400, [
        "name, email, and role are required",
      ]);
    }

    return await User.create({ name, email, role });
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getAllUsers = async (filters = {}) => {
  try {
    const query = buildUserQuery(filters);

    return User.find(query).sort({ createdAt: -1 });
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getUserById = async (id) => {
  try {
    assertValidObjectId(id, "user id");

    const user = await User.findById(id);

    if (!user) {
      throw new ServiceError("User not found", 404, [
        "No user found with the provided id",
      ]);
    }

    return user;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const updateUser = async (id, data) => {
  try {
    assertValidObjectId(id, "user id");

    const updateData = {};

    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      throw new ServiceError("No valid fields provided for update", 400, [
        "Provide at least one of: name, email, role",
      ]);
    }

    const user = await User.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      throw new ServiceError("User not found", 404, [
        "No user found with the provided id",
      ]);
    }

    return user;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const deleteUser = async (id) => {
  try {
    assertValidObjectId(id, "user id");

    const user = await User.findById(id).select("_id");

    if (!user) {
      throw new ServiceError("User not found", 404, [
        "No user found with the provided id",
      ]);
    }

    await assertUserHasNoReferences(id);
    await User.findByIdAndDelete(id);

    return { id: user._id };
  } catch (error) {
    handleDatabaseError(error);
  }
};
