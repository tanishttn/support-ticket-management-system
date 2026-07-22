import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../api/client";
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
  const [refetching, setRefetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<GetTicketsParams>(initialParams ?? {});
  const hasLoadedOnceRef = useRef(false);

  const fetchTickets = useCallback(async () => {
    setError(null);

    if (hasLoadedOnceRef.current) {
      setRefetching(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await getTickets(params);
      setTickets(result.items);
      hasLoadedOnceRef.current = true;
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load tickets."));
      setTickets([]);
    } finally {
      setLoading(false);
      setRefetching(false);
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
    refetching,
    error,
    params,
    setParams,
    fetchTickets,
    createTicket,
    updateTicket,
    deleteTicket,
  };
}
