export interface StructuredApiErrorBody {
  statusCode?: unknown;
  code?: unknown;
  message?: unknown;
  issues?: unknown;
}

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly issues?: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    issues?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.issues = issues;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static isNotFound(error: unknown): error is ApiClientError {
    return error instanceof ApiClientError && error.statusCode === 404;
  }

  static fromPayload(status: number, body: unknown): ApiClientError {
    if (typeof body === 'object' && body !== null) {
      const payload = body as StructuredApiErrorBody;
      const statusCode =
        typeof payload.statusCode === 'number' ? payload.statusCode : status;
      const code =
        typeof payload.code === 'string' && payload.code.trim().length > 0
          ? payload.code
          : `HTTP_${statusCode}`;
      const message =
        typeof payload.message === 'string' && payload.message.trim().length > 0
          ? payload.message
          : 'Unexpected API error';
      return new ApiClientError(statusCode, code, message, payload.issues);
    }

    return new ApiClientError(status, `HTTP_${status}`, 'Unexpected API error');
  }
}
