import { Repository } from 'typeorm';
import { User } from 'src/db/entity/user.entity';
import { UserSession } from 'src/db/entity/userSession.entity';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

export class UserFactory {
  constructor(
    private userRepo: Repository<User>,
    private sessionRepo: Repository<UserSession>,
  ) {}

  async create(overrides: Partial<User> = {}): Promise<User> {
    const userData = {
      email: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}@test.com`,
      passwordHash: await bcrypt.hash('password123', 10),
      firstName: 'Test',
      lastName: 'User',
      secondName: 'Testovich',
      auth0Id: undefined,
      ...overrides,
    };

    const cleanData = Object.fromEntries(
      Object.entries(userData).filter(([_, v]) => v !== undefined),
    ) as User;

    return this.userRepo.save(cleanData);
  }

  async createWithSession(overrides: Partial<User> = {}) {
    const user = await this.create(overrides);
    const refreshToken = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    const session = await this.sessionRepo.save({
      userId: user.id,
      refreshTokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      auth0Id: user.auth0Id ?? undefined,
      revoked: false,
    });

    return { user, refreshToken, session };
  }

  async createWithExpiredSession(overrides: Partial<User> = {}) {
    const user = await this.create(overrides);
    const refreshToken = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    const session = await this.sessionRepo.save({
      userId: user.id,
      refreshTokenHash,
      expiresAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      auth0Id: user.auth0Id ?? undefined,
      revoked: false,
    });

    return { user, refreshToken, session };
  }
}
