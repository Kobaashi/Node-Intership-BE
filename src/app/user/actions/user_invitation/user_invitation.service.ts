import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { Status } from 'src/shared/enum/status.enum';
import { Role } from 'src/shared/enum/role.enum';
import { Repository } from 'typeorm';
import { CompanyUserService } from 'src/app/company/company_actions/company_user/company_user.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';

@Injectable()
export class UserInvitationService {
  private readonly logger = new Logger('user-invitation');

  constructor(
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    @InjectRepository(CompanyInvitation)
    private readonly companyInvitationRepo: Repository<CompanyInvitation>,
    private readonly companyUserService: CompanyUserService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async getUserInvitation(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<PaginationResult<CompanyInvitation>> {
    const [invitations, total] = await this.companyInvitationRepo.findAndCount({
      relations: ['company', 'company.owner', 'user'],
      where: { user: { id: userId }, status: Status.PENDING },
      skip: (page - 1) * limit,
      take: limit,
    });

    const filtered = invitations.filter((inv) => inv.company.owner.id !== userId);

    if (filtered.length === 0) {
      this.logger.error('You don’t have any invitation');
      throw new NotFoundException('You don’t have any invitation');
    }

    return { data: filtered, total, page, limit };
  }

  async acceptedInvitation(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    const existing = await this.companyInvitationRepo.findOne({
      where: {
        user: { email: sendDto.userEmail },
        company: { name: sendDto.companyName },
        status: Status.PENDING,
      },
      relations: ['company', 'company.owner', 'user'],
    });

    if (!existing) {
      this.logger.error('No pending invitation found for this user and company');
      throw new NotFoundException('No pending invitation found for this user and company');
    }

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

    existing.status = Status.ACCEPTED;
    const updatedInvitation = await this.companyInvitationRepo.save(existing);

    this.eventEmitter.emit('user.accept.invitation', {
      userId: updatedInvitation.user.id,
      initiatorId: updatedInvitation.company.owner.id,
      referenceId: updatedInvitation.id,
      companyName: updatedInvitation.company.name,
      userFirstName: updatedInvitation.user.firstName,
      userSecondName: updatedInvitation.user.secondName,
      text: `User ${updatedInvitation.user.firstName} ${updatedInvitation.user.secondName} accept invite to your company "${updatedInvitation.company.name}"`,
    });

    const newMember = await this.companyUserService.createCompanyUser(userId, sendDto.companyName);

    this.logger.log(
      `Invitation to ${sendDto.userEmail} for company ${sendDto.companyName} accepted by user ${userId}`,
    );

    return {
      userId: newMember.user.id,
      invitation: updatedInvitation,
      newMember: newMember.user,
      userEmail: newMember.user.email,
      companyName: updatedInvitation.company.name,
      status: updatedInvitation.status,
    };
  }

  async declinedInvitation(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    const existing = await this.companyInvitationRepo.findOne({
      where: {
        user: { email: sendDto.userEmail },
        company: { name: sendDto.companyName },
        status: Status.PENDING,
      },
      relations: ['company', 'company.owner', 'user'],
    });

    if (!existing) {
      this.logger.error('No pending invitation found for this user and company');
      throw new NotFoundException('No pending invitation found for this user and company');
    }

    existing.status = Status.DECLINED;
    const updated = await this.companyInvitationRepo.save(existing);

    this.eventEmitter.emit('user.decline.invitation', {
      userId: updated.user.id,
      initiatorId: updated.company.owner.id,
      referenceId: updated.id,
      companyName: updated.company.name,
      userFirstName: updated.user.firstName,
      userSecondName: updated.user.secondName,
      text: `User ${updated.user.firstName} ${updated.user.secondName} decline invite to your company "${updated.company.name}"`,
    });

    this.logger.log(
      `Invitation to ${sendDto.userEmail} for company ${sendDto.companyName} cancelled by user ${userId}`,
    );
    return {
      invitation: updated,
      userId: updated.user.id,
      userEmail: updated.user.email,
      companyName: updated.company.name,
      status: updated.status,
    };
  }
}
