const amqp = require('amqplib');
const db = require('./db');

async function main() {
    const connection = await amqp.connect('amqp://localhost');
    const channel = await connection.createChannel();

    const exchange = 'topic_exchange';
    await channel.assertExchange(exchange, 'topic', { durable: true });

    const queue = 'payment_queue';
    await channel.assertQueue(queue, {
        durable: true,
        arguments: { 'x-queue-type': 'quorum' }
    });

    await channel.bindQueue(queue, exchange, 'order.created');

    channel.consume(queue, async function (msg) {
        const success = Math.random() < .5;

        await db.Payment.create({
            success: success,
            order_id: JSON.parse(msg.content.toString())._id
        });
        
        if (success)
            channel.publish(exchange, 'payment.success', msg.content, { persistent: true });
        else
            channel.publish(exchange, 'payment.failed', msg.content, { persistent: true });

        channel.ack(msg);
    }, {
        noAck: false
    });
}

main();