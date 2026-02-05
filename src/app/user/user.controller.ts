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
  Req,
  Res,
} from '@nestjs/common';
import { UserService } from './user.service';
import { User } from 'src/db/entity/user.entity';
import { GeneralResponse } from 'src/shared/dto/common/general_response.dto';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { UserDto } from 'src/shared/dto/user/user.dto';
import { ResponsesService } from 'src/shared/service/responses/responses.service';
import { ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import * as express from 'express';

@ApiTags('User')
@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly responseService: ResponsesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({
    status: 200,
    description: 'Successfully fetched all users.',
    type: [UserResponse],
  })
  async getAllUsers(): Promise<{ users: UserResponse[]; message: string }> {
    const users = await this.userService.getAllUsers();

    return {
      users,
      message: 'Fetched all users successfully',
    };
  }

  @Get('/pagination')
  @ApiOperation({ summary: 'Get all users with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAllPaginationUsers(
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 5,
  ): Promise<{
    users: { data: UserResponse[]; total: number; page: number; limit: number };
    message: string;
  }> {
    const users = await this.userService.getAllPaginationUsers(page, limit);

    return {
      users: users,
      message: 'Fetched all users successfully with pagination',
    };
  }

  @Get('me')
  async getUserByJwt(@Req() req: express.Request) {
    const user = await this.userService.getUserByJwt(req);

    if (!user) {
      throw new NotFoundException(`AccessToken dont provided or invalid`);
    }

    return {
      user,
      message: 'Successfully fetch user by jwt',
    };
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Successfully fetched user by ID.', type: UserResponse })
  async getUserById(@Param('id') id: string): Promise<{ users: UserResponse[]; message: string }> {
    const user = await this.userService.getUserById(id);

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return {
      users: [user],
      message: 'Fetched user successfully',
    };
  }

  @Post('/create')
  @ApiOperation({ summary: 'Create a new user' })
  @ApiBody({ type: UserDto })
  @ApiResponse({ status: 201, description: 'User created', type: UserResponse })
  async createUser(@Body() userDto: UserDto): Promise<{ users: UserResponse[]; message: string }> {
    const savedUser = await this.userService.createUser(userDto);

    return {
      users: [savedUser],
      message: 'Create user successfully',
    };
  }

  @Put('/update/:id')
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UserDto })
  @ApiResponse({ status: 200, description: 'User updated', type: UserResponse })
  @ApiResponse({ status: 404, description: 'User not found' })
  async editUserById(
    @Param('id') id: string,
    @Body() updateData: Partial<UserDto>,
  ): Promise<{ users: UserResponse[]; message: string }> {
    const updatedUser = await this.userService.editUserById(id, updateData);

    if (!updatedUser) {
      throw new NotFoundException(`User with id ${id} not found for update`);
    }

    return {
      users: [updatedUser],
      message: 'Update user successfully',
    };
  }

  @Delete('/delete/:id')
  @ApiOperation({ summary: 'Delete user by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({
    status: 200,
    description: 'User deleted',
    schema: {
      example: { status_code: 200, result: 'working', message: 'Delete user successfully' },
    },
  })
  async deleteUserById(
    @Param('id') id: string,
  ): Promise<{ status_code: number; result: string; message: string }> {
    const isDeleted = await this.userService.deleteUserById(id);
    return this.responseService.responseForDelete(
      HttpStatus.OK,
      'working',
      'Delete user successfully',
      isDeleted,
      id,
    );
  }
}
