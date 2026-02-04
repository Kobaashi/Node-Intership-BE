import { Test, TestingModule } from '@nestjs/testing';
import { PaginationService } from './pagination.service';
import { find } from 'rxjs';

describe('PaginationService', () => {
  let service: PaginationService;

  const mockRepo = {
    findAndCount: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PaginationService],
    }).compile();

    service = module.get<PaginationService>(PaginationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should paginate results correctly', async () => {
    const mockUsers = [
      {
        id: '1',
        firstName: 'John',
        secondName: 'Doe',
        email: 'email@gmail.com',
        createdAt: new Date(),
        updateAt: null,
        deletedAt: null,
      },
      {
        id: '2',
        firstName: 'Jane',
        secondName: 'Doe',
        email: 'email@gmail.com',
        createdAt: new Date(),
        updateAt: null,
        deletedAt: null,
      },
    ];

    mockRepo.findAndCount.mockResolvedValue([mockUsers, 10]);

    const page = 2;
    const limit = 1;

    const result = await service.paginate(mockRepo as any, page, limit);

    expect(result).toEqual({
      data: mockUsers,
      total: 10,
      page,
      limit,
    });

    expect(mockRepo.findAndCount).toHaveBeenCalledWith({
      skip: (page - 1) * limit,
      take: limit,
    });
  });
});
