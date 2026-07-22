# prompt 1
Analyze the frontend application.

Do not modify code.

Understand:

- Framework and version
- Folder structure
- Routing approach
- State management
- API communication pattern
- Existing components
- Styling approach
- Missing features

Provide:
1. Current frontend architecture
2. Recommended implementation plan
3. Files that need to be created/updated

# prompt 2
Analyze the existing frontend project.

Do not modify any files yet.

Understand and report:

1. Frontend framework and version
2. Routing solution
3. Styling solution
4. State management approach
5. Existing folder structure
6. Existing reusable components
7. Existing API/fetch utilities
8. Existing forms and validation
9. How environment variables are handled

Also inspect the existing project documentation.

Then recommend the cleanest architecture for integrating the backend APIs.

Backend APIs available:

Users:
- POST /api/users
- GET /api/users
- GET /api/users/:id
- PUT /api/users/:id
- DELETE /api/users/:id

Tickets:
- POST /api/tickets
- GET /api/tickets
- GET /api/tickets/:id
- PUT /api/tickets/:id
- DELETE /api/tickets/:id

Comments:
- POST /api/tickets/:ticketId/comments
- GET /api/tickets/:ticketId/comments

Do not modify any files.