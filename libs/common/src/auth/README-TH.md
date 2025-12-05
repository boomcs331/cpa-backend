# ระบบ JWT Authentication

ระบบนี้ให้ความสามารถในการยืนยันตัวตนด้วย JWT (JSON Web Token) สำหรับแอปพลิเคชัน NestJS

## คุณสมบัติ

- สร้างและตรวจสอบ JWT token
- Guard สำหรับป้องกันเส้นทาง (routes)
- Decorators ที่ใช้งานง่าย
- ระบบ logging ที่ครบถ้วน
- รองรับ TypeScript เต็มรูปแบบ

## ตัวแปรสภาพแวดล้อม (Environment Variables)

เพิ่มตัวแปรเหล่านี้ในไฟล์ `.env`:

```env
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=1h
```

## โครงสร้างไฟล์และการทำงาน

### 1. JwtAuthGuard (`jwt-auth.guard.ts`)

```typescript
@Injectable()
export class JwtAuthGuard implements CanActivate {
  // ตรวจสอบ JWT token ในทุก request
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // ดึง token จาก Authorization header
    // ตรวจสอบความถูกต้องของ token
    // เก็บข้อมูล user ใน request object
  }
}
```

**หน้าที่:**
- ตรวจสอบ Authorization header ในรูปแบบ `Bearer <token>`
- ใช้ JwtService ตรวจสอบความถูกต้องของ token
- บันทึก log เมื่อมีการตรวจสอบ
- ส่งข้อมูล user ไปยัง controller ผ่าน request object

### 2. AuthService (`auth.service.ts`)

```typescript
@Injectable()
export class AuthService {
  // สร้าง access token (อายุสั้น)
  async generateAccessToken(payload: JwtPayload): Promise<string>
  
  // สร้าง refresh token (อายุยาว)
  async generateRefreshToken(payload: JwtPayload): Promise<string>
  
  // ตรวจสอบและถอดรหัส token
  async verifyToken(token: string): Promise<JwtPayload>
  
  // สร้าง token ทั้งคู่พร้อมกัน
  async generateTokens(payload: JwtPayload)
}
```

**หน้าที่:**
- สร้าง JWT tokens ด้วยข้อมูล user
- กำหนดอายุของ token (access: 1 ชั่วโมง, refresh: 7 วัน)
- ตรวจสอบความถูกต้องของ token
- บันทึก log การทำงาน

### 3. AuthModule (`auth.module.ts`)

```typescript
@Module({
  imports: [
    JwtModule.registerAsync({
      // กำหนดค่า JWT จาก environment variables
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_SECRET'),
        signOptions: { expiresIn: config.get('JWT_EXPIRES_IN', '1h') }
      })
    })
  ],
  providers: [JwtAuthGuard, AuthService],
  exports: [JwtModule, JwtAuthGuard, AuthService]
})
```

**หน้าที่:**
- ตั้งค่า JWT module ด้วยข้อมูลจาก config
- ลงทะเบียน providers ทั้งหมด
- export services เพื่อให้ modules อื่นใช้งาน

### 4. Decorators

#### @JwtAuth() (`jwt-auth.decorator.ts`)
```typescript
export const JwtAuth = () => applyDecorators(UseGuards(JwtAuthGuard));
```
- ใช้งานง่าย: เพียงใส่ `@JwtAuth()` ก่อน method
- ป้องกันเส้นทางโดยอัตโนมัติ

#### @CurrentUser() (`current-user.decorator.ts`)
```typescript
export const CurrentUser = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return data ? request.user?.[data] : request.user;
  }
);
```
- ดึงข้อมูล user จาก JWT payload
- สามารถระบุ field เฉพาะได้ เช่น `@CurrentUser('username')`

## วิธีการใช้งาน

### 1. นำเข้า AuthModule

```typescript
import { AuthModule } from '@app/common';

@Module({
  imports: [AuthModule],
})
export class AppModule {}
```

### 2. ป้องกันเส้นทาง (Protect Routes)

```typescript
import { JwtAuth, CurrentUser } from '@app/common';

@Controller('users')
export class UsersController {
  
  @Get('profile')
  @JwtAuth() // ป้องกันเส้นทางนี้
  getProfile(@CurrentUser() user: any) {
    return { user }; // ได้ข้อมูล user จาก JWT
  }
  
  @Get('username')
  @JwtAuth()
  getUsername(@CurrentUser('username') username: string) {
    return { username }; // ได้เฉพาะ username
  }
}
```

### 3. สร้าง Tokens

```typescript
import { AuthService } from '@app/common';

@Injectable()
export class LoginService {
  constructor(private authService: AuthService) {}

  async login(username: string, password: string) {
    // ตรวจสอบ username/password กับฐานข้อมูล
    
    const payload = {
      sub: userId,        // user ID
      username,           // ชื่อผู้ใช้
      email,             // อีเมล
      roles: ['user']    // บทบาท
    };

    // สร้าง access และ refresh tokens
    return this.authService.generateTokens(payload);
  }
}
```

### 4. การใช้งาน API

**เข้าสู่ระบบ:**
```bash
POST /login
Content-Type: application/json

{
  "username": "admin",
  "password": "password"
}

# Response:
{
  "message": "Login successful",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "1h"
}
```

**เข้าถึงเส้นทางที่ป้องกัน:**
```bash
GET /protected
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Response:
{
  "message": "This is a protected route",
  "user": {
    "sub": "1",
    "username": "admin",
    "email": "admin@example.com",
    "roles": ["admin"]
  }
}
```

## โครงสร้าง JWT Payload

```typescript
interface JwtPayload {
  sub: string;        // User ID (Subject)
  username: string;   // ชื่อผู้ใช้
  email?: string;     // อีเมล (ไม่บังคับ)
  roles?: string[];   // บทบาท (ไม่บังคับ)
  iat?: number;       // เวลาที่สร้าง token
  exp?: number;       // เวลาหมดอายุ
}
```

## การทำงานของระบบ

1. **การเข้าสู่ระบบ:**
   - ผู้ใช้ส่ง username/password
   - ระบบตรวจสอบข้อมูล
   - สร้าง JWT token พร้อมข้อมูล user
   - ส่ง token กลับไปให้ผู้ใช้

2. **การเข้าถึงเส้นทางที่ป้องกัน:**
   - ผู้ใช้ส่ง token ใน Authorization header
   - JwtAuthGuard ตรวจสอบ token
   - ถ้า token ถูกต้อง จะดึงข้อมูล user ใส่ใน request
   - Controller สามารถใช้ @CurrentUser() ได้

3. **การ Logging:**
   - บันทึกการสร้าง token
   - บันทึกการตรวจสอบ token
   - บันทึกข้อผิดพลาด (token หมดอายุ, ไม่ถูกต้อง)

## ข้อดีของระบบนี้

- **ความปลอดภัย:** ใช้ JWT standard
- **ประสิทธิภาพ:** ไม่ต้องเก็บ session ในเซิร์ฟเวอร์
- **ยืดหยุ่น:** สามารถเพิ่มข้อมูลใน payload ได้
- **ใช้งานง่าย:** Decorators ที่เข้าใจง่าย
- **Logging:** ติดตามการใช้งานได้ครบถ้วน