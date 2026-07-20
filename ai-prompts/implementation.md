# prompt 1

Implement the Express application setup.

Requirements:

server.js:
- start Express server
- load environment variables
- listen on PORT


app.js:
- create Express app
- add middleware:
  - cors
  - json parser
  - helmet
  - morgan

- add health check API:

GET /api/health

Response:

{
  "status": "success",
  "message": "Server is running"
}


Keep code clean and production ready.

# prompt 2

Create database seed functionality.

Create:

src/utils/seed.js


Requirements:

Insert sample:
- users
- tickets
- comments
- status history


Add:
- database connection
- cleanup existing seed data
- readable console output

Do not run automatically on server start.

# prompt 3

Create the API layer structure following clean architecture.

Create:

src/
 ├── routes/
 │    ├── ticket.routes.js
 │    ├── user.routes.js
 │    └── comment.routes.js
 │
 ├── controllers/
 │    ├── ticket.controller.js
 │    ├── user.controller.js
 │    └── comment.controller.js
 │
 ├── services/
 │    ├── ticket.service.js
 │    ├── user.service.js
 │    └── comment.service.js
 │
 ├── validators/
 │    ├── ticket.validator.js
 │    ├── user.validator.js
 │    └── comment.validator.js


Only create files.

Do not implement business logic yet.

# prompt 4