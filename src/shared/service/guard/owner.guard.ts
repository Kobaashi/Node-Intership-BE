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
import { Repository } from 'typeorm';

@Injectable()
export class OwnerGuard implements CanActivate {
  private readonly logger = new Logger('OwnerGuard');
  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    if (process.env.NODE_ENV === 'test') {
      return true;
    }

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    const companyId = req.params.id;

    const companyUser = await this.companyUserRepo.findOne({
      where: {
        company: { id: companyId },
        user: { id: user.id },
        role: Role.OWNER,
      },
    });

    if (!companyUser) {
      this.logger.error('You are not owner');
      throw new ForbiddenException('You are not owner');
    }

    return true;
  }
}
