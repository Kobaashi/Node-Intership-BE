import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { CreateUserDto } from 'src/shared/dto/user/create_user.dto';
import { ResponsesService } from 'src/shared/service/responses/responses.service';
import { ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Jwt_Auth0Guard } from 'src/shared/service/guard/auth/jwt_auth0guard';
import { UpdateUserDto } from 'src/shared/dto/user/update.dto';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';
import { Pagination } from 'src/shared/service/decorator/parination.decorator';
import type { QueryPagination } from 'src/shared/interface/pagination.interface';
import type { Response } from 'express';

@ApiTags('User')
@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly responseService: ResponsesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all users with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAllPaginationUsers(@Pagination() pagination: QueryPagination): Promise<{
    users: { data: UserResponse[]; total: number; page: number; limit: number };
    message: string;
  }> {
    const users = await this.userService.getUsers(pagination.page, pagination.limit);

    return {
      users: users,
      message: 'Fetched all users successfully with pagination',
    };
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Successfully fetched user by ID.', type: UserResponse })
  async getUserById(@Param('id') id: string): Promise<{ users: UserResponse[]; message: string }> {
    const user = await this.userService.getUserByIdOrAuth0Id(id);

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
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'User created', type: UserResponse })
  async createUser(
    @Body() userDto: CreateUserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ users: UserResponse[]; message: string }> {
    const savedUser = await this.userService.createUser(userDto, res);

    return {
      users: [savedUser],
      message: 'Create user successfully',
    };
  }

  @UseGuards(Jwt_Auth0Guard)
  @Put('/update/me')
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'User updated', type: UserResponse })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateMe(
    @Body() updateData: UpdateUserDto,
    @CurrentUser() user: UserFromJwt,
  ): Promise<{ users: UserResponse[]; message: string }> {
    const updatedUser = await this.userService.updateMe(user.id, updateData);

    return {
      users: [updatedUser],
      message: 'Update user successfully',
    };
  }

  @UseGuards(Jwt_Auth0Guard)
  @Delete('/delete/me')
  @ApiOperation({ summary: 'Delete user by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({
    status: 200,
    description: 'User deleted',
    schema: {
      example: { status_code: 200, result: 'working', message: 'Delete user successfully' },
    },
  })
  async deleteMe(
    @CurrentUser() user: UserFromJwt,
  ): Promise<{ status_code: number; result: string; message: string }> {
    const isDeleted = await this.userService.deleteMe(user.id);
    return this.responseService.responseForDelete(
      HttpStatus.OK,
      'working',
      'Delete user successfully',
      isDeleted,
      user.id,
    );
  }
}
