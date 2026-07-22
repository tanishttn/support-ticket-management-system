import { Link, useNavigate, useParams } from "react-router-dom";
import { StatusBadge } from "../components/StatusBadge";
import { TicketComments } from "../components/TicketComments";
import { TicketStatusForm } from "../components/TicketStatusForm";
import { useTicketDetails } from "../hooks/useTicketDetails";

function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

export function TicketDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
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
  } = useTicketDetails(id);

  const handleDelete = async () => {
    if (!ticket) {
      return;
    }

    const confirmed = window.confirm(
      `Delete ticket "${ticket.title}"? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      await removeTicket();
      navigate("/tickets");
    } catch {
      // deleteError is set in the hook
    }
  };

  if (loading) {
    return (
      <section className="page">
        <p className="state-message" role="status" aria-live="polite">
          Loading ticket...
        </p>
      </section>
    );
  }

  if (error || !ticket) {
    return (
      <section className="page">
        <p className="state-message error" role="alert">
          {error ?? "Ticket not found."}
        </p>
        {!notFound ? (
          <div className="error-state">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void fetchTicket()}
            >
              Try again
            </button>
          </div>
        ) : null}
        <Link to="/tickets" className="btn-secondary">
          Back to tickets
        </Link>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">
            <Link to="/tickets">Tickets</Link> / {ticket.title}
          </p>
          <h1>{ticket.title}</h1>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/tickets")}
          >
            Back
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => void handleDelete()}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete Ticket"}
          </button>
        </div>
      </header>

      {deleteError ? (
        <p className="state-message error" role="alert">
          {deleteError}
        </p>
      ) : null}

      <div className="ticket-detail">
        <dl className="detail-grid">
          <div className="detail-grid-full">
            <dt>Description</dt>
            <dd className="ticket-description">{ticket.description}</dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>
              <span
                className={`priority priority-${ticket.priority.toLowerCase()}`}
              >
                {ticket.priority}
              </span>
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <StatusBadge status={ticket.status} />
            </dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{formatDate(ticket.createdAt)}</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>{formatDate(ticket.updatedAt)}</dd>
          </div>
        </dl>
      </div>

      <section className="status-section">
        <h2>Update Status</h2>
        <TicketStatusForm
          nextStatuses={nextStatuses}
          submitting={statusSubmitting}
          error={statusError}
          onSubmit={updateStatus}
        />
      </section>

      <TicketComments
        ticketId={ticket._id}
        preferredAuthorId={ticket.createdBy._id}
      />
    </section>
  );
}
