import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: { origin: '*' },
})
export class NotificationGateWay implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private jwtService: JwtService) {}

  private userSocketMap = new Map<string, string>();

  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.query.token;
      const payload = this.jwtService.verify(token, { secret: process.env.JWT_SECRET });

      const userId = payload.sub || payload.userId;
      if (!userId) throw new Error('No userId');

      this.userSocketMap.set(userId, client.id);
      console.log(`✓ User ${userId} connected`);
    } catch (err) {
      console.error('WS Auth failed:', err);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    for (const [userId, socketId] of this.userSocketMap.entries()) {
      if (socketId === client.id) {
        this.userSocketMap.delete(userId);
        console.log(`✗ User ${userId} disconnected`);
        break;
      }
    }
  }

  sendNotificationToUser(userId: string, notification: any) {
    const socketId = this.userSocketMap.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('notification', notification);
    }
  }

  broadcast(notification: any) {
    this.server.emit('notification', notification);
  }
}
