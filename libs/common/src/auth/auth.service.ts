import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface JwtPayload {
  sub: string; // user id
  username: string;
  email?: string;
  roles?: string[];
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly jwtService: JwtService) {}

  /**
   * Generate JWT access token
   */
  async generateAccessToken(payload: JwtPayload): Promise<string> {
    this.logger.debug(`Generating access token for user: ${payload.sub}`);
    return this.jwtService.signAsync(payload);
  }

  /**
   * Generate JWT refresh token with longer expiration
   */
  async generateRefreshToken(payload: JwtPayload): Promise<string> {
    this.logger.debug(`Generating refresh token for user: ${payload.sub}`);
    return this.jwtService.signAsync(payload, { expiresIn: '7d' });
  }

  /**
   * Verify and decode JWT token
   */
  async verifyToken(token: string): Promise<JwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      this.logger.debug(`Token verified for user: ${payload.sub}`);
      return payload;
    } catch (error) {
      this.logger.warn(`Token verification failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate both access and refresh tokens
   */
  async generateTokens(payload: JwtPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(payload),
      this.generateRefreshToken(payload),
    ]);

    return {
      accessToken,
      refreshToken,
      expiresIn: '1h',
    };
  }
}