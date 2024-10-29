const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psprdcom = require("../controllers/psprdcom-controller");

// @route   GET api/psprdcom/find-one
// @desc    Find OTP Parameter
// @access  Private
router.get("/detail", authenticateRoute, psprdcom.findOne);

// @route   GET api/psprdcom/list
// @desc    List OTP Parameter
// @access  Private
router.get("/list", authenticateRoute, psprdcom.list);

// @route   POST api/psprdcom/create
// @desc    Create OTP Parameter
// @access  Private
router.post("/create", authenticateRoute, psprdcom.create);

// @route   POST api/psprdcom/delete
// @desc    Delete OTP Parameter
// @access  Private
router.post("/delete", authenticateRoute, psprdcom.delete);

// @route   POST api/psprdcom/update
// @desc    Update OTP Parameter
// @access  Private
router.post("/update", authenticateRoute, psprdcom.update);

module.exports = router;