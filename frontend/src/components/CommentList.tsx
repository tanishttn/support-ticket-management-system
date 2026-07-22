import type { Comment } from "../api/commentApi";
import { formatDate } from "../utils/formatDate";

type CommentListProps = {
  comments: Comment[];
};

export function CommentList({ comments }: CommentListProps) {
  return (
    <ul className="comment-list">
      {comments.map((comment) => (
        <li key={comment._id} className="comment-item">
          <p className="comment-message">{comment.message}</p>
          <p className="comment-meta">
            {comment.createdBy.name} · {formatDate(comment.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}
