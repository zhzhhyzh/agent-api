const express = require('express');
const router = express.Router();
const _ = require("lodash");

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const pscurrat = require("../controllers/pscurrat-controller");

// @route   GET api/pscurrat/find-one
// @desc    Find Transaction Parameter
// @access  Private
router.get("/detail", authenticateRoute, pscurrat.findOne);

// @route   GET api/pscurrat/list
// @desc    List Transaction Parameter
// @access  Private
router.get("/list", authenticateRoute, pscurrat.list);

// @route   POST api/pscurrat/create
// @desc    Create Transaction Parameter
// @access  Private
router.post("/create", authenticateRoute, pscurrat.create);

// @route   POST api/pscurrat/update
// @desc    Update Transaction Parameter
// @access  Private
router.post("/update", authenticateRoute, pscurrat.update);

// @route   POST api/pscurrat/delete
// @desc    Delete System Parameter
// @access  Private
router.post("/delete", authenticateRoute, pscurrat.delete);

module.exports = router;
