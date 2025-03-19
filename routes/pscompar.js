const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const pscompar = require("../controllers/pscompar-controller");

// @route   GET api/pscompar/find-one
// @desc    Find General Code
// @access  Private
router.get("/detail", authenticateRoute, pscompar.findOne);

// @route   GET api/pscompar/list
// @desc    List General Code
// @access  Private
router.get("/list", authenticateRoute, pscompar.list);

// @route   POST api/pscompar/create
// @desc    Create General Code
// @access  Private
router.post("/create", authenticateRoute, pscompar.create);

// @route   POST api/pscompar/delete
// @desc    General Code Delete
// @access  Private
router.post("/delete", authenticateRoute, pscompar.delete);

// @route   POST api/pscompar/update
// @desc    Contract Update
// @access  Private
router.post("/update", authenticateRoute, pscompar.update);

module.exports = router;
