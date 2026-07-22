import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import {
  deleteUser as deleteUserApi,
  getUsers,
  type GetUsersParams,
  type User,
} from "../api/userApi";

export function useUsers(initialParams?: GetUsersParams) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<GetUsersParams>(initialParams ?? {});

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getUsers(params);
      setUsers(result.items);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load users";
      setError(message);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const removeUser = useCallback(
    async (id: string) => {
      await deleteUserApi(id);
      await fetchUsers();
    },
    [fetchUsers],
  );

  return {
    users,
    loading,
    error,
    params,
    setParams,
    fetchUsers,
    removeUser,
  };
}
