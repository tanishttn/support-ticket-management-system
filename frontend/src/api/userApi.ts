import { request, requestPaginated } from "./client";
import { toApiPath } from "./config";
import type {
  PaginatedResult,
  PaginationParams,
  UserRole,
  UserRoleInput,
} from "./types";

export type { UserRole, UserRoleInput } from "./types";

export type User = {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
};

export type CreateUserPayload = {
  name: string;
  email: string;
  role: UserRoleInput;
};

export type UpdateUserPayload = {
  name?: string;
  email?: string;
  role?: UserRoleInput;
};

export type GetUsersParams = PaginationParams & {
  search?: string;
  role?: UserRole;
};

const USERS_PATH = toApiPath("users");

export function getUsers(
  params?: GetUsersParams,
): Promise<PaginatedResult<User>> {
  return requestPaginated<User>(USERS_PATH, {
    params: {
      search: params?.search,
      role: params?.role,
      page: params?.page,
      limit: params?.limit,
    },
  });
}

export function getUserById(id: string): Promise<User> {
  return request<User>(`${USERS_PATH}/${id}`);
}

export function createUser(payload: CreateUserPayload): Promise<User> {
  return request<User>(USERS_PATH, {
    method: "POST",
    body: payload,
  });
}

export function updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
  return request<User>(`${USERS_PATH}/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteUser(id: string): Promise<void> {
  return request<void>(`${USERS_PATH}/${id}`, {
    method: "DELETE",
  });
}
