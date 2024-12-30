const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psmbrprm = require("../controllers/psmbrprm-controller");

// @route   GET api/psmbrprm/find-one
// @desc    Find Promotion Detail
// @access  Private
router.get("/detail", authenticateRoute, psmbrprm.findOne);

// @route   GET api/psmbrprm/list
// @desc    List Promotion History
// @access  Private
router.get("/list", authenticateRoute, psmbrprm.list);

// @route   GET api/psmbrprm/list_sales
// @desc    List Promotion Sales
// @access  Private
router.get("/list_sales", authenticateRoute, psmbrprm.list_sales);

// @route   GET api/psmbrprm/list_promotions
// @desc    List Promoted Downlines
// @access  Private
router.get("/list_promotions", authenticateRoute, psmbrprm.list_promotions);

// @route   GET api/psmbrprm/list_recruits
// @desc    List Recruited Downlines
// @access  Private
router.get("/list_recruits", authenticateRoute, psmbrprm.list_recruitments);

// @route   POST api/psmbrprm/update
// @desc    Contract Update
// @access  Private
router.post("/update", authenticateRoute, psmbrprm.update);

module.exports = router;
