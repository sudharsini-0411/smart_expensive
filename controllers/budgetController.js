const asyncHandler = require('express-async-handler');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

// @desc    Get budgets
// @route   GET /api/budgets
// @access  Private
const getBudgets = asyncHandler(async (req, res) => {
    const budgets = await Budget.find({ user: req.user.id });

    res.status(200).json(budgets);
});

// @desc    Set budget
// @route   POST /api/budgets
// @access  Private
const setBudget = asyncHandler(async (req, res) => {
    const { category, amount, period } = req.body;

    if (!category || !amount) {
        res.status(400);
        throw new Error('Please add all fields');
    }

    const budget = await Budget.create({
        user: req.user.id,
        category,
        amount,
        period: period || 'monthly',
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear()
    });

    res.status(201).json(budget);
});

// @desc    Update budget
// @route   PUT /api/budgets/:id
// @access  Private
const updateBudget = asyncHandler(async (req, res) => {
    const budget = await Budget.findById(req.params.id);

    if (!budget) {
        res.status(404);
        throw new Error('Budget not found');
    }

    if (!req.user) {
        res.status(401);
        throw new Error('User not found');
    }

    if (budget.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    const updatedBudget = await Budget.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
    });

    res.status(200).json(updatedBudget);
});

// @desc    Delete budget
// @route   DELETE /api/budgets/:id
// @access  Private
const deleteBudget = asyncHandler(async (req, res) => {
    const budget = await Budget.findById(req.params.id);

    if (!budget) {
        res.status(404);
        throw new Error('Budget not found');
    }

    if (!req.user) {
        res.status(401);
        throw new Error('User not found');
    }

    if (budget.user.toString() !== req.user.id) {
        res.status(401);
        throw new Error('User not authorized');
    }

    await budget.deleteOne();

    res.status(200).json({ id: req.params.id });
});

// @desc    Get budget alerts
// @route   GET /api/budgets/alerts
// @access  Private
const getAlerts = asyncHandler(async (req, res) => {
    // 1. Get current month/year
    const date = new Date();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    // 2. Get all budgets for user
    const budgets = await Budget.find({ user: req.user.id }); // Assuming monthly for now as simplication

    // 3. Get total expenses for this month grouped by category
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const expenses = await Transaction.aggregate([
        {
            $match: {
                user: req.user._id,
                type: 'expense',
                date: { $gte: startDate, $lte: endDate }
            }
        },
        {
            $group: {
                _id: "$category",
                total: { $sum: "$amount" }
            }
        }
    ]);

    // 4. Compare and generate alerts
    const alerts = [];

    budgets.forEach(budget => {
        const expense = expenses.find(e => e._id === budget.category);
        const spent = expense ? expense.total : 0;
        const percentage = (spent / budget.amount) * 100;

        if (percentage >= 80) {
            alerts.push({
                category: budget.category,
                spent,
                budgetAmount: budget.amount,
                percentage: parseFloat(percentage.toFixed(1)),
                exceeded: percentage > 100
            });
        }
    });

    res.status(200).json(alerts);
});

module.exports = {
    getBudgets,
    setBudget,
    updateBudget,
    deleteBudget,
    getAlerts
};
