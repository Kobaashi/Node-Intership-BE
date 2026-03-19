module.exports = {
  apps: [
    {
      name: 'intership-backend',
      script: 'main.js',
      cwd: '/home/ec2-user/backend/deploy_backend',

      env_production: {
        NODE_ENV: 'production',
        PORT: '3001',

        // ✅ Database (AWS RDS) - точні назви змінних
        DB_TYPE: 'postgres',
        DB_HOST: 'database-1.c67qseoa85ij.us-east-1.rds.amazonaws.com',
        DB_PORT: '5432',
        DB_USERNAME: 'postgres',
        DB_PASSWORD: 'qwertyui',
        DB_DATABASE: 'postgres',

        DB_SYNCHRONIZE: 'true',
        DB_LOGGING: 'false',

        // ✅ Redis (ElastiCache Serverless)
        REDIS_HOST: 'resulting-quiz-guu0zh.serverless.use1.cache.amazonaws.com',
        REDIS_PORT: '6379',
        REDIS_TLS: 'true',
        REDIS_CA_CERT: '/home/ec2-user/global-bundle.pem',

        // ✅ Auth0
        JWKSURI: 'https://dev-3878cji44ttobimk.uk.auth0.com/.well-known/jwks.json',
        AUDIENCE: 'https://internship-api',
        ISSUER: 'https://dev-3878cji44ttobimk.uk.auth0.com/',

        // ✅ Token
        TOKEN_SECRET: 'SECRET_KEY_MIN_32_CHARS_LONG_FOR_DEV!!!',
      },
    },
  ],
};
