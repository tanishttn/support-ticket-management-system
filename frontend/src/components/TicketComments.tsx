import { CommentForm } from "./CommentForm";
import { CommentList } from "./CommentList";
import { useTicketComments } from "../hooks/useTicketComments";

type TicketCommentsProps = {
  ticketId: string;
  preferredAuthorId?: string;
};

export function TicketComments({
  ticketId,
  preferredAuthorId,
}: TicketCommentsProps) {
  const {
    comments,
    loading,
    error,
    submitting,
    submitError,
    submitSuccess,
    fetchComments,
    addComment,
    clearSubmitFeedback,
  } = useTicketComments(ticketId, preferredAuthorId);

  return (
    <section className="comments-section">
      <h2>Comments</h2>

      {loading ? (
        <p className="state-message" role="status" aria-live="polite">
          Loading comments...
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
            onClick={() => void fetchComments()}
          >
            Try again
          </button>
        </div>
      ) : null}

      {!loading && !error && comments.length === 0 ? (
        <p className="state-message">No comments yet.</p>
      ) : null}

      {!loading && !error && comments.length > 0 ? (
        <CommentList comments={comments} />
      ) : null}

      {!loading && !error ? (
        <CommentForm
          submitting={submitting}
          error={submitError}
          success={submitSuccess}
          onSubmit={addComment}
          onClearFeedback={clearSubmitFeedback}
        />
      ) : null}
    </section>
  );
}
