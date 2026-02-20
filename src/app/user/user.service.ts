import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { User } from 'src/db/entity/user.entity';
import { DeepPartial, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { CreateUserDto } from 'src/shared/dto/user/create_user.dto';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import * as express from 'express';
import * as jwt from 'jsonwebtoken';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { randomBytes } from 'crypto';
import { UpdateUserDto } from 'src/shared/dto/user/update.dto';
import { isUUID } from 'class-validator';

@Injectable()
export class UserService {
  private readonly logger = new Logger('User');
  private static readonly BCRYPT_SALT_ROUNDS = 10;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly paginationService: PaginationService,
  ) {}

  async getUsers(page = 1, limit = 5): Promise<PaginationResult<User>> {
    this.logger.log(`Fetching users from database: page ${page}, limit ${limit}`);

    try {
      return this.paginationService.paginate(this.userRepository, page, limit);
    } catch (error) {
      this.logger.error(`Error fetching users: ${error.message}`);
      throw new BadRequestException('Cannot fetch users');
    }
  }

  async getUserByIdOrAuth0Id(identifier: string): Promise<User | null> {
    try {
      this.logger.log(`Fetching user with id: ${identifier}`);
      let user: User | null = null;

      if (isUUID(identifier)) {
        user = await this.userRepository.findOne({
          where: { id: identifier },
          select: ['id', 'firstName', 'secondName', 'email', 'auth0Id'],
        });
      } else {
        user = await this.userRepository.findOne({
          where: { auth0Id: identifier },
          select: ['id', 'firstName', 'secondName', 'email', 'auth0Id'],
        });
      }

      return user;
    } catch (error) {
      this.logger.error(`Error fetching user by id ${identifier}: ${error.message}`);
      throw new BadRequestException('Cannot fetch user by id');
    }
  }

  async getUserByEmail(email: string): Promise<User | null> {
    try {
      this.logger.log(`Fetching user with email: ${email}`);
      return this.userRepository.findOne({ where: { email } });
    } catch (error) {
      this.logger.error(`Error fetching user by email ${email}: ${error.message}`);
      throw new BadRequestException('Cannot fetch user by email');
    }
  }

  async createUser(createUserDto: CreateUserDto): Promise<UserResponse> {
    const passwordHash = await bcrypt.hash(createUserDto.password, UserService.BCRYPT_SALT_ROUNDS);

    const existingEmail = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingEmail) {
      this.logger.warn(`Trying sign up with existing email: ${createUserDto.email}`);

      throw new BadRequestException('Email alredy in use');
    }

    const newUser: DeepPartial<User> = this.userRepository.create({
      firstName: createUserDto.firstName,
      secondName: createUserDto.secondName,
      email: createUserDto.email,
      passwordHash,
      createdAt: new Date(),
      updatedAt: null,
      deletedAt: null,
    });

    try {
      const savedUser = await this.userRepository.save(newUser);

      this.logger.log(`User successfully created: id=${savedUser.id}, email=${savedUser.email}`);

      return savedUser;
    } catch (error) {
      this.logger.error(`Something went wrong: ${error}`);
      throw new BadRequestException('Cannot create user');
    }
  }

  async createUserFromAuth0(profile: Auth0Profile): Promise<UserResponse> {
    const randomPassword = randomBytes(16).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, UserService.BCRYPT_SALT_ROUNDS);

    const user = this.userRepository.create({
      auth0Id: profile.sub,
      firstName: profile.given_name || 'Test',
      secondName: profile.family_name || 'Test',
      email: profile.email,
      passwordHash,
    });

    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      firstName: savedUser.firstName,
      secondName: savedUser.secondName,
      email: savedUser.email,
      createdAt: savedUser.createdAt,
      updatedAt: savedUser.updatedAt,
      deletedAt: savedUser.deletedAt,
    };
  }

  async updateMe(id: string, updateData: UpdateUserDto): Promise<User> {
    try {
      const user = await this.getUserByIdOrAuth0Id(id);
      if (!user) {
        this.logger.warn(`User with id ${id} not found for update`);
        throw new NotFoundException(`User with id ${id} not found for update`);
      }
      user.firstName = updateData.firstName ?? user.firstName;
      user.secondName = updateData.secondName ?? user.secondName;
      if (updateData.password) {
        user.passwordHash = await bcrypt.hash(updateData.password, 10);
      }
      user.updatedAt = new Date();
      const updatedUser = await this.userRepository.save(user);
      this.logger.log(`User with id ${id} successfully updated`);
      return updatedUser;
    } catch (error) {
      this.logger.error(`Error updating user with id ${id}: ${error.message}`);
      throw new BadRequestException('Cannot update user');
    }
  }

  async deleteMe(id: string): Promise<boolean> {
    try {
      const result = await this.userRepository.softDelete(id);

      if (result.affected === 0) {
        this.logger.warn(`User with id ${id} not found for deletion`);
        return false;
      }

      this.logger.log(`User with id ${id} soft deleted`);
      return true;
    } catch (error) {
      this.logger.error(`Error deleting user with id ${id}: ${error.message}`);
      throw new BadRequestException('Cannot delete user');
    }
  }
}
