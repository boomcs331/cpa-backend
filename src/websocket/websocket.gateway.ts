import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  namespace: '/',
})
export class SocketIOGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('SocketIOGateway');
  private clientCount = 0;
  private clients: Map<string, Socket> = new Map();

  handleConnection(client: Socket) {
    this.clientCount++;
    this.clients.set(client.id, client);
    
    this.logger.log(`🔌 Client connected: ${client.id}. Total clients: ${this.clientCount}`);
    
    // ส่งข้อความต้อนรับ
    client.emit('welcome', {
      message: `ยินดีต้อนรับ! คุณเป็นผู้ใช้คนที่ ${this.clientCount}`,
      clientId: client.id,
      clientCount: this.clientCount,
      timestamp: new Date().toISOString(),
    });

    // ส่งข้อมูล client count ไปทุกคน
    this.server.emit('clientCount', { 
      clientCount: this.clientCount,
      timestamp: new Date().toISOString(),
    });

    // ส่งรายการ clients ที่เชื่อมต่อ
    this.server.emit('clientList', {
      clients: Array.from(this.clients.keys()),
      timestamp: new Date().toISOString(),
    });
  }

  handleDisconnect(client: Socket) {
    this.clientCount--;
    this.clients.delete(client.id);
    
    this.logger.log(`🔌 Client disconnected: ${client.id}. Total clients: ${this.clientCount}`);
    
    // อัปเดต client count
    this.server.emit('clientCount', { 
      clientCount: this.clientCount,
      timestamp: new Date().toISOString(),
    });

    // อัปเดตรายการ clients
    this.server.emit('clientList', {
      clients: Array.from(this.clients.keys()),
      timestamp: new Date().toISOString(),
    });
  }

  @SubscribeMessage('message')
  handleMessage(
    @MessageBody() data: { message: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`💬 Message from ${client.id}: ${data.message}`);
    
    // ส่งข้อความไปทุกคน (broadcast)
    this.server.emit('message', {
      message: data.message,
      from: client.id.substring(0, 8),
      clientCount: this.clientCount,
      timestamp: new Date().toISOString(),
    });
    
    return { 
      status: 'success',
      message: 'Message sent successfully',
      timestamp: new Date().toISOString(),
    };
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    this.logger.log(`🏓 Ping from ${client.id}`);
    
    client.emit('pong', {
      message: 'pong',
      timestamp: new Date().toISOString(),
      clientCount: this.clientCount,
    });
    
    return { status: 'pong' };
  }

  @SubscribeMessage('privateMessage')
  handlePrivateMessage(
    @MessageBody() data: { targetClientId: string; message: string },
    @ConnectedSocket() client: Socket,
  ) {
    const targetClient = this.clients.get(data.targetClientId);
    
    if (targetClient) {
      targetClient.emit('privateMessage', {
        message: data.message,
        from: client.id.substring(0, 8),
        timestamp: new Date().toISOString(),
      });
      
      client.emit('privateMessageSent', {
        message: 'Private message sent successfully',
        to: data.targetClientId.substring(0, 8),
        timestamp: new Date().toISOString(),
      });
      
      this.logger.log(`📨 Private message from ${client.id} to ${data.targetClientId}`);
    } else {
      client.emit('error', {
        message: 'Target client not found',
        timestamp: new Date().toISOString(),
      });
    }
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @MessageBody() data: { room: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(data.room);
    
    this.logger.log(`🏠 Client ${client.id} joined room: ${data.room}`);
    
    client.emit('joinedRoom', {
      room: data.room,
      message: `Joined room: ${data.room}`,
      timestamp: new Date().toISOString(),
    });

    // แจ้งคนอื่นในห้อง
    client.to(data.room).emit('userJoined', {
      userId: client.id.substring(0, 8),
      room: data.room,
      message: `User ${client.id.substring(0, 8)} joined the room`,
      timestamp: new Date().toISOString(),
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() data: { room: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(data.room);
    
    this.logger.log(`🏠 Client ${client.id} left room: ${data.room}`);
    
    client.emit('leftRoom', {
      room: data.room,
      message: `Left room: ${data.room}`,
      timestamp: new Date().toISOString(),
    });

    // แจ้งคนอื่นในห้อง
    client.to(data.room).emit('userLeft', {
      userId: client.id.substring(0, 8),
      room: data.room,
      message: `User ${client.id.substring(0, 8)} left the room`,
      timestamp: new Date().toISOString(),
    });
  }

  @SubscribeMessage('roomMessage')
  handleRoomMessage(
    @MessageBody() data: { room: string; message: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`🏠 Room message from ${client.id} to room ${data.room}: ${data.message}`);
    
    // ส่งข้อความไปคนในห้องเดียวกัน
    this.server.to(data.room).emit('roomMessage', {
      message: data.message,
      from: client.id.substring(0, 8),
      room: data.room,
      timestamp: new Date().toISOString(),
    });
  }

  // Public methods สำหรับใช้จาก API
  sendToAll(message: string) {
    this.server.emit('systemMessage', {
      message: `[System]: ${message}`,
      timestamp: new Date().toISOString(),
    });
  }

  sendToClient(clientId: string, message: string) {
    const client = this.clients.get(clientId);
    if (client) {
      client.emit('systemMessage', {
        message: `[System]: ${message}`,
        timestamp: new Date().toISOString(),
      });
    }
  }

  sendToRoom(room: string, message: string) {
    this.server.to(room).emit('systemMessage', {
      message: `[System]: ${message}`,
      room: room,
      timestamp: new Date().toISOString(),
    });
  }

  getStats() {
    return {
      clientCount: this.clientCount,
      clients: Array.from(this.clients.keys()),
      timestamp: new Date().toISOString(),
    };
  }
}