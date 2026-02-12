import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { UserService } from 'src/app/user/user.service';
import { CompanyService } from 'src/app/company/company.service';
import { InvatationStatus } from 'src/shared/enum/invitation.enum';
import { SendInvitationDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { InvitationResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { Company } from 'src/db/entity/company.entity';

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
  ) {}

  async getCompanyInvitation(ownerId: string) {
    const ownCompany = await this.companyRepo.find({
      where: { owner: { id: ownerId } },
    });

    if (ownCompany.length === 0) {
      this.logger.error('You don’t have any company');
      throw new NotFoundException('You don’t have any company');
    }

    const invitations = await this.companyInvitationRepo.find({
      relations: ['company', 'user'],
      where: {
        company: {
          owner: { id: ownerId },
        },
      },
    });

    if (invitations.length === 0) {
      this.logger.error('Your company has not sent any invitations');
      throw new NotFoundException('Your company has not sent any invitations');
    }

    return invitations;
  }

  async sendInvitation(sendDto: SendInvitationDto): Promise<InvitationResponseDto> {
    this.logger.log(`Sending invitation to ${sendDto.userEmail} for ${sendDto.companyName}`);

    const user = await this.userService.getUserByEmail(sendDto.userEmail);
    if (!user) throw new NotFoundException('User does not exist');

    const company = await this.companyService.getCompanyByName(sendDto.companyName);
    if (!company) throw new NotFoundException('Company does not exist');

    const existing = await this.companyInvitationRepo.findOne({
      where: {
        user: { id: user.id },
        company: { id: company.id },
        status: InvatationStatus.PENDING,
      },
    });

    if (existing) throw new ConflictException('Invitation already sent');

    const invitation = this.companyInvitationRepo.create({
      company,
      user,
      message: `Invitation to company ${company.name}`,
      status: InvatationStatus.PENDING,
    });

    const saved = await this.companyInvitationRepo.save(invitation);

    return {
      userEmail: saved.user.email,
      companyName: saved.company.name,
      status: saved.status,
    };
  }

  async cancelledInvitation(ownerId: string, sendDto: SendInvitationDto) {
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

    if (existing.company.owner.id !== ownerId) {
      this.logger.error('You are not the owner and cannot cancel this invitation');
      throw new ConflictException('You are not the owner and cannot cancel this invitation');
    }

    existing.status = InvatationStatus.CANCELLED;
    const updated = await this.companyInvitationRepo.save(existing);

    this.logger.log(
      `Invitation to ${sendDto.userEmail} for company ${sendDto.companyName} cancelled by owner ${ownerId}`,
    );
    return updated;
  }
}
