import dotenv from 'dotenv';

dotenv.config();

const getEnv = (key, defaultValue = undefined) => {
  const value = process.env[key];
  if (value === undefined || value === '') {
    if (defaultValue !== undefined) return defaultValue;
  }
  return value;
};

export const env = {
  nodeEnv: getEnv('NODE_ENV', 'development'),
  port: Number(getEnv('PORT', '5000')),
  mongoUri: getEnv('MONGO_URI', 'mongodb://localhost:27017/eventsphere'),
  clientOrigin: getEnv('CLIENT_ORIGIN', 'http://localhost:3000'),
  jwt: {
    accessSecret: getEnv('JWT_ACCESS_SECRET', 'dev-access-secret-change-me'),
    refreshSecret: getEnv('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me'),
    accessExpiresIn: getEnv('ACCESS_TOKEN_EXPIRES', '1h'),
    refreshExpiresIn: getEnv('REFRESH_TOKEN_EXPIRES', '7d'),
    rememberMeExpiresIn: getEnv('REMEMBER_ME_EXPIRES', '30d')
  },
  cookies: {
    domain: getEnv('COOKIE_DOMAIN', 'localhost'),
    secure: getEnv('COOKIE_SECURE', 'false') === 'true'
  }
};

export const isProduction = env.nodeEnv === 'production';

