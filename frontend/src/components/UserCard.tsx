import { Link } from "react-router-dom";
import type { User } from "../api/userApi";
import { UserRoleBadge } from "./UserRoleBadge";

type UserCardProps = {
  user: User;
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

export function UserCard({ user }: UserCardProps) {
  return (
    <article className="user-card">
      <div className="user-card-header">
        <h2 className="user-card-title">
          <Link to={`/users/${user._id}/edit`}>{user.name}</Link>
        </h2>
        <UserRoleBadge role={user.role} />
      </div>

      <p className="user-card-email">{user.email}</p>

      <div className="user-card-meta">
        <span>Created {formatDate(user.createdAt)}</span>
      </div>

      <Link to={`/users/${user._id}/edit`} className="user-card-link">
        Edit user
      </Link>
    </article>
  );
}
