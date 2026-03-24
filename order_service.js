const express = require('express');
const app = express();

app.use(require('cors')());
app.use(express.json());

const db = require('./db');
const amqp = require('amqplib');

let connection, channel, exchange;
(async () => {
    connection = await amqp.connect('amqp://localhost');
    channel = await connection.createChannel();
    exchange = 'topic_exchange';
    await channel.assertExchange(exchange, 'topic', { durable: true });
})();


app.get('/orders/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const order = await db.Order.findById(id);
        res.status(200).json({ status: order?.status || 'order not found' });
    }
    catch (err) {
        res.status(500).json({ error: err });
        console.log(err);
    }
});

app.post('/orders', async (req, res) => {
    try {
        const { username, product, quantity } = req.body;
        const order = await db.Order.create({ status: 'NEW', username: username, product: product, quantity: quantity });

        channel.publish(exchange, 'order.created', Buffer.from(JSON.stringify(order)), { persistent: true });

        res.status(200).json({ order_id: order._id });
    }
    catch (err) {
        res.status(500).json({ error: err });
        console.log(err);
    }
});


app.listen(3000, () => {
    console.log(`Server running: http://127.0.0.1:3000`);
});
