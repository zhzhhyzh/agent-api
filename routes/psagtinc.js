const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psagtinc = require("../controllers/psagtinc-controller");

// @route   GET api/psagtinc/find-one
// @desc    Find OTP Parameter
// @access  Private
router.get("/detail", authenticateRoute, psagtinc.findOne);

// @route   GET api/psagtinc/list
// @desc    List OTP Parameter
// @access  Private
router.get("/list", authenticateRoute, psagtinc.list);

// @route   POST api/psagtinc/create
// @desc    Create OTP Parameter
// @access  Private
router.post("/create", authenticateRoute, psagtinc.create);

// @route   POST api/psagtinc/delete
// @desc    Delete OTP Parameter
// @access  Private
router.post("/delete", authenticateRoute, psagtinc.delete);

// @route   POST api/psagtinc/update
// @desc    Update OTP Parameter
// @access  Private
router.post("/update", authenticateRoute, psagtinc.update);

module.exports = router;