const express = require('express');
const router = express.Router();
const _ = require("lodash");

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psmbrprf = require("../controllers/psmbrprf-controller");

// @route   GET api/psmbrprf/list
// @desc    List Member Profile
// @access  Private
router.get("/list", authenticateRoute, psmbrprf.list);
// @route   GET api/psmbrprf/sales
// @desc    List Member Sales
// @access  Private
router.get("/sales", authenticateRoute, psmbrprf.sales);

// @route   GET api/psmbrprf/detail
// @desc    Find Member Profile
// @access  Private
router.get("/detail", authenticateRoute, psmbrprf.findOne);

// @route   POST api/psmbrprf/update
// @desc    Update Member Profile ( Admin )
// @access  Private
router.post("/update", authenticateRoute, psmbrprf.update);

// @route   GET api/psmbrprf/check_exist
// @desc    Check Member Existence
// @access  Public
router.get("/check_exist", psmbrprf.check_exist);

// @route   POST api/psmbrprf/register
// @desc    Register
// @access  Public
router.post("/register", psmbrprf.register);

// @route   POST api/psmbrprf/update_profile
// @desc    Update Member Profile ( Member )
// @access  Private
router.post("/update_profile", authenticateRoute, psmbrprf.update_profile);

// @route   GET api/psmbrprf/profile
// @desc    Show Member Profile ( Member )
// @access  Private
router.get("/profile", authenticateRoute, psmbrprf.profile);

// @route   GET api/psmbrprf/home
// @desc    Member home
// @access  Private
router.get("/home", authenticateRoute, psmbrprf.home);

module.exports = router;
