const express = require('express');
const { authenticate } = require('passport');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');

// -- Load Controller -- //
const dashboard = require("../controllers/dashboard-controller");

// @route   GET api/dashboard/main
// @desc    Get Main Dashboard
// @access  Public
router.get("/main", authenticateRoute, dashboard.main);

// @route   GET api/dashboard/getTop10PersonsBySales
// @desc    getTop10PersonsBySales
// @access  Public
router.get("/getTop10PersonsBySales", authenticateRoute, dashboard.getTop10PersonsBySales);

// @route   GET api/dashboard/getMonthlySalesForPast12MonthsWithDescription
// @desc    getMonthlySalesForPast12MonthsWithDescription
// @access  Public
router.get("/getMonthlySalesForPast12MonthsWithDescription", authenticateRoute, dashboard.getMonthlySalesForPast12MonthsWithDescription);

// @route   GET api/dashboard/getTotalCommissionPaidByMonthInPast12Months
// @desc    getTotalCommissionPaidByMonthInPast12Months
// @access  Public
router.get("/getTotalCommissionPaidByMonthInPast12Months", authenticateRoute, dashboard.getTotalCommissionPaidByMonthInPast12Months);



module.exports = router;