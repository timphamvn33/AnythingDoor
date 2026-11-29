import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';
import type { OrderEvent } from './order-events';

// In-process event bus; the websocket gateway and RabbitMQ publisher subscribe to it.
@Injectable()
export class OrderEventsService {
  private readonly subject = new Subject<OrderEvent>();
  readonly events$ = this.subject.asObservable();

  publish(event: Omit<OrderEvent, 'at'>) {
    this.subject.next({ ...event, at: new Date().toISOString() });
  }
}
