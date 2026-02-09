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
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { User } from 'src/db/entity/user.entity';
import { GeneralResponse } from 'src/shared/dto/common/general_response.dto';
import { UserResponse } from 'src/shared/dto/user/user_response.dto';
import { UserDto } from 'src/shared/dto/user/user.dto';
import { ResponsesService } from 'src/shared/service/responses/responses.service';
import { ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import * as express from 'express';
import { JwtGuard } from 'src/shared/service/guard/auth/jwt.guard';
import { UpdateUserDto } from 'src/shared/dto/user/update.dto';
import { CurrentUser } from 'src/shared/service/decorator/currentUser.decorator';
import type { UserFromJwt } from 'src/shared/interface/userFromJwt.interface';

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
  async getAllPaginationUsers(
    @Query('page', ParseIntPipe) page = 1,
    @Query('limit', ParseIntPipe) limit = 5,
  ): Promise<{
    users: { data: UserResponse[]; total: number; page: number; limit: number };
    message: string;
  }> {
    const users = await this.userService.getUsers(page, limit);

    return {
      users: users,
      message: 'Fetched all users successfully with pagination',
    };
  }

  @UseGuards(JwtGuard)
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

  @UseGuards(JwtGuard)
  @Put('/update/me')
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'User updated', type: UserResponse })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateMe(
    @Body() updateData: UpdateUserDto,
    @Req() req,
  ): Promise<{ users: UserResponse[]; message: string }> {
    const updatedUser = await this.userService.updateMe(req.user.id, updateData);

    return {
      users: [updatedUser],
      message: 'Update user successfully',
    };
  }

  @UseGuards(JwtGuard)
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
