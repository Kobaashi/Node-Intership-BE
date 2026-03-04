import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Reflector } from '@nestjs/core';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Role } from 'src/shared/enum/role.enum';
import { In, Repository } from 'typeorm';
import { COMPANY_ROLES_KEY } from '../decorator/role.decorator';

@Injectable()
export class CompanyRoleGuard implements CanActivate {
  private readonly logger = new Logger(CompanyRoleGuard.name);

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const requiredRoles =
      this.reflector.getAllAndOverride<Role[]>(COMPANY_ROLES_KEY, [
        ctx.getHandler(),
        ctx.getClass(),
      ]) || [];

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;

    const companyName = req.params.name || req.params.companyName || req.params.id;

    if (!companyName) {
      this.logger.error(`Company name not found in request params`);
      throw new ForbiddenException('Company name is required');
    }

    const where: any = {
      company: { name: companyName },
      user: { id: user.id },
    };

    if (requiredRoles.length > 0) {
      where.role = In(requiredRoles);
    }

    const companyUser = await this.companyUserRepo.findOne({
      where,
      relations: ['company'],
    });

    if (!companyUser) {
      this.logger.error(`User ${user.id} has no access to company ${companyName}`);
      throw new ForbiddenException(`No access to company ${companyName}`);
    }

    return true;
  }
}
