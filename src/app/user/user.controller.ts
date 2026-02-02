import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { UserService } from './user.service';
import { User } from 'src/db/entity/user.entity';
import { GeneralResponse } from 'src/shared/dto/common/general_response.dto';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { UserDto } from 'src/shared/dto/user/user.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  async getAllUsers(): Promise<GeneralResponse<{ user: UserResponse[] }>> {
    const users = await this.userService.getAllUsers();

    return {
      status_code: HttpStatus.OK,
      detail: {
        user: users.map((user: User) => ({
          id: user.id,
          firstName: user.firstName,
          secondName: user.secondName,
          email: user.email,
          password: '********',
          createdAt: user.createdAt || new Date(),
          updateAt: user.updateAt || null,
          deletedAt: user.deletedAt || null,
        })),
      },
      result: 'working',
      message: 'Successfully fetched all users',
    };
  }

  @Get('/pagination')
  async getAllPaginationUsers(
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 5,
  ) {
    return {
      users: await this.userService.getAllPaginationUsers(page, limit),
      message: 'Successfully fetched paginated users',
    };
  }

  @Get('/:id')
  async getUserById(@Param('id') id: string): Promise<GeneralResponse<{ user: UserResponse }>> {
    const user = await this.userService.getUserById(id);

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return {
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
      message: `Successfully fetched user with id ${id}`,
    };
  }

  @Post('/create')
  async createUser(@Body() userDto: UserDto): Promise<GeneralResponse<{ user: UserResponse }>> {
    const savedUser = await this.userService.createUser(userDto);

    return {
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
      message: 'User successfully created',
    };
  }

  @Put('/update/:id')
  async editUserById(
    @Param('id') id: string,
    @Body() updateData: Partial<UserDto>,
  ): Promise<GeneralResponse<{ user: UserResponse }>> {
    const updatedUser = await this.userService.editUserById(id, updateData);

    if (!updatedUser) {
      throw new NotFoundException(`User with id ${id} not found for update`);
    }

    return {
      status_code: HttpStatus.OK,
      detail: {
        user: {
          id: updatedUser.id,
          firstName: updatedUser.firstName,
          secondName: updatedUser.secondName,
          email: updatedUser.email,
          createdAt: updatedUser.createdAt,
          updateAt: updatedUser.updateAt,
          deletedAt: updatedUser.deletedAt || null,
        },
      },
      result: 'working',
      message: `User with id ${id} successfully updated`,
    };
  }

  @Delete('/delete/:id')
  async deleteUserById(@Param('id') id: string): Promise<{ status_code: number; result: string }> {
    const isDeleted = await this.userService.deleteUserById(id);
    return {
      status_code: isDeleted ? HttpStatus.OK : HttpStatus.NOT_FOUND,
      result: isDeleted ? 'deleted' : 'not found',
    };
  }
}
