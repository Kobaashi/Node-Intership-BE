import { CanActivate, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class Jwt_Auth0Guard extends AuthGuard(['auth0', 'jwt']) {}
