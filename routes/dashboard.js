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



module.exports = router;