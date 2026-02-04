import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        const { message, ...rest } = data;

        return {
          status_code: context.switchToHttp().getResponse().statusCode,
          detail: rest,
          result: 'working',
          message: message || 'success',
        };
      }),
    );
  }
}
