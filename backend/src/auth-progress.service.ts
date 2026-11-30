import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  ScryptOptions,
  timingSafeEqual,
} from 'node:crypto';
import { DatabaseService } from './database.service';
import { ProgressItemDto } from './auth-progress.dto';

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const SCRYPT_KEY_LENGTH = 64;

function scrypt(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export type AuthUser = { id: string; email: string };
export type ProgressRecord = ProgressItemDto & { updatedAt: string };

@Injectable()
export class AuthProgressService {
  constructor(private readonly database: DatabaseService) {}

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const derivedKey = (await scrypt(password, salt, SCRYPT_KEY_LENGTH, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    })) as Buffer;

    return `${salt.toString('hex')}:${derivedKey.toString('hex')}`;
  }

  private async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const [saltHex, keyHex, extra] = storedHash.split(':');
    if (extra !== undefined || !/^[0-9a-f]{32}$/i.test(saltHex) ||
      !/^[0-9a-f]{128}$/i.test(keyHex)) {
      return false;
    }

    const expected = Buffer.from(keyHex, 'hex');
    const supplied = (await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    })) as Buffer;

    return timingSafeEqual(expected, supplied);
  }

  private async createSession(user: AuthUser) {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
    const tokenHash = createHash('sha256').update(token).digest('hex');

    await this.database.pool.query(
      `INSERT INTO auth_sessions (token_hash, user_id, expires_at)
       VALUES ($1, $2, $3)`,
      [tokenHash, user.id, expiresAt],
    );

    return { token, user, expiresAt: expiresAt.toISOString() };
  }

  async register(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase();
    const passwordHash = await this.hashPassword(password);
    const id = randomUUID();

    try {
      await this.database.pool.query(
        `INSERT INTO users (id, email, password_hash)
         VALUES ($1, $2, $3)`,
        [id, email, passwordHash],
      );
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('Email này đã được đăng ký.');
      }
      throw error;
    }

    return this.createSession({ id, email });
  }

  async login(emailInput: string, password: string) {
    const email = emailInput.trim().toLowerCase();
    const result = await this.database.pool.query<{
      id: string;
      email: string;
      password_hash: string;
    }>(
      'SELECT id, email, password_hash FROM users WHERE email = $1',
      [email],
    );
    const user = result.rows[0];

    if (!user || !(await this.verifyPassword(password, user.password_hash))) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }

    return this.createSession({ id: user.id, email: user.email });
  }

  async authenticate(token: string): Promise<AuthUser> {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const result = await this.database.pool.query<AuthUser>(
      `SELECT users.id, users.email
       FROM auth_sessions
       JOIN users ON users.id = auth_sessions.user_id
       WHERE auth_sessions.token_hash = $1
         AND auth_sessions.expires_at > NOW()`,
      [tokenHash],
    );

    if (!result.rows[0]) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
    }

    return result.rows[0];
  }

  async getProgress(userId: string): Promise<ProgressRecord[]> {
    const result = await this.database.pool.query<{
      lesson_id: string;
      prompt_id: string;
      status: 'spoke' | 'review';
      updated_at: Date;
    }>(
      `SELECT lesson_id, prompt_id, status, updated_at
       FROM user_progress
       WHERE user_id = $1
       ORDER BY lesson_id, prompt_id`,
      [userId],
    );

    return result.rows.map((row) => ({
      lessonId: row.lesson_id,
      promptId: row.prompt_id,
      status: row.status,
      updatedAt: new Date(row.updated_at).toISOString(),
    }));
  }

  async updateProgress(userId: string, progress: ProgressItemDto[]) {
    const client = await this.database.pool.connect();
    try {
      await client.query('BEGIN');
      for (const item of progress) {
        const updatedAt = item.updatedAt && Number.isFinite(Date.parse(item.updatedAt))
          ? new Date(item.updatedAt)
          : new Date(0);
        await client.query(
          `INSERT INTO user_progress
            (user_id, lesson_id, prompt_id, status, updated_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (user_id, lesson_id, prompt_id)
           DO UPDATE SET status = EXCLUDED.status,
                         updated_at = EXCLUDED.updated_at
           WHERE user_progress.updated_at <= EXCLUDED.updated_at`,
          [userId, item.lessonId, item.promptId, item.status, updatedAt],
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      if ((error as { code?: string }).code === '23503') {
        throw new ConflictException('Bài học hoặc câu hỏi không còn tồn tại.');
      }
      throw error;
    } finally {
      client.release();
    }

    return this.getProgress(userId);
  }

  async clearProgress(userId: string): Promise<void> {
    await this.database.pool.query(
      'DELETE FROM user_progress WHERE user_id = $1',
      [userId],
    );
  }
}
