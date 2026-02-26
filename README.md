# Backend built with Node.js/Express

## Project Structure

```
src/
├── controllers/
├── middleware/
├── models/
├── routes/
├── services/
├── types/
├── utils/
├── config.ts
├── db.ts
├── redis.ts
├── sentry.ts
└── server.ts
```

### controllers
1. Validates request data using zod.
    - Special cases not possible with zod are validated here too.
    - **Request data is validated on the client as well.**
2. Sends the validated request data to the service and awaits a response.
    - The response here should always be valid. If it were invalid, it would have already thrown an error in the service.
3. Structures and sends a response back to the client.
    - Includes data sent back from the service if any.
    - Includes an OK status code.
    - **Includes cookies. Only used in authentication.**
- Other notes:
    - Always contains a try...catch statement.

---

### middleware
- Services that may be used while processing a request.
- Must contain a try...catch statement if code is complex.

#### authorize.ts
- Looks for a valid JWT in the request, and adds the username from the token to the request object.
- **Only used in endpoints that require authentication.**
  
#### errorHandler.ts
- Handles all errors that are thrown while processing a request and returns an appropriate response.
- Sentry captures and sends the error here.
- All errors sent back are given the type of **GuessPhraseError** so that the frontend can identify it.
- Errors will currently follow this procedure.
    - If a GuessPhraseError (my error class) is detected, the response includes the message and status from the error object.
    - If a JsonWebTokenError is detected, the response includes a personalized invalid token message and a 401 status.
    - If a ZodError is detected, the response includes a personalized invalid request message Zod error and a 400 status.
    - If a RateLimiterRes is detected, the response includes a Retry-After header, a personalized too many requests message, and a 429 status.
    - Otherwise, the response includes a personalized server error message and a 500 status.

#### notFoundHandler.ts
- Handles requests made to the server that do not match any endpoint defined in routes.

#### throttle.ts
- Uses Redis to add rate limiting to certain routes.
- **Only used on necessary auth routes to prevent security risks**

---

### models
- Contains types or classes that are used throughout the application.

---

### routes
- Specifies request methods and endpoints.
- Receives incoming requests and sends them to the proper controller.
- **Authorize middleware is passed in here if the endpoint requires authentication.**
- **Documentation for these routes should always be up-to-date in Postman.**

---

### services
- Handles business logic.
- Interacts with the Postgres database.
- Any returned value here should be valid for the controller to send in the client response.
    - In other words, invalid return checks are done here before being returned to the controller.

---

### types
- Specifies additional or modified types used in the application.
- **Currently only being used to add the username field to the Request object. This field is used in endpoints that require authentication.**

---

### utils
- Contains specific functions used throughout the application.
- **Currently only being used to ensure environment variables are set.**

---

### config.ts
- Contains non-sensitive config data to be used throughout the application.

---

### db.ts
- Sets up the connection with the Postgres database.

---

### redis.ts
- Sets up the connection with Redis.
**The dev version of Redis is using the Prod public url**

---

### sentry.ts
- Sets up the connection with Sentry.
**Sentry will capture and send all errors thrown into the error handler middleware**

---

### server.ts
- Imports necessary external configuration files (Sentry and Redis).
- Configures and starts the server.
- Executes the validateEnv function in utils before starting the server.
- Global middleware is passed in here. Order matters.

---

## Commands (using npm run)
- **build** - Uses the TypeScript compiler to build the project into the 'dist' folder.
- **start** - Uses node to start the built project in the 'dist' folder.
    - Currently inactive as a result of using the shared repository.
- **start:dev** - Uses nodemon to build and start the project for testing in development.
- **lint** - Lints the application.
- **prettier** - Styles the application.
