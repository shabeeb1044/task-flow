import bcrypt from 'bcryptjs';
import { env } from '../config/env';

const DUMMY_BCRYPT_HASH =
  '$2a$12$C6UzMDM.H6dfI/f/IKcEeO9aK0x3v4H8o4u5W5p5Q7s6T9z0B1C2G';

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, env.BCRYPT_SALT_ROUNDS);
}

export async function comparePassword(
  plainPassword: string,
  hashedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export async function compareDummyPassword(
  plainPassword: string,
): Promise<void> {
  await bcrypt.compare(plainPassword, DUMMY_BCRYPT_HASH);
}

