// shared/filters/all_exepction.filter.ts
import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExepctionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    // 🚨 CRITICAL: Log the actual error details
    console.error('═══════════════════════════════════════');
    console.error('🚨 [AllExceptionFilter] CAUGHT EXCEPTION');
    console.error('═══════════════════════════════════════');
    console.error('Path:', request?.url);
    console.error('Method:', request?.method);
    console.error('Error Name:', exception?.constructor?.name);
    console.error('Error Message:', (exception as Error)?.message);
    console.error('Stack Trace:', (exception as Error)?.stack);
    console.error('Full Exception:', exception);
    console.error('═══════════════════════════════════════');

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const responseBody = {
      status_code: status,
      result: 'error',
      detail: exception instanceof HttpException ? exception.getResponse() : null,
      message: exception instanceof HttpException ? exception.message : 'Internal server error',
    };

    response.status(status).json(responseBody);
  }
}
