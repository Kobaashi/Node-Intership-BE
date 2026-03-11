import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RatingService } from './rating.service';
import { QuizComplete } from 'src/db/entity/complete_quize.entity';
import { CompanyUser } from 'src/db/entity/company_user.entity';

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

  const mockQuizRepository = {
    find: jest.fn(),
  };

  const mockCompanyUserRepository = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RatingService,
        {
          provide: getRepositoryToken(QuizComplete),
          useValue: mockQuizRepository,
        },
        {
          provide: getRepositoryToken(CompanyUser),
          useValue: mockCompanyUserRepository,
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
    it('should return empty array when no users found', async () => {
      mockCompanyUserRepository.find.mockResolvedValue([]);

      const result = await service.getAllUserRatingsInCompany('Acme');

      expect(result).toEqual([]);
      expect(mockCompanyUserRepository.find).toHaveBeenCalledWith({
        where: { company: { name: 'Acme' } },
        relations: ['user'],
      });
    });

    it('should return company users ratings', async () => {
      mockCompanyUserRepository.find.mockResolvedValue([
        {
          user: { firstName: 'John', secondName: 'Doe' },
          overAllRating: 0.7,
          totalQuestionsAnswered: 20,
          totalCorrectAnswers: 14,
        },
        {
          user: { firstName: 'Jane', secondName: 'Smith' },
          overAllRating: 0.9,
          totalQuestionsAnswered: 10,
          totalCorrectAnswers: 9,
        },
      ]);

      const result = await service.getAllUserRatingsInCompany('Acme');

      expect(result).toEqual([
        {
          userName: 'John Doe',
          rating: 0.7,
          totalQuestions: 20,
          correctAnswers: 14,
        },
        {
          userName: 'Jane Smith',
          rating: 0.9,
          totalQuestions: 10,
          correctAnswers: 9,
        },
      ]);
    });

    it('should return 0 values when rating data is missing', async () => {
      mockCompanyUserRepository.find.mockResolvedValue([
        {
          user: { firstName: 'John', secondName: 'Doe' },
          overAllRating: null,
          totalQuestionsAnswered: null,
          totalCorrectAnswers: null,
        },
      ]);

      const result = await service.getAllUserRatingsInCompany('Acme');

      expect(result).toEqual([
        {
          userName: 'John Doe',
          rating: 0,
          totalQuestions: 0,
          correctAnswers: 0,
        },
      ]);
    });
  });

  describe('getSystemGlobalRating', () => {
    it('should return empty array when no completions found', async () => {
      mockQuizRepository.find.mockResolvedValue([]);

      const result = await service.getSystemGlobalRating();

      expect(result).toEqual([]);
      expect(mockQuizRepository.find).toHaveBeenCalledWith({
        relations: ['user'],
      });
    });

    it('should calculate rating for users', async () => {
      mockQuizRepository.find.mockResolvedValue([
        {
          correctAnswers: 8,
          totalQuestions: 10,
          user: { id: '1', firstName: 'John', secondName: 'Doe' },
        },
        {
          correctAnswers: 6,
          totalQuestions: 10,
          user: { id: '1', firstName: 'John', secondName: 'Doe' },
        },
        {
          correctAnswers: 9,
          totalQuestions: 10,
          user: { id: '2', firstName: 'Jane', secondName: 'Smith' },
        },
      ]);

      const result = await service.getSystemGlobalRating();

      expect(result).toEqual([
        { userName: 'John Doe', rating: 0.7 },
        { userName: 'Jane Smith', rating: 0.9 },
      ]);
    });

    it('should return 0 rating when totalQuestions is 0', async () => {
      mockQuizRepository.find.mockResolvedValue([
        {
          correctAnswers: 0,
          totalQuestions: 0,
          user: { id: '1', firstName: 'John', secondName: 'Doe' },
        },
      ]);

      const result = await service.getSystemGlobalRating();

      expect(result).toEqual([{ userName: 'John Doe', rating: 0 }]);
    });
  });
});
