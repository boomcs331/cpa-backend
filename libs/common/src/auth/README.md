# JWT Authentication Module

This module provides JWT authentication functionality for NestJS applications.

## Features

- JWT token generation and verification
- Authentication guard for protecting routes
- Decorators for easy usage
- Comprehensive logging
- TypeScript support

## Environment Variables

Add these to your `.env` file:

```env
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=1h
```

## Usage

### 1. Import AuthModule

```typescript
import { AuthModule } from '@app/common';

@Module({
  imports: [AuthModule],
})
export class AppModule {}
```

### 2. Protect Routes

```typescript
import { JwtAuth, CurrentUser } from '@app/common';

@Controller('users')
export class UsersController {
  
  @Get('profile')
  @JwtAuth()
  getProfile(@CurrentUser() user: any) {
    return { user };
  }
}
```

### 3. Generate Tokens

```typescript
import { AuthService } from '@app/common';

@Injectable()
export class LoginService {
  constructor(private authService: AuthService) {}

  async login(username: string, password: string) {
    // Validate credentials...
    
    const payload = {
      sub: userId,
      username,
      email,
      roles: ['user']
    };

    return this.authService.generateTokens(payload);
  }
}
```

### 4. API Usage

**Login:**
```bash
POST /login
{
  "username": "admin",
  "password": "password"
}
```

**Access Protected Route:**
```bash
GET /protected
Authorization: Bearer <your-jwt-token>
```

## Components

- **JwtAuthGuard**: Guard for protecting routes
- **AuthService**: Service for token generation/verification
- **@JwtAuth()**: Decorator to apply authentication
- **@CurrentUser()**: Decorator to get current user from JWT payload