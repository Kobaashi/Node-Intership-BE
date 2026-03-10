import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { UserRequest } from 'src/db/entity/request.entity';
import { ActionResponseDto } from 'src/shared/dto/invitation/invitation_response.dto';
import { SendDto } from 'src/shared/dto/invitation/send_invatation.dto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Status } from 'src/shared/enum/status.enum';
import { User } from 'src/db/entity/user.entity';
import { Company } from 'src/db/entity/company.entity';
import { CompanyUserService } from '../company_user/company_user.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import { RequestDeleteMemberDto } from 'src/shared/dto/request/request_response.dto';

@Injectable()
export class RequestService {
  private readonly logger = new Logger('company-request');

  constructor(
    @InjectRepository(UserRequest)
    private readonly userRequestRepo: Repository<UserRequest>,
    @InjectRepository(CompanyUser)
    private readonly companyUserRepo: Repository<CompanyUser>,
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
    private readonly companyUserService: CompanyUserService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async getCompanyRequest(
    ownerId: string,
    page = 1,
    limit = 10,
  ): Promise<PaginationResult<UserRequest>> {
    const ownCompany = await this.companyRepo.find({ where: { owner: { id: ownerId } } });

    if (ownCompany.length === 0) {
      this.logger.error('You don’t have any company');
      throw new NotFoundException('You don’t have any company');
    }

    const [requests, total] = await this.userRequestRepo.findAndCount({
      relations: ['company', 'user'],
      where: { company: { owner: { id: ownerId } } },
      skip: (page - 1) * limit,
      take: limit,
    });

    if (requests.length === 0) {
      this.logger.error('Your company has not sent any invitations');
      throw new NotFoundException('Your company has not sent any invitations');
    }

    return { data: requests, total, page, limit };
  }

  async acceptedRequest(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    const company = await this.companyRepo.findOne({
      where: { name: sendDto.companyName },
      relations: ['owner'],
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (userId !== company.owner.id) {
      throw new ForbiddenException('Only company owner can accept this request');
    }

    const existing = await this.userRequestRepo.findOne({
      where: {
        user: { email: sendDto.userEmail },
        company: { name: sendDto.companyName },
        status: Status.PENDING,
      },
      relations: ['company', 'user'],
    });

    if (!existing) {
      throw new NotFoundException('No pending invitation found for this user and company');
    }

    existing.status = Status.ACCEPTED;
    const updatedRequest = await this.userRequestRepo.save(existing);

    this.eventEmitter.emit('company.accept.request', {
      userId: updatedRequest.user.id,
      initiatorId: updatedRequest.company.owner.id,
      referenceId: updatedRequest.id,
      companyName: updatedRequest.company.name,
      text: `Company ${updatedRequest.company.name} accept your request`,
    });

    const newMember = await this.companyUserService.createCompanyUser(
      existing.user.id,
      sendDto.companyName,
    );

    return {
      userId: existing.user.id,
      request: updatedRequest,
      userEmail: newMember.user.email,
      companyName: updatedRequest.company.name,
      status: updatedRequest.status,
      newMemberEmail: newMember.user.email,
      newMemberRole: newMember.role,
    };
  }

  async declinedRequest(userId: string, sendDto: SendDto): Promise<ActionResponseDto> {
    const company = await this.companyRepo.findOne({
      where: { name: sendDto.companyName },
      relations: ['owner'],
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (userId !== company.owner.id) {
      throw new ForbiddenException('Only company owner can accept this request');
    }

    const existing = await this.userRequestRepo.findOne({
      where: {
        user: { email: sendDto.userEmail },
        company: { name: sendDto.companyName },
        status: Status.PENDING,
      },
      relations: ['company', 'user'],
    });

    if (!existing) {
      throw new NotFoundException('No pending invitation found for this user and company');
    }

    existing.status = Status.DECLINED;
    const updatedRequest = await this.userRequestRepo.save(existing);

    this.eventEmitter.emit('company.decline.request', {
      userId: updatedRequest.user.id,
      initiatorId: updatedRequest.company.owner.id,
      referenceId: updatedRequest.id,
      companyName: updatedRequest.company.name,
      text: `Company ${updatedRequest.company.name} decline your request`,
    });

    return {
      userId: existing.user.id,
      userEmail: sendDto.userEmail,
      companyName: updatedRequest.company.name,
      status: updatedRequest.status,
    };
  }

  async deleteUserFromCompany(ownerId: string, sendDto: SendDto): Promise<RequestDeleteMemberDto> {
    const company = await this.companyRepo.findOne({
      relations: ['owner'],
      where: {
        owner: { id: ownerId },
        name: sendDto.companyName,
      },
    });

    if (!company) {
      this.logger.error('You don’t have any company with this name');
      throw new NotFoundException('You don’t have any company with this name');
    }

    const companyUser = await this.companyUserRepo.findOne({
      relations: ['user', 'company'],
      where: {
        company: { id: company.id },
        user: { email: sendDto.userEmail },
      },
    });

    if (!companyUser) {
      this.logger.error('User not found in this company');
      throw new NotFoundException('User not found in this company');
    }

    if (!companyUser.id) {
      this.logger.error('Invalid companyUser entity');
      throw new InternalServerErrorException('Invalid entity');
    }

    await this.companyUserRepo.softDelete(companyUser.id);

    this.eventEmitter.emit('fire.user', {
      userId: companyUser.user.id,
      initiatorId: company.owner.id,
      referenceId: company.id,
      companyName: company.name,
      text: `You fire from company ${company.name}`,
    });

    this.logger.log(`User ${sendDto.userEmail} removed from company ${sendDto.companyName}`);

    return {
      user: companyUser.user,
      company: companyUser.company,
      message: 'User removed successfully by owner',
    };
  }
}
