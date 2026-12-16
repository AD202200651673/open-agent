import { UserModel } from '../models/user.model.js';
import type { User } from '../types/user.js';

interface FindOptions {
  includePassword?: boolean;
  includeRefreshToken?: boolean;
}

/** Provides the only database access for user records. */
export class UserDAO {
  /** Finds an account by normalized email and optionally selects private hashes. */
  async findByEmail(email: string, options: FindOptions = {}): Promise<User | null> {
    let query = UserModel.findOne({ email });
    if (options.includePassword) query = query.select('+passwordHash');
    if (options.includeRefreshToken) query = query.select('+refreshTokenHash');
    return query.exec() as Promise<User | null>;
  }

  /** Finds an account by its database identifier and optionally selects private hashes. */
  async findById(id: string, options: FindOptions = {}): Promise<User | null> {
    let query = UserModel.findById(id);
    if (options.includePassword) query = query.select('+passwordHash');
    if (options.includeRefreshToken) query = query.select('+refreshTokenHash');
    return query.exec() as Promise<User | null>;
  }

  /** Creates an account with the supplied password hash. */
  async create(input: { name: string; email: string; passwordHash: string }): Promise<User> {
    return (await UserModel.create(input)) as User;
  }

  /** Replaces the persisted refresh-token hash. */
  async updateRefreshToken(id: string, hash: string): Promise<void> {
    await UserModel.updateOne({ _id: id }, { $set: { refreshTokenHash: hash } }).exec();
  }

  /** Invalidates an account's persisted refresh token. */
  async clearRefreshToken(id: string): Promise<void> {
    await UserModel.updateOne({ _id: id }, { $set: { refreshTokenHash: null } }).exec();
  }
}

/** Shared user persistence adapter. */
export const userDAO = new UserDAO();
