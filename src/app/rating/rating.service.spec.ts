import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RatingService } from './rating.service';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';

const mockQuizCompletions: any[] = [
  {
    correctAnswers: 8,
    totalQuestions: 10,
    company: { name: 'Acme' },
    user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
  },
  {
    correctAnswers: 6,
    totalQuestions: 10,
    company: { name: 'Acme' },
    user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
  },
  {
    correctAnswers: 9,
    totalQuestions: 10,
    company: { name: 'Acme' },
    user: { id: 'user2', firstName: 'Jane', secondName: 'Smith' },
  },
];

describe('RatingService', () => {
  let service: RatingService;
  let repository: Repository<QuizComplete>;

  const mockRepository = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RatingService,
        {
          provide: getRepositoryToken(QuizComplete),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<RatingService>(RatingService);
    repository = module.get<Repository<QuizComplete>>(getRepositoryToken(QuizComplete));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAllUserRatingsInCompany', () => {
    it('should return empty array when no completions found', async () => {
      mockRepository.find.mockResolvedValue([]);
      const result = await service.getAllUserRatingsInCompany('NonExistent');
      expect(result).toEqual([]);
      expect(repository.find).toHaveBeenCalledWith({
        where: { company: { name: 'NonExistent' } },
        relations: ['user'],
        select: ['user', 'correctAnswers', 'totalQuestions'],
      });
    });

    it('should aggregate ratings per user', async () => {
      mockRepository.find.mockResolvedValue(mockQuizCompletions);
      const result = await service.getAllUserRatingsInCompany('Acme');
      expect(result).toHaveLength(2);
      expect(result).toContainEqual({ userName: 'John Doe', rating: 0.7 });
      expect(result).toContainEqual({ userName: 'Jane Smith', rating: 0.9 });
    });

    it('should handle multiple completions by same user', async () => {
      const completions = [
        {
          correctAnswers: 5,
          totalQuestions: 10,
          company: { name: 'Acme' },
          user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
        },
        {
          correctAnswers: 7,
          totalQuestions: 10,
          company: { name: 'Acme' },
          user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
        },
        {
          correctAnswers: 9,
          totalQuestions: 10,
          company: { name: 'Acme' },
          user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
        },
      ];
      mockRepository.find.mockResolvedValue(completions);
      const result = await service.getAllUserRatingsInCompany('Acme');
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ userName: 'John Doe', rating: 0.7 });
    });

    it('should return 0 rating when totalQuestions is 0', async () => {
      mockRepository.find.mockResolvedValue([
        {
          correctAnswers: 0,
          totalQuestions: 0,
          company: { name: 'Acme' },
          user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
        } as any,
      ]);
      const result = await service.getAllUserRatingsInCompany('Acme');
      expect(result).toEqual([{ userName: 'John Doe', rating: 0 }]);
    });
  });

  describe('getSystemGlobalRating', () => {
    it('should return empty array when no completions found', async () => {
      mockRepository.find.mockResolvedValue([]);
      const result = await service.getSystemGlobalRating();
      expect(result).toEqual([]);
      expect(repository.find).toHaveBeenCalledWith({
        relations: ['user'],
        select: ['user', 'correctAnswers', 'totalQuestions'],
      });
    });

    it('should return all users with their ratings', async () => {
      const allCompletions = [
        ...mockQuizCompletions,
        {
          correctAnswers: 5,
          totalQuestions: 10,
          company: { name: 'Other' },
          user: { id: 'user3', firstName: 'Bob', secondName: 'Wilson' },
        } as any,
      ];
      mockRepository.find.mockResolvedValue(allCompletions);
      const result = await service.getSystemGlobalRating();
      expect(result).toHaveLength(3);
      expect(result).toContainEqual({ userName: 'John Doe', rating: 0.7 });
      expect(result).toContainEqual({ userName: 'Jane Smith', rating: 0.9 });
      expect(result).toContainEqual({ userName: 'Bob Wilson', rating: 0.5 });
    });

    it('should return 0 rating when totalQuestions is 0', async () => {
      mockRepository.find.mockResolvedValue([
        {
          correctAnswers: 0,
          totalQuestions: 0,
          user: { id: 'user1', firstName: 'John', secondName: 'Doe' },
        } as any,
      ]);
      const result = await service.getSystemGlobalRating();
      expect(result).toEqual([{ userName: 'John Doe', rating: 0 }]);
    });
  });
});
