/** An error with an HTTP status that the error handler returns to the client as-is. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = "AppError"
  }
}

export const badRequest = (message: string, details?: unknown) => new AppError(400, "BAD_REQUEST", message, details)
export const unauthorized = (message = "Authentication required") => new AppError(401, "UNAUTHORIZED", message)
export const forbidden = (message = "You do not have permission to do this") => new AppError(403, "FORBIDDEN", message)
/** Also used for records outside the user's scope, so their existence is not revealed. */
export const notFound = (what = "Record") => new AppError(404, "NOT_FOUND", `${what} not found`)
export const conflict = (message: string) => new AppError(409, "CONFLICT", message)
export const unprocessable = (message: string, details?: unknown) => new AppError(422, "UNPROCESSABLE", message, details)
