import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { AuthController } from './auth.controller';
import { Auth0Guard } from 'src/shared/service/guard/auth/jwt-auth.guard';

const mockRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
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
  let userService: UserService;

  const mockUserService = {
    getUserByEmail: jest.fn(),
  };

  const mockRes = {
    cookie: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: mockUserService },
        { provide: getRepositoryToken(UserSession), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should define service', () => {
    expect(service).toBeDefined();
  });

  it('should login user by email and password', async () => {
    const mockLoginDto = {
      email: 'john.doe@example.com',
      password: 'password10',
    };

    const mockUser = {
      id: '1',
      firstName: 'John',
      secondName: 'Doe',
      email: 'john.doe@example.com',
      passwordHash: 'hashed-password',
      createdAt: new Date(),
      updateAt: new Date() || null,
      deletedAt: null,
    };

    mockUserService.getUserByEmail.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (jwt.sign as jest.Mock).mockResolvedValue(true);

    const response = await service.login(mockLoginDto, mockRes as any);
    expect(response.message).toBe('Login successful');
    expect(mockRes.cookie).toHaveBeenCalled();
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
