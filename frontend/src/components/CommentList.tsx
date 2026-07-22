import type { Comment } from "../api/commentApi";

type CommentListProps = {
  comments: Comment[];
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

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
