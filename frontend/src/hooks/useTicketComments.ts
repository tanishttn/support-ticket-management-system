import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import {
  createTicketComment,
  getTicketComments,
  type Comment,
} from "../api/commentApi";
import { getUsers } from "../api/userApi";

export function useTicketComments(
  ticketId: string | undefined,
  preferredAuthorId?: string,
) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [authorId, setAuthorId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    if (!ticketId) {
      setComments([]);
      setAuthorId("");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [commentResult, userResult] = await Promise.all([
        getTicketComments(ticketId),
        getUsers(),
      ]);

      const users = userResult.items;
      const author =
        users.find((user) => user._id === preferredAuthorId) ??
        users.find((user) => user.role === "User") ??
        users[0];

      setComments(commentResult.items);
      setAuthorId(author?._id ?? "");
    } catch (err) {
      setComments([]);
      const message =
        err instanceof ApiError ? err.message : "Failed to load comments.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [ticketId, preferredAuthorId]);

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  const addComment = useCallback(
    async (message: string): Promise<boolean> => {
      if (!ticketId) {
        setSubmitError("Ticket not found.");
        return false;
      }

      if (!message.trim()) {
        setSubmitError("Comment cannot be empty.");
        return false;
      }

      if (!authorId) {
        setSubmitError("No user available to post a comment.");
        return false;
      }

      setSubmitting(true);
      setSubmitError(null);

      try {
        await createTicketComment(ticketId, {
          message: message.trim(),
          createdBy: authorId,
        });

        await fetchComments();
        return true;
      } catch (err) {
        const submitMessage =
          err instanceof ApiError ? err.message : "Failed to add comment.";
        setSubmitError(submitMessage);
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [ticketId, authorId, fetchComments],
  );

  return {
    comments,
    loading,
    error,
    submitting,
    submitError,
    fetchComments,
    addComment,
  };
}
