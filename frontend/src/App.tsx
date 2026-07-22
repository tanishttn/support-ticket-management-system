import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { CreateTicket } from "./pages/CreateTicket";
import { CreateUser } from "./pages/CreateUser";
import { EditUser } from "./pages/EditUser";
import { TicketDetails } from "./pages/TicketDetails";
import { Tickets } from "./pages/Tickets";
import { Users } from "./pages/Users";

export function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="app-header">
          <div className="app-header-inner">
            <a href="/tickets" className="app-logo">
              Support Tickets
            </a>
            <nav className="app-nav" aria-label="Main navigation">
              <Link to="/tickets">Tickets</Link>
              <Link to="/users">Users</Link>
            </nav>
          </div>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Navigate to="/tickets" replace />} />
            <Route path="/tickets" element={<Tickets />} />
            <Route path="/tickets/create" element={<CreateTicket />} />
            <Route path="/tickets/:id" element={<TicketDetails />} />
            <Route path="/users" element={<Users />} />
            <Route path="/users/create" element={<CreateUser />} />
            <Route path="/users/:id/edit" element={<EditUser />} />
            <Route path="*" element={<Navigate to="/tickets" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
