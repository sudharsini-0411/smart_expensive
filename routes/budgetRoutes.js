const express = require('express');
const router = express.Router();
const {
    getBudgets,
    setBudget,
    updateBudget,
    deleteBudget,
    getAlerts
} = require('../controllers/budgetController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getBudgets).post(protect, setBudget);
router.get('/alerts', protect, getAlerts);
router.route('/:id').put(protect, updateBudget).delete(protect, deleteBudget);

module.exports = router;
