import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { StatusBadge } from "../components/StatusBadge";
import { TicketComments } from "../components/TicketComments";
import { TicketEditForm } from "../components/TicketEditForm";
import type { TicketEditFormValues } from "../components/TicketEditForm";
import { TicketStatusForm } from "../components/TicketStatusForm";
import { useTicketDetails } from "../hooks/useTicketDetails";
import { formatDate } from "../utils/formatDate";

export function TicketDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);

  const {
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

  const handleStartEdit = () => {
    clearEditFeedback();
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    clearEditFeedback();
    setIsEditing(false);
  };

  const handleEditSubmit = async (values: TicketEditFormValues) => {
    const updated = await updateTicketFields(values);
    if (updated) {
      setIsEditing(false);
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

  if (error || !ticket || !editInitialValues) {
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
          {!isEditing ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={handleStartEdit}
            >
              Edit Ticket
            </button>
          ) : null}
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

      {editSuccess ? (
        <p className="state-message success" role="status">
          {editSuccess}
        </p>
      ) : null}

      {isEditing ? (
        <section className="edit-section">
          <h2>Edit Ticket</h2>
          <TicketEditForm
            initialValues={editInitialValues}
            users={users}
            submitting={editSubmitting}
            error={editError}
            fieldErrors={editFieldErrors}
            onSubmit={handleEditSubmit}
            onCancel={handleCancelEdit}
          />
        </section>
      ) : (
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
              <dt>Creator</dt>
              <dd>
                {ticket.createdBy.name} ({ticket.createdBy.role})
              </dd>
            </div>
            <div>
              <dt>Assignee</dt>
              <dd>
                {ticket.assignedTo
                  ? `${ticket.assignedTo.name} (${ticket.assignedTo.role})`
                  : "Unassigned"}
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
      )}

      <section className="status-section">
        <h2>Update Status</h2>
        {statusSuccess ? (
          <p className="state-message success" role="status">
            {statusSuccess}
          </p>
        ) : null}
        <TicketStatusForm
          nextStatuses={nextStatuses}
          submitting={statusSubmitting}
          error={statusError}
          onClearError={clearStatusError}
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
