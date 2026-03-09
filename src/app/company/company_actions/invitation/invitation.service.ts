import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { UserService } from 'src/app/user/user.service';
import { CompanyService } from 'src/app/company/company.service';
import { Status } from 'src/shared/enum/status.enum';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { Company } from 'src/db/entity/company.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { use } from 'passport';
import { PaginationResult } from 'src/shared/interface/pagination.interface';

@Injectable()
export class InvitationService {
  private readonly logger = new Logger('InvitationService');

  constructor(
    @InjectRepository(CompanyInvitation)
    private readonly companyInvitationRepo: Repository<CompanyInvitation>,
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
    private readonly userService: UserService,
    private readonly companyService: CompanyService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async getCompanyInvitation(
    ownerId: string,
    page = 1,
    limit = 10,
  ): Promise<PaginationResult<CompanyInvitation>> {
    const ownCompany = await this.companyRepo.find({
      where: { owner: { id: ownerId } },
    });

    if (ownCompany.length === 0) {
      this.logger.error('You don’t have any company');
      throw new NotFoundException('You don’t have any company');
    }

    const [invitations, total] = await this.companyInvitationRepo.findAndCount({
      relations: ['company', 'user'],
      where: {
        company: {
          owner: { id: ownerId },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    if (invitations.length === 0) {
      this.logger.error('Your company has not sent any invitations');
      throw new NotFoundException('Your company has not sent any invitations');
    }

    return {
      data: invitations,
      total,
      page,
      limit,
    };
  }

  async sendInvitation(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    this.logger.log(`Sending invitation to ${sendDto.userEmail} for ${sendDto.companyName}`);

    const user = await this.userService.getUserByEmail(sendDto.userEmail);
    if (!user) throw new NotFoundException('User does not exist');

    const company = await this.companyService.getCompanyByName(userId, sendDto.companyName);
    if (!company) throw new NotFoundException('Company does not exist');

    const existing = await this.companyInvitationRepo.findOne({
      where: {
        user: { id: user.id },
        company: { id: company.id },
        status: Status.PENDING,
      },
    });

    if (existing) throw new ConflictException('Invitation already sent');

    const invitation = this.companyInvitationRepo.create({
      company,
      user,
      message: `Invitation to company ${company.name}`,
      status: Status.PENDING,
    });

    const saved = await this.companyInvitationRepo.save(invitation);

    this.eventEmitter.emit('company.send.invitation', {
      userId: saved.user.id,
      initiatorId: saved.company.owner.id,
      referenceId: saved.id,
      companyName: saved.company.name,
      text: `Company "${saved.company.name}" invite you.`,
    });

    return {
      userId: saved.user.id,
      userEmail: saved.user.email,
      companyName: saved.company.name,
      status: saved.status,
    };
  }

  async cancelledInvitation(ownerId: string, sendDto: SendDto): Promise<ActionResponseDto> {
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

    if (existing.company.owner.id !== ownerId) {
      this.logger.error('You are not the owner and cannot cancel this invitation');
      throw new ConflictException('You are not the owner and cannot cancel this invitation');
    }

    existing.status = Status.CANCELED;
    const updated = await this.companyInvitationRepo.save(existing);

    this.eventEmitter.emit('company.cancel.invitation', {
      userId: updated.user.id,
      initiatorId: ownerId,
      referenceId: updated.id,
      companyName: updated.company.name,
      text: `Your invitation to company "${updated.company.name}" was cancelled.`,
    });

    this.logger.log(
      `Invitation to ${sendDto.userEmail} for company ${sendDto.companyName} cancelled by owner ${ownerId}`,
    );
    return {
      userId: updated.user.id,
      userEmail: updated.user.email,
      companyName: updated.company.name,
      status: updated.status,
    };
  }
}
