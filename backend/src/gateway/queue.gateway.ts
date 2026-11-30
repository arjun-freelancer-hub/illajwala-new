import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

export interface QueueUpdatePayload {
  doctorId: string;
  appointmentDate: string;
  currentToken: number;
  delayMinutes: number;
  totalWaiting: number;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class QueueGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('joinQueueRoom')
  handleJoinRoom(@MessageBody() roomKey: string, @ConnectedSocket() client: Socket) {
    if (typeof roomKey === 'string' && roomKey.trim()) {
      client.join(roomKey.trim());
    }
  }

  emitQueueUpdate(roomKey: string, payload: QueueUpdatePayload) {
    if (this.server) {
      this.server.to(roomKey).emit('queueUpdated', payload);
    }
  }
}
