import { useCallback } from "react";
import {
  createUser as createUserApi,
  type CreateUserPayload,
  type User,
} from "../api/userApi";

export function useCreateUser() {
  const createUser = useCallback(
    async (payload: CreateUserPayload): Promise<User> => {
      return createUserApi(payload);
    },
    [],
  );

  return { createUser };
}
