import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import {
  deleteUser as deleteUserApi,
  getUserById,
  updateUser as updateUserApi,
  type UpdateUserPayload,
  type User,
} from "../api/userApi";

export function useUserDetails(userId: string | undefined) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    if (!userId) {
      setUser(null);
      setNotFound(true);
      setError("User not found.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    setDeleteError(null);

    try {
      const userData = await getUserById(userId);
      setUser(userData);
    } catch (err) {
      setUser(null);

      if (err instanceof ApiError && err.statusCode === 404) {
        setNotFound(true);
        setError("User not found.");
      } else {
        const message =
          err instanceof ApiError ? err.message : "Failed to load user.";
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void fetchUser();
  }, [fetchUser]);

  const updateUser = useCallback(
    async (payload: UpdateUserPayload): Promise<User> => {
      if (!user) {
        throw new ApiError("User not found.", 404);
      }

      const updatedUser = await updateUserApi(user._id, payload);
      setUser(updatedUser);
      return updatedUser;
    },
    [user],
  );

  const removeUser = useCallback(async () => {
    if (!user) {
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteUserApi(user._id);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to delete user.";
      setDeleteError(message);
      throw err;
    } finally {
      setDeleting(false);
    }
  }, [user]);

  return {
    user,
    loading,
    error,
    notFound,
    deleting,
    deleteError,
    fetchUser,
    updateUser,
    removeUser,
  };
}
