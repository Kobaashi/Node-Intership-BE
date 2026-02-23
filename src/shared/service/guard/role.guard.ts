import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { Role } from 'src/shared/enum/role.enum';
import { In, Repository } from 'typeorm';

@Injectable()
export class RoleGuard implements CanActivate {
  private readonly logger = new Logger('AdminGuard');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    const companyId = req.params.id;

    const companyUser = await this.companyUserRepo.findOne({
      where: {
        company: { id: companyId },
        user: { id: user.id },
        role: In([Role.OWNER, Role.ADMIN]),
      },
      relations: ['company', 'user'],
    });

    if (!companyUser) {
      this.logger.error(`User ${user.id} is not an admin of company ${companyId}`);
      throw new ForbiddenException('You are not admin of this company');
    }

    return true;
  }
}
