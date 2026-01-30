const asyncHandler = require('express-async-handler');
const Transaction = require('../models/Transaction');

// @desc    Get transactions
// @route   GET /api/transactions
// @access  Private
const getTransactions = asyncHandler(async (req, res) => {
    const { type } = req.query;
    let query = { user: req.user.id };

    if (type) {
        query.type = type;
    }

    const transactions = await Transaction.find(query).sort({ date: -1 });

    res.status(200).json({
        success: true,
        count: transactions.length,
        transactions
    });
});

// @desc    Set transaction
// @route   POST /api/transactions
// @access  Private
const setTransaction = asyncHandler(async (req, res) => {
    const { type, category, amount, description, date } = req.body;

    if (!type || !category || !amount || !description || !date) {
        res.status(400);
        throw new Error('Please add all fields');
    }

    const transaction = await Transaction.create({
        user: req.user.id,
        type,
        category,
        amount,
        description,
        date
    });

    res.status(201).json(transaction);
});

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private
const updateTransaction = asyncHandler(async (req, res) => {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
        res.status(404);
        throw new Error('Transaction not found');
    }

    // Check for user
    if (!req.user) {
        res.status(401);
        throw new Error('User not found');
    }

    // Make sure the logged in user matches the transaction user
    if (transaction.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    const updatedTransaction = await Transaction.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
    );

    res.status(200).json(updatedTransaction);
});

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = asyncHandler(async (req, res) => {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
        res.status(404);
        throw new Error('Transaction not found');
    }

    // Check for user
    if (!req.user) {
        res.status(401);
        throw new Error('User not found');
    }

    // Make sure the logged in user matches the transaction user
    if (transaction.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    await transaction.deleteOne();

    res.status(200).json({ id: req.params.id });
});

// @desc    Get analytics
// @route   GET /api/transactions/analytics
// @access  Private
const getAnalytics = asyncHandler(async (req, res) => {
    // Basic aggregation for analytics based on categories and types
    // Filter by year/month if provided in query, defaulting to current if needed or all time?
    // Frontend passes filter object usually.

    // For simplicity, we aggregate all unless filters provided
    const matchStage = { user: req.user._id };

    if (req.query.year) {
        const startDate = new Date(req.query.year, req.query.month ? req.query.month - 1 : 0, 1);
        const endDate = new Date(req.query.year, req.query.month ? req.query.month : 12, 0); // Last day of month or year
        matchStage.date = {
            $gte: startDate,
            $lte: endDate
        };
    }

    const analytics = await Transaction.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: {
                    type: "$type",
                    category: "$category"
                },
                total: { $sum: "$amount" },
                count: { $sum: 1 }
            }
        }
    ]);

    res.status(200).json(analytics);
});

module.exports = {
    getTransactions,
    setTransaction,
    updateTransaction,
    deleteTransaction,
    getAnalytics
};
