import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Subscription } from 'rxjs';
import * as amqp from 'amqplib';
import { OrderEventsService } from './order-events.service';
import type { OrderEvent } from './order-events';

export const ORDER_EXCHANGE = 'anythingdoor.orders';

// Publishes order events to RabbitMQ so consumers (email, notifications, driver
// dispatch, ...) can work asynchronously. Disabled when RABBITMQ_URL is unset.
@Injectable()
export class OrderQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderQueueService.name);
  private connection?: Awaited<ReturnType<typeof amqp.connect>>;
  private channel?: amqp.Channel;
  private subscription?: Subscription;

  constructor(private readonly events: OrderEventsService) {}

  async onModuleInit() {
    const url = process.env.RABBITMQ_URL;
    if (!url) {
      this.logger.log('RABBITMQ_URL not set; order events are not queued');
      return;
    }
    try {
      this.connection = await amqp.connect(url);
      this.connection.on('error', err => this.logger.error(`RabbitMQ error: ${err.message}`));
      this.connection.on('close', () => {
        this.channel = undefined;
      });
      this.channel = await this.connection.createChannel();
      await this.channel.assertExchange(ORDER_EXCHANGE, 'topic', { durable: true });
      this.subscription = this.events.events$.subscribe(event => this.publish(event));
    } catch (err) {
      this.logger.error(`RabbitMQ unavailable, continuing without it: ${(err as Error).message}`);
    }
  }

  private publish(event: OrderEvent) {
    if (!this.channel) return;
    const routingKey = event.status ? `${event.type}.${event.status}` : event.type;
    this.channel.publish(ORDER_EXCHANGE, routingKey, Buffer.from(JSON.stringify(event)), {
      persistent: true,
      contentType: 'application/json',
    });
  }

  async onModuleDestroy() {
    this.subscription?.unsubscribe();
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }
}
