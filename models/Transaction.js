const mongoose = require('mongoose');

const transactionSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    type: {
        type: String, // 'income' or 'expense'
        required: [true, 'Please add a type']
    },
    category: {
        type: String,
        required: [true, 'Please add a category']
    },
    amount: {
        type: Number,
        required: [true, 'Please add an amount']
    },
    description: {
        type: String,
        required: [true, 'Please add a description']
    },
    date: {
        type: Date,
        required: [true, 'Please add a date']
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Transaction', transactionSchema);
