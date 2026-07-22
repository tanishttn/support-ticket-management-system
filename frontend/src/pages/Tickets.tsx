import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { TicketStatus } from "../api/ticketApi";
import { TicketCard } from "../components/TicketCard";
import { TicketFilters } from "../components/TicketFilters";
import { useTickets } from "../hooks/useTickets";

export function Tickets() {
  const { tickets, loading, error, params, setParams, fetchTickets } =
    useTickets();

  const [searchInput, setSearchInput] = useState(params.search ?? "");
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "">(
    params.status ?? "",
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setParams({
        search: searchInput.trim() || undefined,
        status: statusFilter || undefined,
      });
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput, statusFilter, setParams]);

  const hasActiveFilters = Boolean(searchInput.trim() || statusFilter);

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>Tickets</h1>
          <p className="page-subtitle">View and manage support tickets</p>
        </div>
        <Link to="/tickets/create" className="btn-primary">
          Create Ticket
        </Link>
      </header>

      <TicketFilters
        search={searchInput}
        status={statusFilter}
        onSearchChange={setSearchInput}
        onStatusChange={setStatusFilter}
      />

      {loading ? (
        <p className="state-message" role="status" aria-live="polite">
          Loading tickets...
        </p>
      ) : null}

      {!loading && error ? (
        <div className="error-state">
          <p className="state-message error" role="alert">
            {error}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void fetchTickets()}
          >
            Try again
          </button>
        </div>
      ) : null}

      {!loading && !error && tickets.length === 0 ? (
        <div className="empty-state">
          <p className="state-message">
            {hasActiveFilters
              ? "No tickets match your search or filters."
              : "No tickets found."}
          </p>
          {!hasActiveFilters ? (
            <Link to="/tickets/create" className="btn-secondary">
              Create your first ticket
            </Link>
          ) : null}
        </div>
      ) : null}

      {!loading && !error && tickets.length > 0 ? (
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <TicketCard key={ticket._id} ticket={ticket} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
