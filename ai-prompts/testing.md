# prompt 1
Review the backend testing setup.

The project is written in TypeScript.

Currently Jest fails with:

SyntaxError: Cannot use import statement outside a module

Tasks:

1. Configure Jest for TypeScript using ts-jest.
2. Create or update jest.config.
3. Ensure tsconfig is compatible.
4. Convert tests to use TypeScript if necessary.
5. Remove incorrect CommonJS require() usage.
6. Ensure Supertest imports app correctly.
7. Do not change application logic.

After the changes, npm test should execute successfully.
