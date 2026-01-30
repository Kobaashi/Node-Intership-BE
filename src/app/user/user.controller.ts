import { Body, Controller, Get, HttpStatus, NotFoundException, Param, Post } from '@nestjs/common';
import { UserService } from './user.service';
import { RequestCreateDto } from 'src/shared/dto/user/create/request.dto';
import { ResponseCreateDto } from 'src/shared/dto/user/create/response.dto';
import { User } from 'src/db/entity/user.entity';
import { ResponseGetDto } from 'src/shared/dto/user/get/response.dto';
import { ResponseGetOneDto } from 'src/shared/dto/user/getOne/response.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  async getAllUsers(): Promise<ResponseGetDto> {
    const users = await this.userService.getAllUsers();

    const response: ResponseGetDto = {
      status_code: HttpStatus.OK,
      detail: {
        user: users.map((user: User) => ({
          id: user.id,
          firstName: user.firstName,
          secondName: user.secondName,
          email: user.email,
          createdAt: user.createdAt || new Date(),
          updateAt: user.updateAt || null,
          deletedAt: user.deletedAt || null,
        })),
      },
      result: 'working',
    };
    return response;
  }

  @Get('/:id')
  async getUserById(@Param('id') id: string): Promise<ResponseGetOneDto> {
    const user = await this.userService.getUserById(id);

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    const response: ResponseGetOneDto = {
      status_code: HttpStatus.OK,
      detail: {
        user: {
          id: user.id,
          firstName: user.firstName,
          secondName: user.secondName,
          email: user.email,
          createdAt: user.createdAt || new Date(),
          updateAt: user.updateAt || null,
          deletedAt: user.deletedAt || null,
        },
      },
      result: 'working',
    };
    return response;
  }

  @Post('/create')
  async createUser(@Body() userCreateDto: RequestCreateDto): Promise<ResponseCreateDto> {
    const savedUser = await this.userService.createUser(userCreateDto);

    const response: ResponseCreateDto = {
      status_code: HttpStatus.CREATED,
      detail: {
        user: {
          id: savedUser.id,
          firstName: savedUser.firstName,
          secondName: savedUser.secondName,
          email: savedUser.email,
          createdAt: savedUser.createdAt || new Date(),
          updateAt: savedUser.updateAt || null,
          deletedAt: savedUser.deletedAt || null,
        },
      },
      result: 'working',
    };

    return response;
  }
}
