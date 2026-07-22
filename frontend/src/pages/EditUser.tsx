import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { UserForm, type UserFormValues } from "../components/UserForm";
import { useUserDetails } from "../hooks/useUserDetails";
import { ROLE_TO_INPUT } from "../utils/userRole";

export function EditUser() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    user,
    loading,
    error,
    notFound,
    deleting,
    deleteError,
    fetchUser,
    updateUser,
    removeUser,
  } = useUserDetails(id);

  const initialValues = useMemo<UserFormValues | undefined>(() => {
    if (!user) {
      return undefined;
    }

    return {
      name: user.name,
      email: user.email,
      role: ROLE_TO_INPUT[user.role],
    };
  }, [user]);

  const handleDelete = async () => {
    if (!user) {
      return;
    }

    const confirmed = window.confirm(
      `Delete user "${user.name}"? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      await removeUser();
      navigate("/users");
    } catch {
      // deleteError is set in the hook
    }
  };

  if (loading) {
    return (
      <section className="page">
        <p className="state-message" role="status" aria-live="polite">
          Loading user...
        </p>
      </section>
    );
  }

  if (error || !user || !initialValues) {
    return (
      <section className="page">
        <p className="state-message error" role="alert">
          {error ?? "User not found."}
        </p>
        {!notFound ? (
          <div className="error-state">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void fetchUser()}
            >
              Try again
            </button>
          </div>
        ) : null}
        <Link to="/users" className="btn-secondary">
          Back to users
        </Link>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">
            <Link to="/users">Users</Link> / {user.name}
          </p>
          <h1>Edit User</h1>
          <p className="page-subtitle">Update user details</p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/users")}
          >
            Back
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => void handleDelete()}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete User"}
          </button>
        </div>
      </header>

      {deleteError ? (
        <p className="state-message error" role="alert">
          {deleteError}
        </p>
      ) : null}

      <UserForm
        initialValues={initialValues}
        submitLabel="Update User"
        onSubmit={updateUser}
        onSuccess={() => navigate("/users")}
      />
    </section>
  );
}
