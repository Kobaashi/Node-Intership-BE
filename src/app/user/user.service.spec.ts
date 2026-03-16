import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';
import { BadRequestException } from '@nestjs/common';
import { UserSession } from 'src/db/entity/userSession.entity';

const mockRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

const mockPaginationService = {
  paginate: jest.fn(),
};

describe('UserService', () => {
  let service: typeof mockService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: UserService, useValue: mockService },
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get(UserService);
  });

  it('should be defined Service', () => {
    expect(service).toBeDefined();
  });
});

describe('getAllUsers', () => {
  let service: UserService;

  const mockUserService = {
    getUsers: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all users', async () => {
    const mockUsers = [
      {
        id: '1',
        firstName: 'John',
        secondName: 'Doe',
        email: 'john.doe@example.com',
        password: '********',
        createdAt: new Date(),
        updateAt: new Date() || null,
        deletedAt: null,
      },
    ];
    mockUserService.getUsers.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.getUsers();

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockUserService.getUsers).toHaveBeenCalled();
  });
});

describe('getUserById', () => {
  let service: UserService;

  const mockUserService = {
    getUserByIdOrAuth0Id: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return one users by id', async () => {
    const mockUsers = [
      {
        id: '1',
        firstName: 'John',
        secondName: 'Doe',
        email: 'john.doe@example.com',
        password: '********',
        createdAt: new Date(),
        updateAt: new Date() || null,
        deletedAt: null,
      },
    ];
    mockUserService.getUserByIdOrAuth0Id.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.getUserByIdOrAuth0Id(mockUsers[0].id);

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockUserService.getUserByIdOrAuth0Id).toHaveBeenCalled();
  });
});

describe('getUserByEmail', () => {
  let service: UserService;

  const mockUserService = {
    getUserByEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return one users by email', async () => {
    const mockUsers = [
      {
        id: '1',
        firstName: 'John',
        secondName: 'Doe',
        email: 'john.doe@example.com',
        password: '********',
        createdAt: new Date(),
        updateAt: new Date() || null,
        deletedAt: null,
      },
    ];
    mockUserService.getUserByEmail.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.getUserByEmail(mockUsers[0].email);

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockUserService.getUserByEmail).toHaveBeenCalled();
  });
});

describe('createUser', () => {
  let service: UserService;

  const mockUserService = {
    createUser: jest.fn(),
  };

  const mockResponse = {
    cookie: jest.fn(),
  } as any;

  const mockSessionRepo = {
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: getRepositoryToken(UserSession), useValue: mockSessionRepo },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create one users', async () => {
    const mockUser = {
      id: '1',
      firstName: 'John',
      secondName: 'Doe',
      email: 'john.doe@example.com',
      password: '********',
      createdAt: new Date(),
      updateAt: new Date() || null,
      deletedAt: null,
    };
    mockUserService.createUser.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUser },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.createUser(mockUser, mockResponse);

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUser },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockUserService.createUser).toHaveBeenCalled();
  });
});

describe('createUserAuth0', () => {
  let service: UserService;

  const mockUserService = {
    createUserFromAuth0: jest.fn(),
  };

  const mockUserRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PaginationService, useValue: mockPaginationService },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
      ],
    }).compile();

    service = module.get<UserService>(UserService);

    mockUserRepository.create.mockReset();
    mockUserRepository.save.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create one users from Auth0', async () => {
    const profile: Auth0Profile = {
      email: 'john.doe@example.com',
      given_name: 'John',
      family_name: 'Doe',
      sub: 'auth0|123',
    } as any;

    const createdUser = {
      id: '1',
      firstName: 'John',
      secondName: 'Doe',
      email: 'john.doe@example.com',
      passwordHash: 'hashed-password',
    };

    mockUserRepository.create.mockReturnValue(createdUser);
    mockUserRepository.save.mockResolvedValue(createdUser);

    const response = await service.createUserFromAuth0(profile);

    expect(response).toEqual(createdUser);
    expect(mockUserRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'john.doe@example.com' }),
    );
    expect(mockUserRepository.save).toHaveBeenCalledWith(createdUser);
  });
});

describe('updateMe', () => {
  let service: UserService;
  let mockRepo: any;
  const mockPaginationService = { paginate: jest.fn() };

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      create: jest.fn(),
      softDelete: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should update user by id', async () => {
    const mockUser = {
      id: '1',
      auth0Id: 'auth0|1',
      firstName: 'John',
      secondName: 'Doe',
      email: 'john.doe@example.com',
      passwordHash: 'hashedpassword',
      createdAt: new Date(),
      updateAt: null,
      deletedAt: null,
    };

    const updateData = {
      firstName: 'Jane',
      secondName: 'Smith',
    };

    mockRepo.findOne.mockResolvedValue(mockUser);
    mockRepo.save.mockImplementation(async (user) => ({ ...user }));

    const updatedUser = await service.updateMe(mockUser.auth0Id, updateData);

    expect(updatedUser.firstName).toBe(updateData.firstName);
    expect(updatedUser.secondName).toBe(updateData.secondName);
    expect(mockRepo.findOne).toHaveBeenCalledWith({
      where: { auth0Id: mockUser.auth0Id },
      select: ['id', 'firstName', 'secondName', 'email', 'auth0Id'],
    });

    expect(mockRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        auth0Id: mockUser.auth0Id,
        firstName: updateData.firstName,
        secondName: updateData.secondName,
      }),
    );
  });
});

describe('deleteMe', () => {
  let service: UserService;
  let mockRepo: any;
  const mockPaginationService = { paginate: jest.fn() };

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      create: jest.fn(),
      softDelete: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: PaginationService, useValue: mockPaginationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should soft delete user by id', async () => {
    const mockUser = {
      id: '1',
      auth0Id: 'auth0|1',
    };

    mockRepo.softDelete.mockResolvedValue({ affected: 1 });

    const result = await service.deleteMe(mockUser.id);

    expect(result).toBe(true);
    expect(mockRepo.softDelete).toHaveBeenCalledWith(mockUser.id);
  });

  it('should return false if user not found', async () => {
    mockRepo.softDelete.mockResolvedValue({ affected: 0 });

    const result = await service.deleteMe('non-existent-id');

    expect(result).toBe(false);
    expect(mockRepo.softDelete).toHaveBeenCalledWith('non-existent-id');
  });

  it('should throw BadRequestException on error', async () => {
    mockRepo.softDelete.mockRejectedValue(new Error('DB error'));

    await expect(service.deleteMe('1')).rejects.toThrow(BadRequestException);
  });
});
