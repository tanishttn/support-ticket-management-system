import { Link } from "react-router-dom";
import type { Ticket } from "../api/ticketApi";
import { StatusBadge } from "./StatusBadge";

type TicketCardProps = {
  ticket: Ticket;
};

function formatCreatedDate(value: string): string {
  return new Date(value).toLocaleString();
}

export function TicketCard({ ticket }: TicketCardProps) {
  return (
    <article className="ticket-card">
      <div className="ticket-card-header">
        <h2 className="ticket-card-title">
          <Link to={`/tickets/${ticket._id}`}>{ticket.title}</Link>
        </h2>
        <StatusBadge status={ticket.status} />
      </div>

      <p className="ticket-card-description">{ticket.description}</p>

      <div className="ticket-card-meta">
        <span className={`priority priority-${ticket.priority.toLowerCase()}`}>
          {ticket.priority}
        </span>
        <span>Created {formatCreatedDate(ticket.createdAt)}</span>
      </div>

      <Link to={`/tickets/${ticket._id}`} className="ticket-card-link">
        View details
      </Link>
    </article>
  );
}
