import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, getErrorMessage } from "../api/client";
import type { TicketEditFormValues } from "../components/TicketEditForm";
import {
  deleteTicket as deleteTicketApi,
  getTicketById,
  updateTicket as updateTicketApi,
  updateTicketStatus as updateTicketStatusApi,
  type Ticket,
  type TicketStatus,
} from "../api/ticketApi";
import { getUsers, type User } from "../api/userApi";
import { PRIORITY_TO_INPUT } from "../utils/ticketPriority";
import { getFieldErrorMessage, mapApiFieldErrors } from "../utils/validation";
import { getNextStatuses, STATUS_TO_INPUT } from "../utils/ticketStatus";

type EditFieldErrors = Partial<Record<keyof TicketEditFormValues, string>>;

const EDIT_FORM_FIELDS = [
  "title",
  "description",
  "priority",
  "assignedTo",
] as const;

export function ticketToEditValues(ticket: Ticket): TicketEditFormValues {
  return {
    title: ticket.title,
    description: ticket.description,
    priority: PRIORITY_TO_INPUT[ticket.priority],
    assignedTo: ticket.assignedTo?._id ?? "",
  };
}

export function useTicketDetails(ticketId: string | undefined) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [statusActorId, setStatusActorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [editFieldErrors, setEditFieldErrors] = useState<EditFieldErrors>({});

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchTicket = useCallback(async () => {
    if (!ticketId) {
      setTicket(null);
      setUsers([]);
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

      const loadedUsers = userData.items;
      const actor =
        loadedUsers.find((user) => user.role === "Support") ??
        loadedUsers.find((user) => user.role === "Admin") ??
        loadedUsers.find((user) => user._id === ticketData.createdBy._id) ??
        loadedUsers[0];

      setTicket(ticketData);
      setUsers(loadedUsers);
      setStatusActorId(actor?._id ?? "");
    } catch (err) {
      setTicket(null);
      setUsers([]);

      if (err instanceof ApiError && err.statusCode === 404) {
        setNotFound(true);
        setError("Ticket not found.");
      } else {
        setError(getErrorMessage(err, "Failed to load ticket."));
      }
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void fetchTicket();
  }, [fetchTicket]);

  const editInitialValues = useMemo(() => {
    if (!ticket) {
      return null;
    }

    return ticketToEditValues(ticket);
  }, [ticket]);

  const nextStatuses = useMemo(() => {
    if (!ticket) {
      return [];
    }

    return getNextStatuses(ticket.status);
  }, [ticket]);

  const updateTicketFields = useCallback(
    async (values: TicketEditFormValues): Promise<boolean> => {
      if (!ticket) {
        return false;
      }

      setEditSubmitting(true);
      setEditError(null);
      setEditSuccess(null);
      setEditFieldErrors({});

      try {
        const updatedTicket = await updateTicketApi(ticket._id, {
          title: values.title.trim(),
          description: values.description.trim(),
          priority: values.priority,
          assignedTo: values.assignedTo || null,
        });

        setTicket(updatedTicket);
        setEditSuccess("Ticket updated successfully.");
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setEditError(err.message);
          setEditFieldErrors(
            mapApiFieldErrors(err.errors, EDIT_FORM_FIELDS),
          );
        } else {
          setEditError(getErrorMessage(err, "Failed to update ticket."));
        }

        return false;
      } finally {
        setEditSubmitting(false);
      }
    },
    [ticket],
  );

  const clearEditFeedback = useCallback(() => {
    setEditError(null);
    setEditSuccess(null);
    setEditFieldErrors({});
  }, []);

  const clearStatusError = useCallback(() => {
    setStatusError(null);
  }, []);

  const updateStatus = useCallback(
    async (status: TicketStatus): Promise<boolean> => {
      if (!ticket) {
        return false;
      }

      if (!statusActorId) {
        setStatusError("No user available to update status.");
        setStatusSuccess(null);
        return false;
      }

      setStatusSubmitting(true);
      setStatusError(null);
      setStatusSuccess(null);

      try {
        const updatedTicket = await updateTicketStatusApi(ticket._id, {
          status: STATUS_TO_INPUT[status],
          changedBy: statusActorId,
        });

        setTicket(updatedTicket);
        setStatusSuccess("Status updated successfully.");
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          const transitionDetail = getFieldErrorMessage(err.errors, "status");
          setStatusError(
            transitionDetail ?? getErrorMessage(err, "Failed to update status."),
          );
        } else {
          setStatusError(getErrorMessage(err, "Failed to update status."));
        }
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
      setDeleteError(getErrorMessage(err, "Failed to delete ticket."));
      throw err;
    } finally {
      setDeleting(false);
    }
  }, [ticket]);

  return {
    ticket,
    users,
    loading,
    error,
    notFound,
    editInitialValues,
    editSubmitting,
    editError,
    editSuccess,
    editFieldErrors,
    nextStatuses,
    statusSubmitting,
    statusError,
    statusSuccess,
    deleting,
    deleteError,
    fetchTicket,
    updateTicketFields,
    clearEditFeedback,
    clearStatusError,
    updateStatus,
    removeTicket,
  };
}
