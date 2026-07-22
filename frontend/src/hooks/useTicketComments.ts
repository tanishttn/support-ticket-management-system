import { useCallback, useEffect, useState } from "react";
import { ApiError, getErrorMessage } from "../api/client";
import {
  createTicketComment,
  getTicketComments,
  type Comment,
} from "../api/commentApi";
import { getUsers } from "../api/userApi";
import { getFieldErrorMessage } from "../utils/validation";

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
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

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
      setError(getErrorMessage(err, "Failed to load comments."));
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
        setSubmitSuccess(null);
        return false;
      }

      if (!message.trim()) {
        setSubmitError("Comment cannot be empty.");
        setSubmitSuccess(null);
        return false;
      }

      if (!authorId) {
        setSubmitError("No user available to post a comment.");
        setSubmitSuccess(null);
        return false;
      }

      setSubmitting(true);
      setSubmitError(null);
      setSubmitSuccess(null);

      try {
        await createTicketComment(ticketId, {
          message: message.trim(),
          createdBy: authorId,
        });

        await fetchComments();
        setSubmitSuccess("Comment posted successfully.");
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          const fieldMessage = getFieldErrorMessage(err.errors, "message");
          setSubmitError(
            fieldMessage ?? getErrorMessage(err, "Failed to add comment."),
          );
        } else {
          setSubmitError(getErrorMessage(err, "Failed to add comment."));
        }
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [ticketId, authorId, fetchComments],
  );

  const clearSubmitFeedback = useCallback(() => {
    setSubmitError(null);
    setSubmitSuccess(null);
  }, []);

  return {
    comments,
    loading,
    error,
    submitting,
    submitError,
    submitSuccess,
    fetchComments,
    addComment,
    clearSubmitFeedback,
  };
}
