import { Link } from "react-router-dom";
import { UserCard } from "../components/UserCard";
import { useUsers } from "../hooks/useUsers";

export function Users() {
  const { users, loading, error, fetchUsers } = useUsers();

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>Users</h1>
          <p className="page-subtitle">Manage support system users</p>
        </div>
        <Link to="/users/create" className="btn-primary">
          Create User
        </Link>
      </header>

      {loading ? (
        <p className="state-message" role="status" aria-live="polite">
          Loading users...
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
            onClick={() => void fetchUsers()}
          >
            Try again
          </button>
        </div>
      ) : null}

      {!loading && !error && users.length === 0 ? (
        <div className="empty-state">
          <p className="state-message">No users found.</p>
          <Link to="/users/create" className="btn-secondary">
            Create your first user
          </Link>
        </div>
      ) : null}

      {!loading && !error && users.length > 0 ? (
        <div className="user-list">
          {users.map((user) => (
            <UserCard key={user._id} user={user} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
