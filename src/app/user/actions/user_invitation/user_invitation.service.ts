import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUserService } from 'src/app/company/company_actions/company_user/company_user.service';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { SendInvitationDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { InvatationStatus } from 'src/shared/enum/invitation.enum';
import { Role } from 'src/shared/enum/role.enum';
import { Repository } from 'typeorm';

@Injectable()
export class UserInvitationService {
  private readonly logger = new Logger('user-invitation');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    @InjectRepository(CompanyInvitation)
    private readonly companyInvitationRepo: Repository<CompanyInvitation>,
    private readonly companyUserService: CompanyUserService,
  ) {}

  async getUserInvitation(userId: string) {
    const invitations = await this.companyInvitationRepo.find({
      relations: ['company', 'company.owner', 'user'],
      where: { user: { id: userId }, status: InvatationStatus.PENDING },
    });

    if (invitations.length === 0) {
      this.logger.error('You don’t have any invitation');
      throw new NotFoundException('You don’t have any invitation');
    }

    return invitations.filter((inv) => inv.company.owner.id !== userId);
  }

  async acceptedInvitation(userId: string, sendDto: SendInvitationDto) {
    // 1. Знайти існуюче запрошення
    const existing = await this.companyInvitationRepo.findOne({
      where: {
        user: { email: sendDto.userEmail },
        company: { name: sendDto.companyName },
        status: InvatationStatus.PENDING,
      },
      relations: ['company', 'company.owner', 'user'],
    });

    if (!existing) {
      this.logger.error('No pending invitation found for this user and company');
      throw new NotFoundException('No pending invitation found for this user and company');
    }

    // 2. Перевіряємо, що користувач є отримувачем запрошення
    if (existing.user.id !== userId) {
      this.logger.error('This invitation is not for the current user');
      throw new ForbiddenException('You cannot accept someone else’s invitation');
    }

    const ownerInOtherCompany = await this.companyUserRepo.findOne({
      where: {
        user: { id: userId },
        role: Role.OWNER,
      },
    });

    if (ownerInOtherCompany && ownerInOtherCompany.company.id !== existing.company.id) {
      this.logger.error('You are already an OWNER in another company');
      throw new ConflictException(
        'You cannot become MEMBER because you are already OWNER elsewhere',
      );
    }

    // 4. Приймаємо запрошення
    existing.status = InvatationStatus.ACCEPTED;
    const updatedInvitation = await this.companyInvitationRepo.save(existing);

    // 5. Додаємо користувача до компанії як MEMBER
    const newMember = await this.companyUserService.createCompanyUser(userId, sendDto.companyName);

    this.logger.log(
      `Invitation to ${sendDto.userEmail} for company ${sendDto.companyName} accepted by user ${userId}`,
    );

    return {
      invitation: updatedInvitation,
      newMember,
    };
  }
}
