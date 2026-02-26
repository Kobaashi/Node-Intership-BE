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

  private userSockets = new Map<string, Set<string>>();

  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.query.token;
      const payload = this.jwtService.verify(token, { secret: process.env.JWT_SECRET });

      const userId = payload.sub || payload.userId;
      if (!userId) throw new Error('No userId');

      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }

      this.userSockets.get(userId)!.add(client.id);

      console.log(`✓ User ${userId} connected (socket: ${client.id})`);
    } catch (err) {
      console.error('WS Auth failed:', err);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    for (const [userId, sockets] of this.userSockets.entries()) {
      if (sockets.has(client.id)) {
        sockets.delete(client.id);

        if (sockets.size === 0) {
          this.userSockets.delete(userId);
          console.log(`✗ User ${userId} fully disconnected`);
        } else {
          console.log(
            `✗ Socket ${client.id} disconnected (user ${userId} still has ${sockets.size} active socket(s))`,
          );
        }
        break;
      }
    }
  }

  sendNotificationToUser(userId: string, notification: any) {
    const sockets = this.userSockets.get(userId);

    if (sockets && sockets.size > 0) {
      for (const socketId of sockets) {
        this.server.to(socketId).emit('notification', notification);
      }
      console.log(`📩 Notification sent to user ${userId} via ${sockets.size} socket(s)`);
    }
  }

  broadcast(notification: any) {
    this.server.emit('notification', notification);
  }
}
