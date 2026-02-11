import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { User } from 'src/db/entity/user.entity';
import { PaginationResult } from 'src/shared/interface/pagination.interface';
import { FindManyOptions, ObjectLiteral, Repository } from 'typeorm';

@Injectable()
export class PaginationService {
  private readonly logger = new Logger('Pagination');

  async paginate<T extends ObjectLiteral>(
    repository: Repository<T>,
    page = 1,
    limit = 2,
    options: FindManyOptions<T> = {},
  ): Promise<PaginationResult<T>> {
    try {
      const [data, total] = await repository.findAndCount({
        skip: (page - 1) * limit,
        take: limit,
        ...options,
      });

      this.logger.log(`Fetched ${data.length} users (page ${page})`);

      return { data, total, page, limit };
    } catch (error) {
      this.logger.error(`Error fetching paginated users: ${error.message}`);
      throw new BadRequestException('Cannot fetch users');
    }
  }
}
