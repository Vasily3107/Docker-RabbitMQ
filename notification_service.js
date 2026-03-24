const amqp = require('amqplib');

async function main() {
    const connection = await amqp.connect('amqp://localhost');
    const channel = await connection.createChannel();

    const exchange = 'topic_exchange';
    await channel.assertExchange(exchange, 'topic', { durable: true });

    const queue_success = 'payment_success_queue';
    await channel.assertQueue(queue_success, {
        durable: true,
        arguments: { 'x-queue-type': 'quorum' }
    });
    const queue_failed = 'payment_failed_queue';
    await channel.assertQueue(queue_failed, {
        durable: true,
        arguments: { 'x-queue-type': 'quorum' }
    });

    await channel.bindQueue(queue_success, exchange, 'payment.success');
    await channel.bindQueue(queue_failed, exchange, 'payment.failed');

    console.log('Service started');
    channel.consume(queue_success, function (msg) {
        const order = JSON.parse(msg.content.toString());
        console.log(`Payment success. Order: ${JSON.stringify(order)}`);
        channel.ack(msg);
    }, {
        noAck: false
    });
    channel.consume(queue_failed, function (msg) {
        const order = JSON.parse(msg.content);
        console.log(`Payment failed. Order: ${JSON.stringify(order)}`);
        channel.ack(msg);
    }, {
        noAck: false
    });
}

main();