import { type FormEvent, useState } from "react";

type CommentFormProps = {
  submitting?: boolean;
  error?: string | null;
  success?: string | null;
  onSubmit: (message: string) => Promise<boolean>;
  onClearFeedback?: () => void;
};

export function CommentForm({
  submitting = false,
  error = null,
  success = null,
  onSubmit,
  onClearFeedback,
}: CommentFormProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const created = await onSubmit(message);
    if (created) {
      setMessage("");
    }
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);
    onClearFeedback?.();
  };

  return (
    <form className="comment-form" onSubmit={handleSubmit} noValidate>
      {success ? (
        <p className="state-message success" role="status">
          {success}
        </p>
      ) : null}

      <div className="form-field">
        <label htmlFor="comment">Add comment</label>
        <textarea
          id="comment"
          value={message}
          onChange={(event) => handleMessageChange(event.target.value)}
          rows={3}
          maxLength={2000}
          required
          disabled={submitting}
          aria-invalid={Boolean(error)}
        />
        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? "Posting..." : "Post Comment"}
      </button>
    </form>
  );
}
