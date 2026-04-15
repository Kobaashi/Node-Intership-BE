import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { User } from 'src/db/entity/user.entity';
import { DeepPartial, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { CreateUserDto } from 'src/shared/dto/user/create_user.dto';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import * as jwt from 'jsonwebtoken';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { randomBytes } from 'crypto';
import { UpdateUserDto } from 'src/shared/dto/user/update.dto';
import { isUUID } from 'class-validator';
import { UserSession } from 'src/db/entity/userSession.entity';
import * as crypto from 'crypto';
import { Response } from 'express';
import * as express from 'express';

@Injectable()
export class UserService {
  private readonly logger = new Logger('User');
  private static readonly BCRYPT_SALT_ROUNDS = 10;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly paginationService: PaginationService,
    @InjectRepository(UserSession)
    private readonly userSessionRepository: Repository<UserSession>,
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
      this.logger.log(`Fetching user with id or auth0Id: ${identifier}`);

      let whereCondition;

      if (isUUID(identifier)) {
        whereCondition = { id: identifier };
      } else {
        whereCondition = { auth0Id: identifier };
      }

      const user = await this.userRepository.findOne({
        where: whereCondition,
        select: ['id', 'firstName', 'secondName', 'email', 'auth0Id', 'companyUsers', 'sessions'],
        relations: ['companyUsers', 'companyUsers.company', 'companyUsers.user'],
      });

      return user;
    } catch (error) {
      this.logger.error(`Error fetching user by identifier ${identifier}`, error.stack);
      throw new BadRequestException('Cannot fetch user');
    }
  }

  async getUserByEmail(email: string): Promise<User | null> {
    console.log(`🔍 getUserByEmail called: ${email}, NODE_ENV: ${process.env.NODE_ENV}`);

    const where: any = { email };
    try {
      this.logger.log(`Fetching user with email: ${email}`);
      const user = await this.userRepository.findOne({ where: { email } });
      console.log('📦 DB Result:', user ? `Found user ${user.id}` : '❌ User NOT FOUND');
      return user;
    } catch (error) {
      this.logger.error(`Error fetching user by email ${email}: ${error.message}`);
      throw new BadRequestException('Cannot fetch user by email');
    }
  }

  async createUser(createUserDto: CreateUserDto, res: Response): Promise<UserResponse> {
    const passwordHash = await bcrypt.hash(createUserDto.password, UserService.BCRYPT_SALT_ROUNDS);

    const existingEmail = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingEmail) {
      this.logger.warn(`Trying sign up with existing email: ${createUserDto.email}`);

      throw new BadRequestException('Email already in use');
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

      const accessToken = this.generateAccessToken(savedUser);
      const refreshToken = await this.generateRefreshToken(savedUser);

      this.setTokensCookies(res, accessToken, refreshToken);

      return savedUser;
    } catch (error) {
      this.logger.error(`Something went wrong: ${error}`);
      throw new BadRequestException('Cannot create user');
    }
  }

  async createUserFromAuth0(profile: Auth0Profile): Promise<User> {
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

    return savedUser;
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

  private generateAccessToken(user: User): string {
    return jwt.sign({ id: user.id, email: user.email }, process.env.TOKEN_SECRET!, {
      expiresIn: '1h',
    });
  }

  private async generateRefreshToken(user: User): Promise<string> {
    const refreshtoken = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = await bcrypt.hash(refreshtoken, UserService.BCRYPT_SALT_ROUNDS);

    await this.userSessionRepository.update({ userId: user.id, revoked: false }, { revoked: true });

    const session = this.userSessionRepository.create({
      userId: user.id,
      refreshTokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      auth0Id: user.auth0Id ?? undefined,
      revoked: false,
    });

    await this.userSessionRepository.save(session);

    return refreshtoken;
  }

  private setTokensCookies(res: express.Response, accessToken: string, refreshToken: string) {
    const isProd = process.env.NODE_ENV === 'production';

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: isProd,
      path: '/',
      maxAge: 60 * 60 * 1000,
      sameSite: 'lax',
    });
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProd,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });
  }
}
