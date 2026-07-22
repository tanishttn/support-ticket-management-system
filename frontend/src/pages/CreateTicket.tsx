import { Link } from "react-router-dom";
import { TicketForm } from "../components/TicketForm";

export function CreateTicket() {
  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">
            <Link to="/tickets">Tickets</Link> / Create
          </p>
          <h1>Create Ticket</h1>
          <p className="page-subtitle">Submit a new support request</p>
        </div>
      </header>

      <TicketForm />
    </section>
  );
}
