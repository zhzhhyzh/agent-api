const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psddtpar = require("../controllers/psddtpar-controller");

// @route   GET api/psddtpar/find-one
// @desc    Find Deal Date Parameter
// @access  Private
router.get("/detail", authenticateRoute, psddtpar.findOne);

// @route   GET api/psddtpar/list
// @desc    List Deal Date Parameter
// @access  Private
router.get("/list", authenticateRoute, psddtpar.list);

// @route   POST api/psddtpar/create
// @desc    Create Deal Date Parameter
// @access  Private
router.post("/create", authenticateRoute, psddtpar.create);

// @route   POST api/psddtpar/delete
// @desc    Delete Deal Date Parameter
// @access  Private
router.post("/delete", authenticateRoute, psddtpar.delete);

// @route   POST api/psddtpar/update
// @desc    Update Deal Date Parameter
// @access  Private
router.post("/update", authenticateRoute, psddtpar.update);


module.exports = router;
