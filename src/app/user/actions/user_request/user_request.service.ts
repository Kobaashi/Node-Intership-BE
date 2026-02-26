import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyService } from 'src/app/company/company.service';
import { UserRequest } from 'src/db/entity/request.entity';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { Status } from 'src/shared/enum/status.enum';
import { Repository } from 'typeorm';
import { UserService } from '../../user.service';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class UserRequestService {
  private readonly logger = new Logger('user-request');

  constructor(
    @InjectRepository(UserRequest)
    private readonly userRequestRepo: Repository<UserRequest>,
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    private readonly userService: UserService,
    private readonly companyService: CompanyService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async getUserRequests(userId: string, page = 1, limit = 10) {
    const [requests, total] = await this.userRequestRepo.findAndCount({
      relations: ['company', 'user'],
      where: { user: { id: userId } },
      skip: (page - 1) * limit,
      take: limit,
    });

    if (requests.length === 0) {
      this.logger.error('You have not sent any invitations');
      throw new NotFoundException('You have not sent any invitations');
    }

    return { data: requests, total, page, limit };
  }

  async sendRequest(currentUser: UserFromJwt, sendDto: SendDto): Promise<ActionResponseDto> {
    this.logger.log(`Sending invitation to ${sendDto.companyName} for ${sendDto.userEmail}`);

    if (!currentUser.email) {
      this.logger.error('You are not logged in');
      throw new UnauthorizedException('You are not logged in');
    }

    const user = await this.userService.getUserByEmail(currentUser.email);
    if (!user) {
      this.logger.error('Such user dont exist');
      throw new UnauthorizedException('Such user dont exist');
    }

    const company = await this.companyService.getCompanyByName(currentUser.id, sendDto.companyName);
    if (!company) throw new NotFoundException('Company does not exist');

    const existing = await this.userRequestRepo.findOne({
      where: {
        user: { id: user.id },
        company: { id: company.id },
        status: Status.PENDING,
      },
    });

    if (existing) throw new ConflictException('Request already sent');

    const invitation = this.userRequestRepo.create({
      company,
      user,
      message: `Invitation to company ${company.name}`,
      status: Status.PENDING,
    });

    const saved = await this.userRequestRepo.save(invitation);

    this.eventEmitter.emit('user.send.request', {
      userId: saved.user.id,
      initiatorId: saved.company.owner.id,
      referenceId: saved.id,
      companyName: saved.company.name,
      userFirstName: saved.user.firstName,
      userSecondName: saved.user.secondName,
      text: `User ${saved.user.firstName} ${saved.user.secondName} send request to your company ${saved.company.name}`,
    });

    return {
      user: user,
      userId: user.id,
      userEmail: saved.user.email,
      companyName: saved.company.name,
      status: saved.status,
    };
  }

  async cancelledRequest(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    if (!userId) {
      this.logger.error('You are not logged in');
      throw new UnauthorizedException('You are not logged in');
    }

    const user = await this.userService.getUserByIdOrAuth0Id(userId);
    if (!user) {
      this.logger.error('Such user dont exist');
      throw new UnauthorizedException('Such user dont exist');
    }

    const existing = await this.userRequestRepo.findOne({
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

    existing.status = Status.CANCELED;
    const updated = await this.userRequestRepo.save(existing);

    this.eventEmitter.emit('user.cancel.request', {
      userId: updated.user.id,
      initiatorId: updated.company.owner.id,
      referenceId: updated.id,
      companyName: updated.company.name,
      userFirstName: updated.user.firstName,
      userSecondName: updated.user.secondName,
      text: `User ${updated.user.firstName} ${updated.user.secondName} cancel request to your company ${updated.company.name}`,
    });

    this.logger.log(
      `Invitation to ${sendDto.companyName} for company ${sendDto.userEmail} cancelled by user ${userId}`,
    );
    return {
      user: user,
      userId: user.id,
      userEmail: updated.user.email,
      companyName: updated.company.name,
      status: updated.status,
    };
  }

  async leaveCompany(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    const companyUser = await this.companyUserRepo.findOne({
      relations: ['company', 'user'],
      where: {
        user: { id: userId },
        company: { name: sendDto.companyName },
      },
    });

    if (!companyUser) {
      this.logger.error('User not found in this company');
      throw new NotFoundException('You are not a member of this company');
    }

    await this.companyUserRepo.softDelete(companyUser.id);

    this.eventEmitter.emit('user.leave', {
      userId: companyUser.user.id,
      initiatorId: companyUser.company.owner.id,
      referenceId: companyUser.company.id,
      companyName: companyUser.company.name,
      userFirstName: companyUser.user.firstName,
      userSecondName: companyUser.user.secondName,
      text: `User leave your company ${companyUser.company.name}`,
    });

    this.logger.log(`User ${companyUser.user.email} left company ${companyUser.company.name}`);
    return {
      user: companyUser.user,
      userId: companyUser.user.id,
      userEmail: companyUser.user.email,
      companyName: companyUser.company.name,
      status: Status.LEFT,
      message: 'You have successfully left the company',
    };
  }
}
