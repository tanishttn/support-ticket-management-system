import User from "../models/User";
import Ticket from "../models/Ticket";
import Comment from "../models/Comment";
import StatusHistory from "../models/StatusHistory";
import { USER_ROLES, type UserRole } from "../constants/enums";
import { fieldError } from "../types/apiErrors";
import {
  ServiceError,
  handleDatabaseError,
  assertValidObjectId,
} from "../utils/serviceError";
import { buildSearchRegex } from "../utils/searchHelpers";
import {
  buildPaginationMeta,
  type PaginationParams,
} from "../utils/paginationHelpers";

type UserFilters = {
  search?: string;
  role?: string;
};

type CreateUserData = {
  name: string;
  email: string;
  role: UserRole;
};

type UpdateUserData = Partial<CreateUserData>;

const buildUserQuery = (filters: UserFilters = {}) => {
  const query: {
    role?: UserRole;
    $or?: Array<{ name: RegExp } | { email: RegExp }>;
  } = {};

  if (filters.role) {
    if (!USER_ROLES.includes(filters.role as UserRole)) {
      throw new ServiceError("Invalid role filter", 400, [
        fieldError("role", `Role must be one of: ${USER_ROLES.join(", ")}`),
      ]);
    }

    query.role = filters.role as UserRole;
  }

  if (filters.search?.trim()) {
    const searchRegex = buildSearchRegex(filters.search);
    query.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  return query;
};

const assertUserHasNoReferences = async (id: string): Promise<void> => {
  const [createdTickets, assignedTickets, comments, statusChanges] =
    await Promise.all([
      Ticket.exists({ createdBy: id }),
      Ticket.exists({ assignedTo: id }),
      Comment.exists({ createdBy: id }),
      StatusHistory.exists({ changedBy: id }),
    ]);

  if (createdTickets || assignedTickets || comments || statusChanges) {
    throw new ServiceError("User cannot be deleted", 400, [
      fieldError(
        "unknown",
        "User is referenced by tickets, comments, or status history",
      ),
    ]);
  }
};

export const createUser = async (data: CreateUserData) => {
  try {
    const { name, email, role } = data;

    if (!name || !email || !role) {
      throw new ServiceError("Missing required fields", 400, [
        fieldError("unknown", "name, email, and role are required"),
      ]);
    }

    return await User.create({ name, email, role });
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getAllUsers = async (
  filters: UserFilters = {},
  pagination: PaginationParams,
) => {
  try {
    const query = buildUserQuery(filters);

    const [items, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      User.countDocuments(query),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(
        total,
        pagination.page,
        pagination.limit,
      ),
    };
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const getUserById = async (id: string) => {
  try {
    assertValidObjectId(id, "user id");

    const user = await User.findById(id);

    if (!user) {
      throw new ServiceError("User not found", 404, [
        fieldError("id", "No user found with the provided id"),
      ]);
    }

    return user;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const updateUser = async (id: string, data: UpdateUserData) => {
  try {
    assertValidObjectId(id, "user id");

    const updateData: Partial<CreateUserData> = {};

    if (data.name !== undefined) {
      updateData.name = data.name;
    }

    if (data.email !== undefined) {
      updateData.email = data.email;
    }

    if (data.role !== undefined) {
      updateData.role = data.role;
    }

    if (Object.keys(updateData).length === 0) {
      throw new ServiceError("No valid fields provided for update", 400, [
        fieldError("unknown", "Provide at least one of: name, email, role"),
      ]);
    }

    const user = await User.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      throw new ServiceError("User not found", 404, [
        fieldError("id", "No user found with the provided id"),
      ]);
    }

    return user;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const deleteUser = async (id: string) => {
  try {
    assertValidObjectId(id, "user id");

    const user = await User.findById(id).select("_id");

    if (!user) {
      throw new ServiceError("User not found", 404, [
        fieldError("id", "No user found with the provided id"),
      ]);
    }

    await assertUserHasNoReferences(id);
    await User.findByIdAndDelete(id);

    return { id: user._id };
  } catch (error) {
    handleDatabaseError(error);
  }
};
