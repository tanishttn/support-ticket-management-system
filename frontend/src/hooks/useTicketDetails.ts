import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import {
  deleteTicket as deleteTicketApi,
  getTicketById,
  updateTicketStatus as updateTicketStatusApi,
  type Ticket,
  type TicketStatus,
} from "../api/ticketApi";
import { getUsers } from "../api/userApi";
import { getNextStatuses, STATUS_TO_INPUT } from "../utils/ticketStatus";

export function useTicketDetails(ticketId: string | undefined) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [statusActorId, setStatusActorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchTicket = useCallback(async () => {
    if (!ticketId) {
      setTicket(null);
      setNotFound(true);
      setError("Ticket not found.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    setDeleteError(null);

    try {
      const [ticketData, userData] = await Promise.all([
        getTicketById(ticketId),
        getUsers(),
      ]);

      const users = userData.items;
      const actor =
        users.find((user) => user.role === "Support") ??
        users.find((user) => user.role === "Admin") ??
        users.find((user) => user._id === ticketData.createdBy._id) ??
        users[0];

      setTicket(ticketData);
      setStatusActorId(actor?._id ?? "");
    } catch (err) {
      setTicket(null);

      if (err instanceof ApiError && err.statusCode === 404) {
        setNotFound(true);
        setError("Ticket not found.");
      } else {
        const message =
          err instanceof ApiError ? err.message : "Failed to load ticket.";
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void fetchTicket();
  }, [fetchTicket]);

  const nextStatuses = useMemo(() => {
    if (!ticket) {
      return [];
    }

    return getNextStatuses(ticket.status);
  }, [ticket]);

  const updateStatus = useCallback(
    async (status: TicketStatus): Promise<boolean> => {
      if (!ticket) {
        return false;
      }

      if (!statusActorId) {
        setStatusError("No user available to update status.");
        return false;
      }

      setStatusSubmitting(true);
      setStatusError(null);

      try {
        const updatedTicket = await updateTicketStatusApi(ticket._id, {
          status: STATUS_TO_INPUT[status],
          changedBy: statusActorId,
        });

        setTicket(updatedTicket);
        return true;
      } catch (err) {
        const message =
          err instanceof ApiError ? err.message : "Failed to update status.";
        setStatusError(message);
        return false;
      } finally {
        setStatusSubmitting(false);
      }
    },
    [ticket, statusActorId],
  );

  const removeTicket = useCallback(async () => {
    if (!ticket) {
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteTicketApi(ticket._id);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to delete ticket.";
      setDeleteError(message);
      throw err;
    } finally {
      setDeleting(false);
    }
  }, [ticket]);

  return {
    ticket,
    loading,
    error,
    notFound,
    nextStatuses,
    statusSubmitting,
    statusError,
    deleting,
    deleteError,
    fetchTicket,
    updateStatus,
    removeTicket,
  };
}
