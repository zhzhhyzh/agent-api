const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psdsgpar = require("../controllers/psdsgpar-controller");

// @route   GET api/psdsgpar/find-one
// @desc    Find OTP Parameter
// @access  Private
router.get("/detail", authenticateRoute, psdsgpar.findOne);

// @route   GET api/psdsgpar/list
// @desc    List OTP Parameter
// @access  Private
router.get("/list", authenticateRoute, psdsgpar.list);

// @route   POST api/psdsgpar/create
// @desc    Create OTP Parameter
// @access  Private
router.post("/create", authenticateRoute, psdsgpar.create);

// @route   POST api/psdsgpar/delete
// @desc    Delete OTP Parameter
// @access  Private
router.post("/delete", authenticateRoute, psdsgpar.delete);

// @route   POST api/psdsgpar/update
// @desc    Update OTP Parameter
// @access  Private
router.post("/update", authenticateRoute, psdsgpar.update);

module.exports = router;