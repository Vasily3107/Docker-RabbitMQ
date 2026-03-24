const amqp = require('amqplib');
const db = require('./db.js');

async function main() {
    const connection = await amqp.connect('amqp://localhost');
    const channel = await connection.createChannel();

    const exchange = 'topic_exchange';
    await channel.assertExchange(exchange, 'topic', { durable: true });

    const queue_success = 'payment_success_queue_status';
    await channel.assertQueue(queue_success, {
        durable: true,
        arguments: { 'x-queue-type': 'quorum' }
    });
    const queue_failed = 'payment_failed_queue_status';
    await channel.assertQueue(queue_failed, {
        durable: true,
        arguments: { 'x-queue-type': 'quorum' }
    });

    await channel.bindQueue(queue_success, exchange, 'payment.success');
    await channel.bindQueue(queue_failed, exchange, 'payment.failed');

    channel.consume(queue_success, async function (msg) {
        const order = JSON.parse(msg.content.toString());
        await db.Order.findByIdAndUpdate(order._id, { status: 'PAID' });
        channel.ack(msg);
    }, {
        noAck: false
    });
    channel.consume(queue_failed, async function (msg) {
        const order = JSON.parse(msg.content.toString());
        await db.Order.findByIdAndUpdate(order._id, { status: 'CANCELLED' });
        channel.ack(msg);
    }, {
        noAck: false
    });
}

main();