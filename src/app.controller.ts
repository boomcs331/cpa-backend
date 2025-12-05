import { Controller, Get, Post, Body } from '@nestjs/common';
import { AppService } from './app.service';
import { JwtAuth, CurrentUser, AuthService } from '@app/common';
import { LoginDto } from './dto/login.dto';
import { SocketIOGateway } from './websocket/websocket.gateway';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly authService: AuthService,
    private readonly socketGateway: SocketIOGateway,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('app')
  getApp() {
    // Redirect to frontend app
    return { message: 'Frontend app available at /app/' };
  }

  @Get('test')
  getTest() {
    return { 
      message: 'API Test endpoint working!',
      timestamp: new Date().toISOString(),
      cors: 'enabled'
    };
  }

  @Get('ws-status')
  getWebSocketStatus() {
    const stats = this.socketGateway.getStats();
    return {
      message: 'Socket.IO service is running',
      ...stats,
    };
  }

  @Post('broadcast')
  broadcastMessage(@Body() data: { message: string }) {
    this.socketGateway.sendToAll(data.message);
    return {
      success: true,
      message: `Broadcasted: ${data.message}`,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('send-to-client')
  sendToClient(@Body() data: { clientId: string; message: string }) {
    this.socketGateway.sendToClient(data.clientId, data.message);
    return {
      success: true,
      message: `Sent to client ${data.clientId}: ${data.message}`,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('send-to-room')
  sendToRoom(@Body() data: { room: string; message: string }) {
    this.socketGateway.sendToRoom(data.room, data.message);
    return {
      success: true,
      message: `Sent to room ${data.room}: ${data.message}`,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {

    // In real app, validate credentials against database
    // This is just an example
    if (loginDto.username === 'admin' && loginDto.password === 'password') {
      const payload = {
        sub: '1',
        username: loginDto.username,
        email: 'admin@example.com',
        roles: ['admin'],
      };

      const tokens = await this.authService.generateTokens(payload);
      return {
        message: 'Login successful',
        ...tokens,
      };
    }

    return { message: 'Invalid credentials' };
  }

  @Get('protected')
  @JwtAuth()
  getProtected(@CurrentUser() user: any): any {
    return {
      message: 'This is a protected route',
      user: user,
    };
  }
}
