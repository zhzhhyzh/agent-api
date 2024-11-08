const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psconmas = require("../controllers/psconmas-controller");

// @route   GET api/psconmas/find-one
// @desc    Find Contract
// @access  Private
router.get("/detail", authenticateRoute, psconmas.findOne);

// @route   GET api/psconmas/list
// @desc    List Contract
// @access  Private
router.get("/list", authenticateRoute, psconmas.list);

// @route   POST api/psconmas/create
// @desc    Create Contract
// @access  Private
router.post("/create", authenticateRoute, psconmas.create);

// @route   POST api/psconmas/delete
// @desc    Contract Delete
// @access  Private
router.post("/delete", authenticateRoute, psconmas.delete);

// @route   POST api/psconmas/update
// @desc    Contract Update
// @access  Private
router.post("/update", authenticateRoute, psconmas.update);

module.exports = router;
