# Project Context

## Application

Support Ticket Management System

## Technology Stack

Frontend:
React

Backend:
Node.js + Express.js

Database:
MongoDB


## Architecture

Frontend communicates with backend through REST APIs.

Backend follows:

Routes
 ↓
Controllers
 ↓
Services
 ↓
Models
 ↓
MongoDB


## Development Rules

- Keep controllers thin
- Business logic belongs in services
- Validate all incoming requests
- Never trust frontend validation
- Use async/await
- Write tests for business-critical logic