const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const pscifmas = require("../controllers/pscifmas-controller");

// @route   GET api/pscifmas/find-one
// @desc    Find Contract
// @access  Private
router.get("/detail", authenticateRoute, pscifmas.findOne);

// @route   GET api/pscifmas/list
// @desc    List Contract
// @access  Private
router.get("/list", authenticateRoute, pscifmas.list);

// @route   POST api/pscifmas/create
// @desc    Create Contract
// @access  Private
router.post("/create", authenticateRoute, pscifmas.create);

// @route   POST api/pscifmas/delete
// @desc    Contract Delete
// @access  Private
router.post("/delete", authenticateRoute, pscifmas.delete);

// @route   POST api/pscifmas/update
// @desc    Contract Update
// @access  Private
router.post("/update", authenticateRoute, pscifmas.update);

module.exports = router;
