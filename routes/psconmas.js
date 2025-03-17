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

// @route   GET api/psconmas/document_detail
// @desc    Find psconmas Document
// @access  Private
router.get("/document_detail", authenticateRoute, psconmas.document_detail);

// @route   GET api/psconmas/list_documents
// @desc    List psconmas Documents
// @access  Private
router.get("/list_documents", authenticateRoute, psconmas.list_documents);

// @route   POST api/psconmas/update_document
// @desc    Create psconmas
// @access  Private
router.post("/update_document", authenticateRoute, psconmas.update_document);

// @route   POST api/psconmas/delete
// @desc    psconmas Document Delete
// @access  Private
router.post("/delete_document", authenticateRoute, psconmas.delete_document);

// @route   POST api/psconmas/upload_document
// @desc    psconmas Update
// @access  Private
router.post("/upload_document", authenticateRoute, psconmas.upload_document);

// @route   POST api/psconmas/approval
// @desc   psconmas Approval
// @access  Private
router.post("/approval", authenticateRoute, psconmas.approval);

module.exports = router;
