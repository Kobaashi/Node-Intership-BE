import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class Jwt_Auth0Guard extends AuthGuard(['auth0', 'jwt']) implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // ✅ У тестах пропускаємо авторизацію та мокаємо користувача
    if (process.env.NODE_ENV === 'test') {
      const request = context.switchToHttp().getRequest();

      // Мокаємо користувача для тестів (додайте поля, які використовує ваш код)
      if (!request.user) {
        request.user = {
          id: 'test-user-id',
          email: 'test@test.com',
          auth0Id: 'auth0|test123',
          firstName: 'Test',
          lastName: 'User',
          secondName: 'Testovich',
        };
      }
      return true;
    }

    // ✅ Звичайна логіка для production
    const result = (await super.canActivate(context)) as boolean;
    const request = context.switchToHttp().getRequest();
    await super.logIn(request);
    return result;
  }
}
