import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { DomainException } from '@mon-dex/shared';
import { ZodValidationException } from 'nestjs-zod';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DomainErrorClass = abstract new (...args: any[]) => DomainException;

interface HttpResponseLike {
  status(code: number): {
    json?: (body: unknown) => void;
    send?: (body: unknown) => void;
  };
}

interface HttpRequestLike {
  url?: string;
}

@Injectable()
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);
  private readonly errorMap = new Map<DomainErrorClass, HttpStatus>();

  registerError(errorClass: DomainErrorClass, statusCode: HttpStatus): void {
    this.errorMap.set(errorClass, statusCode);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<HttpResponseLike>();
    const request = ctx.getRequest<HttpRequestLike>();

    const payload = this.buildErrorPayload(exception, request?.url ?? '');
    const responder = response.status(payload.statusCode);
    if (typeof responder.json === 'function') {
      responder.json(payload);
    } else if (typeof responder.send === 'function') {
      responder.send(payload);
    }
  }

  private buildErrorPayload(
    exception: unknown,
    path: string,
  ): {
    statusCode: number;
    code: string;
    message: string;
    issues?: unknown;
    timestamp: string;
    path: string;
  } {
    const timestamp = new Date().toISOString();

    if (exception instanceof ZodValidationException) {
      const zodError = exception.getZodError() as { issues?: unknown };
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        issues: zodError.issues ?? [],
        timestamp,
        path,
      };
    }

    if (exception instanceof DomainException) {
      const statusCode = this.resolveDomainStatus(exception);
      return {
        statusCode,
        code: exception.code,
        message: exception.message,
        timestamp,
        path,
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'string'
          ? body
          : typeof body === 'object' &&
              body !== null &&
              'message' in body &&
              typeof (body as { message?: unknown }).message === 'string'
            ? (body as { message: string }).message
            : exception.message;
      const code =
        typeof body === 'object' &&
        body !== null &&
        'code' in body &&
        typeof (body as { code?: unknown }).code === 'string'
          ? (body as { code: string }).code
          : `HTTP_${statusCode}`;

      return {
        statusCode,
        code,
        message,
        timestamp,
        path,
      };
    }

    if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error('Unknown unhandled exception', String(exception));
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
      timestamp,
      path,
    };
  }

  private resolveDomainStatus(error: DomainException): number {
    for (const [errorType, statusCode] of this.errorMap.entries()) {
      if (error instanceof errorType) {
        return statusCode;
      }
    }
    return HttpStatus.UNPROCESSABLE_ENTITY;
  }
}
