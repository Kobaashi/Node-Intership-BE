import {
  BadRequestException,
  Injectable,
  Logger,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { User } from 'src/db/entity/user.entity';
import { DeepPartial, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { UserDto } from 'src/shared/dto/user/user.dto';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import * as express from 'express';
import * as jwt from 'jsonwebtoken';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { randomBytes } from 'crypto';

@Injectable()
export class UserService {
  private readonly logger = new Logger('User');
  private static readonly BCRYPT_SALT_ROUNDS = 10;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly paginationService: PaginationService,
  ) {}

  async getAllUsers(): Promise<User[]> {
    try {
      this.logger.log('Fetching all users from database');
      return this.userRepository.find();
    } catch (error) {
      this.logger.error(`Error fetching all users: ${error.message}`);
      throw new BadRequestException('Cannot fetch users');
    }
  }

  async getAllPaginationUsers(page = 1, limit = 5): Promise<PaginationResult<User>> {
    return this.paginationService.paginate(this.userRepository, page, limit);
  }

  async getUserById(id: string): Promise<User | null> {
    try {
      this.logger.log(`Fetching user with id: ${id}`);
      return this.userRepository.findOne({ where: { id } });
    } catch (error) {
      this.logger.error(`Error fetching user by id ${id}: ${error.message}`);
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

  async getUserByJwt(@Req() req: express.Request) {
    const accessToken = req.cookies.accessToken;

    if (!accessToken) {
      this.logger.error('AccessToken dont provided');
      throw new UnauthorizedException('No token provided');
    }

    try {
      const payload = jwt.verify(accessToken, process.env.TOKEN_SECRET!) as any;

      const user = await this.getUserByEmail(payload['email']);

      return {
        id: payload['id'],
        email: payload['email'],
        currentUser: user,
      };
    } catch (error) {
      this.logger.error('AccessToken expired or invalid');
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  async createUser(UserDto: UserDto): Promise<UserResponse> {
    const passwordHash = await bcrypt.hash(UserDto.password, UserService.BCRYPT_SALT_ROUNDS);

    const existingEmail = await this.userRepository.findOne({
      where: { email: UserDto.email },
    });

    if (existingEmail) {
      this.logger.warn(`Trying sign up with existing email: ${UserDto.email}`);

      throw new BadRequestException('Email alredy in use');
    }

    const newUser: DeepPartial<User> = this.userRepository.create({
      firstName: UserDto.firstName,
      secondName: UserDto.secondName,
      email: UserDto.email,
      passwordHash,
      createdAt: new Date(),
      updateAt: null,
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

  async createUserFromAuth0(profile: Auth0Profile) {
    const randomPassword = randomBytes(16).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, UserService.BCRYPT_SALT_ROUNDS);

    const user = this.userRepository.create({
      firstName: profile.given_name || 'Test',
      secondName: profile.family_name || 'Test',
      email: profile.email,
      passwordHash,
    });

    return this.userRepository.save(user);
  }

  async editUserById(id: string, updateData: Partial<User>): Promise<User | null> {
    try {
      const user = await this.getUserById(id);
      if (!user) {
        this.logger.warn(`User with id ${id} not found for update`);
        return null;
      }
      user.firstName = updateData.firstName ?? user.firstName;
      user.secondName = updateData.secondName ?? user.secondName;
      user.updateAt = new Date();
      const updatedUser = await this.userRepository.save(user);
      this.logger.log(`User with id ${id} successfully updated`);
      return updatedUser;
    } catch (error) {
      this.logger.error(`Error updating user with id ${id}: ${error.message}`);
      throw new BadRequestException('Cannot update user');
    }
  }

  async deleteUserById(id: string): Promise<boolean> {
    try {
      const user = await this.getUserById(id);
      if (!user) {
        this.logger.warn(`User with id ${id} not found for deletion`);
        return false;
      }
      await this.userRepository.remove(user);
      this.logger.log(`User with id ${id} successfully deleted`);
      return true;
    } catch (error) {
      this.logger.error(`Error deleting user with id ${id}: ${error.message}`);
      throw new BadRequestException('Cannot delete user');
    }
  }
}
