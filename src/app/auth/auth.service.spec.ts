import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { AuthController } from './auth.controller';
import { verify } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';

const mockRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  softDelete: jest.fn(),
};

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
  verify: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;

  const mockUserService = {
    getUserByEmail: jest.fn(),
    createUserFromAuth0: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(UserSession), useValue: mockRepo },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('login', () => {
  let service: AuthService;
  let mockUserService: any;
  let mockUserSessionRepo: any;

  const mockRes = { cookie: jest.fn() };

  beforeEach(async () => {
    mockUserService = {
      getUserByEmail: jest.fn(),
      createUserFromAuth0: jest.fn(),
    };

    mockUserSessionRepo = {
      update: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: mockUserService },
        { provide: getRepositoryToken(UserSession), useValue: mockUserSessionRepo },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should login user via email/password', async () => {
    const loginDto = { email: 'john.doe@example.com', password: 'password123' };
    const mockUser = {
      id: '1',
      firstName: 'John',
      secondName: 'Doe',
      email: loginDto.email,
      passwordHash: await bcrypt.hash(loginDto.password, 10),
      createdAt: new Date(),
      updateAt: new Date(),
      deletedAt: null,
    };

    mockUserService.getUserByEmail.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (jwt.sign as jest.Mock).mockReturnValue('access-token');

    const result = await service.login(loginDto, mockRes as any);

    expect(result.email).toBe(mockUser.email);
    expect(result.message).toBe('Login successful');
    expect(mockRes.cookie).toHaveBeenCalledWith('accessToken', 'access-token', expect.any(Object));
  });

  it('should login user via Auth0 when already exists (created by guard)', async () => {
    const loginDto = undefined;
    const auth0User = {
      sub: 'auth0|456',
      email: 'existing.user@example.com',
      given_name: 'Existing',
      family_name: 'User',
    };

    const existingUser = {
      id: '3',
      firstName: 'Existing',
      secondName: 'User',
      email: auth0User.email,
      passwordHash: 'hashed-password',
      createdAt: new Date(),
      updateAt: new Date(),
      deletedAt: null,
    };

    mockUserService.getUserByEmail.mockResolvedValue(existingUser);

    (jwt.sign as jest.Mock).mockReturnValue('access-token');

    const result = await service.login(loginDto, mockRes as any, auth0User as any);

    expect(mockUserService.createUserFromAuth0).not.toHaveBeenCalled();
    expect(result.email).toBe(existingUser.email);
    expect(result.message).toBe('Login successful');
    expect(mockRes.cookie).toHaveBeenCalledWith('accessToken', 'access-token', expect.any(Object));
  });

  it('should throw UnauthorizedException if credentials invalid', async () => {
    const loginDto = { email: 'wrong@example.com', password: 'wrongpass' };
    mockUserService.getUserByEmail.mockResolvedValue(null);

    await expect(service.login(loginDto, mockRes as any)).rejects.toThrow(UnauthorizedException);
  });
});

describe('refresh', () => {
  let service: AuthService;
  let controller: AuthController;

  const mockUser = {
    id: '1',
    email: 'john.doe@example.com',
  };

  const mockSession = {
    user: mockUser,
    refreshTokenHash: '',
    expiresAt: new Date(Date.now() + 1000 * 60 * 60),
    revoked: false,
  };

  const mockUserSessionRepository = {
    find: jest.fn(),
    save: jest.fn(),
  };

  const mockUserService = {
    getUserByEmail: jest.fn(),
    createUserFromAuth0: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: getRepositoryToken(UserSession), useValue: mockRepo },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    mockRepo.find.mockReset();
    mockRepo.save.mockReset();
    (bcrypt.compare as jest.Mock).mockReset();
    (bcrypt.hash as jest.Mock).mockReset();
    (jwt.sign as jest.Mock).mockReset();
  });

  it('should define service', () => {
    expect(service).toBeDefined();
  });

  it('should successfully refresh tokens', async () => {
    const mockRefreshToken = 'valid-refresh-token';
    const BCRYPT_SALT_ROUNDS = 10;

    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');

    (jwt.sign as jest.Mock).mockReturnValue('access-token');
    jest.spyOn(jwt, 'verify').mockImplementation(() => ({ email: mockUser.email }));

    jest.spyOn(jwt, 'verify').mockImplementation(() => ({
      user: { id: mockUser.id, email: mockUser.email },
    }));

    mockUserService.getUserByEmail.mockResolvedValue(mockUser);

    mockSession.refreshTokenHash = await bcrypt.hash(mockRefreshToken, BCRYPT_SALT_ROUNDS);
    mockRepo.find.mockResolvedValue([mockSession]);
    mockRepo.save.mockResolvedValue(mockSession);

    const mockRes: any = {
      cookie: jest.fn(),
    };

    const mockReq: any = {
      cookies: { refreshToken: mockRefreshToken },
    };

    const result = await service.refresh(mockReq, mockRes);
    expect(result).toEqual({ message: 'Token refreshed successfully' });
    expect(mockRes.cookie).toHaveBeenCalledTimes(2);
    expect(mockRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        refreshTokenHash: 'new-hash',
      }),
    );
  });
});
