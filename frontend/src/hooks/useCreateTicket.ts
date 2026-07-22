import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import {
  createTicket as createTicketApi,
  type CreateTicketPayload,
  type Ticket,
} from "../api/ticketApi";
import { getUsers } from "../api/userApi";

type CreateTicketInput = Omit<CreateTicketPayload, "createdBy">;

export function useCreateTicket() {
  const [createdBy, setCreatedBy] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await getUsers();
        const defaultCreator =
          result.items.find((user) => user.role === "User") ??
          result.items[0];

        if (!defaultCreator) {
          setError("No creator user available. Seed the database first.");
          setCreatedBy("");
          return;
        }

        setCreatedBy(defaultCreator._id);
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : "Failed to load users for ticket creation.";
        setError(message);
        setCreatedBy("");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const createTicket = useCallback(
    async (payload: CreateTicketInput): Promise<Ticket> => {
      if (!createdBy) {
        throw new ApiError(
          "No creator user available. Seed the database first.",
          400,
        );
      }

      return createTicketApi({
        ...payload,
        createdBy,
      });
    },
    [createdBy],
  );

  return {
    createTicket,
    loading,
    error,
  };
}
