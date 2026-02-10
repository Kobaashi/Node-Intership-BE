import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserSession } from 'src/db/entity/userSession.entity';
import { UserService } from '../user/user.service';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { AuthController } from './auth.controller';
import { verify } from 'node:crypto';
// import { Auth0Guard } from 'src/shared/service/guard/auth/jwt-auth.guard';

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
  let userService: UserService;

  const mockUserService = {
    getUserByEmail: jest.fn(),
    createUserFromAuth0: jest.fn(),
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

  it('should create a new user if not found in DB and Auth0 user exists', async () => {
    const mockLoginDto = {
      email: 'jane.doe@example.com',
      password: 'password123',
    };

    const mockAuth0User = {
      sub: 'auth0|123',
      email: 'jane.doe@example.com',
      given_name: 'Jane',
      family_name: 'Doe',
    };

    const mockCreatedUser = {
      id: '2',
      firstName: 'Jane',
      secondName: 'Doe',
      email: 'jane.doe@example.com',
      passwordHash: 'hashed-password',
      createdAt: new Date(),
      updateAt: new Date(),
      deletedAt: null,
    };

    mockUserService.getUserByEmail.mockResolvedValue(null);
    mockUserService.createUserFromAuth0.mockResolvedValue(mockCreatedUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (jwt.sign as jest.Mock).mockReturnValue('access-token');
    jest.spyOn(jwt, 'verify').mockImplementation(() => ({ email: mockAuth0User.email }));

    const response = await service.login(mockLoginDto, mockRes as any, mockAuth0User as any);

    expect(mockUserService.createUserFromAuth0).toHaveBeenCalledWith(mockAuth0User);
    expect(response.message).toBe('Login successful');
    expect(mockRes.cookie).toHaveBeenCalledWith('accessToken', 'access-token', expect.any(Object));
    expect(mockRes.cookie).toHaveBeenCalledWith(
      'refreshToken',
      expect.any(String),
      expect.any(Object),
    );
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
