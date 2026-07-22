import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import {
  createTicket as createTicketApi,
  deleteTicket as deleteTicketApi,
  getTickets,
  updateTicket as updateTicketApi,
  type CreateTicketPayload,
  type GetTicketsParams,
  type Ticket,
  type UpdateTicketPayload,
} from "../api/ticketApi";

export function useTickets(initialParams?: GetTicketsParams) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<GetTicketsParams>(initialParams ?? {});

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getTickets(params);
      setTickets(result.items);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load tickets";
      setError(message);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    void fetchTickets();
  }, [fetchTickets]);

  const createTicket = useCallback(
    async (payload: CreateTicketPayload) => {
      const ticket = await createTicketApi(payload);
      await fetchTickets();
      return ticket;
    },
    [fetchTickets],
  );

  const updateTicket = useCallback(
    async (id: string, payload: UpdateTicketPayload) => {
      const ticket = await updateTicketApi(id, payload);
      await fetchTickets();
      return ticket;
    },
    [fetchTickets],
  );

  const deleteTicket = useCallback(
    async (id: string) => {
      await deleteTicketApi(id);
      await fetchTickets();
    },
    [fetchTickets],
  );

  return {
    tickets,
    loading,
    error,
    params,
    setParams,
    fetchTickets,
    createTicket,
    updateTicket,
    deleteTicket,
  };
}
