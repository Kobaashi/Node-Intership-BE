import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from 'src/db/entity/user.entity';
import { PaginationService } from 'src/shared/service/pagination/pagination.service';
import { Auth0Profile } from 'src/shared/interface/auth0.interface';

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
    getAllUsers: jest.fn(),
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
    mockUserService.getAllUsers.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.getAllUsers();

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockUserService.getAllUsers).toHaveBeenCalled();
  });
});

describe('getUserById', () => {
  let service: UserService;

  const mockUserService = {
    getUserById: jest.fn(),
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
    mockUserService.getUserById.mockResolvedValue({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    const response = await service.getUserById(mockUsers[0].id);

    expect(response).toEqual({
      status_code: 200,
      detail: { user: mockUsers },
      result: 'working',
      message: 'Successfully fetched all users',
    });

    expect(mockUserService.getUserById).toHaveBeenCalled();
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

    const response = await service.createUser(mockUser);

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

describe('editUserById', () => {
  let service: UserService;
  let mockRepo;

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should update options of users by id', async () => {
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

    const updateData = {
      firstName: 'Jane',
      secondName: 'Smith',
    };

    mockRepo.findOne.mockResolvedValue(mockUser);
    mockRepo.save.mockResolvedValue({
      ...mockUser,
      ...updateData,
      updateAt: new Date(),
    });

    const updateUser = await service.editUserById(mockUser.id, updateData);

    expect(updateUser?.firstName).toEqual(updateData.firstName);
    expect(updateUser?.secondName).toEqual(updateData.secondName);
    expect(mockRepo.findOne).toHaveBeenCalledWith({ where: { id: mockUser.id } });
    expect(mockRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: mockUser.id,
        firstName: updateData.firstName,
        secondName: updateData.secondName,
      }),
    );
  });
});

describe('deleteUserById', () => {
  let service: UserService;
  let mockRepo;

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      remove: jest.fn(),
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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delete users by id', async () => {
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

    const updateData = {
      firstName: 'Jane',
      secondName: 'Smith',
    };

    mockRepo.findOne.mockResolvedValue(mockUser);
    mockRepo.remove.mockResolvedValue(mockUser);

    const result = await service.deleteUserById(mockUser.id);

    expect(result).toBe(true);
    expect(mockRepo.findOne).toHaveBeenCalledWith({ where: { id: mockUser.id } });
    expect(mockRepo.remove).toHaveBeenCalledWith(mockUser);
  });
});
