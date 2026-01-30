import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { User } from 'src/db/entity/user.entity';
import { RequestCreateDto } from 'src/shared/dto/user/create/request.dto';
import { DeepPartial, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class UserService {
  private readonly logger = new Logger('User');

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getAllUsers(): Promise<User[]> {
    return this.userRepository.find();
  }

  async getUserById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async createUser(createUserDto: RequestCreateDto): Promise<User> {
    const passwordHash = await bcrypt.hash(createUserDto.password, 10);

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
}
