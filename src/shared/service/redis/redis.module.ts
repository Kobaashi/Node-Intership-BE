import { Global, Inject, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createClient, type RedisClientType } from 'redis';
import { RedisService } from './redis.service';

@Global()
@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async () => {
        const client: RedisClientType = createClient({
          url:
            process.env.REDIS_URL ||
            `redis://${process.env.REDIS_HOST || 'redis'}:${process.env.REDIS_PORT || 6379}`,
        });

        client.on('error', (err) => console.error('❌ Redis Client Error', err));
        client.on('connect', () => console.log('🔌 Redis connecting...'));
        client.on('ready', () => console.log('✅ Redis ready!'));
        client.on('reconnecting', () => console.log('🔄 Redis reconnecting...'));

        await client.connect();
        return client;
      },
    },
    RedisService,
  ],
  exports: ['REDIS_CLIENT', RedisService],
})
export class RedisModule implements OnModuleDestroy {
  constructor(@Inject('REDIS_CLIENT') private readonly client: RedisClientType) {}

  async onModuleDestroy() {
    await this.client.quit();
  }
}
