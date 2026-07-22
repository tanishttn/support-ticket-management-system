import { Link, useNavigate } from "react-router-dom";
import { UserForm } from "../components/UserForm";
import { useCreateUser } from "../hooks/useCreateUser";

export function CreateUser() {
  const navigate = useNavigate();
  const { createUser } = useCreateUser();

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">
            <Link to="/users">Users</Link> / Create
          </p>
          <h1>Create User</h1>
          <p className="page-subtitle">Add a new user to the system</p>
        </div>
      </header>

      <UserForm
        submitLabel="Create User"
        onSubmit={createUser}
        onSuccess={() => navigate("/users")}
      />
    </section>
  );
}
