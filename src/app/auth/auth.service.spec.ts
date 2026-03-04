import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { AuthController } from './auth.controller';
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

jest.mock('crypto', () => ({
  randomBytes: jest.fn().mockReturnValue({ toString: () => 'mocked-token' }),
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

  const mockUser = {
    id: '1',
    email: 'john.doe@example.com',
    auth0Id: null,
  };

  const mockSession = {
    userId: mockUser.id, // ✅ ОБОВ'ЯЗКОВО: service використовує session.userId
    refreshTokenHash: '',
    expiresAt: new Date(Date.now() + 1000 * 60 * 60),
    revoked: false,
    createdAt: new Date(),
  };

  // ✅ Використовуємо послідовне ім'я
  const mockUserSessionRepo = {
    find: jest.fn(),
    save: jest.fn(),
    create: jest.fn().mockImplementation((data) => data), // ✅ Мокаємо create
  };

  const mockUserService = {
    getUserByEmail: jest.fn(),
    // ✅ Мокаємо метод, який реально викликається:
    getUserByIdOrAuth0Id: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        // ✅ Використовуємо правильний токен і мок
        {
          provide: getRepositoryToken(UserSession),
          useValue: mockUserSessionRepo,
        },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    // ✅ Скидаємо правильні моки
    mockUserSessionRepo.find.mockReset();
    mockUserSessionRepo.save.mockReset();
    (bcrypt.compare as jest.Mock).mockReset();
    (bcrypt.hash as jest.Mock).mockReset();
    (crypto.randomBytes as jest.Mock).mockReset();
  });

  it('should define service', () => {
    expect(service).toBeDefined();
  });

  it('should successfully refresh tokens', async () => {
    const mockRefreshToken = 'valid-refresh-token';
    const BCRYPT_SALT_ROUNDS = 10;

    // ✅ Мокаємо bcrypt
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');

    // ✅ Мокаємо crypto.randomBytes
    (crypto.randomBytes as jest.Mock).mockReturnValue({
      toString: () => 'new-refresh-token',
    });

    // ✅ Мокаємо generateAccessToken (якщо це окремий метод)
    jest.spyOn(service as any, 'generateAccessToken').mockReturnValue('access-token');

    // ✅ КЛЮЧОВЕ: мокаємо getUserByIdOrAuth0Id, а не getUserByEmail!
    mockUserService.getUserByIdOrAuth0Id.mockResolvedValue(mockUser);

    // ✅ Готуємо хеш для mock session
    mockSession.refreshTokenHash = await bcrypt.hash(mockRefreshToken, BCRYPT_SALT_ROUNDS);

    // ✅ Мокаємо репозиторій
    mockUserSessionRepo.find.mockResolvedValue([mockSession]);
    mockUserSessionRepo.save.mockResolvedValue(mockSession);

    const mockRes: any = { cookie: jest.fn() };
    const mockReq: any = { cookies: { refreshToken: mockRefreshToken } };

    const result = await service.refresh(mockReq, mockRes);

    expect(result).toEqual({ message: 'Token refreshed successfully' });
    expect(mockRes.cookie).toHaveBeenCalledTimes(2);
    expect(mockUserSessionRepo.save).toHaveBeenCalledTimes(2); // revoke old + save new
  });
});
