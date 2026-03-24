const mongoose = require('mongoose');

const connection_string = ''

mongoose.connect(connection_string)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('Could not connect to MongoDB', err));


const orderSchema = new mongoose.Schema({
    status: { type: String, enum: ['NEW', 'PAID', 'CANCELLED'] },
    username: String,
    product: String,
    quantity: Number
});
const Order = mongoose.model('Order', orderSchema);

const paymentSchema = new mongoose.Schema({
    order_id: String,
    success: Boolean
});
const Payment = mongoose.model('Payment', paymentSchema);


module.exports = {
    Order,
    Payment,
}