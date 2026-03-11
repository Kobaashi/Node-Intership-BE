import { v4 as uuidv4 } from 'uuid';
import * as jwt from 'jsonwebtoken';

export const fakeUuid = () => uuidv4();

export const createTestUserJwt = (email: string) => {
  return jwt.sign({ id: fakeUuid(), email }, process.env.TOKEN_SECRET || 'test-secret', {
    expiresIn: '1h',
  });
};
