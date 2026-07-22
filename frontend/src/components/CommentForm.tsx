import { type FormEvent, useState } from "react";

type CommentFormProps = {
  submitting?: boolean;
  error?: string | null;
  onSubmit: (message: string) => Promise<boolean>;
};

export function CommentForm({
  submitting = false,
  error = null,
  onSubmit,
}: CommentFormProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const created = await onSubmit(message);
    if (created) {
      setMessage("");
    }
  };

  return (
    <form className="comment-form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="comment">Add comment</label>
        <textarea
          id="comment"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={3}
          maxLength={2000}
          required
          disabled={submitting}
        />
        {error ? <p className="field-error">{error}</p> : null}
      </div>

      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? "Posting..." : "Post Comment"}
      </button>
    </form>
  );
}
