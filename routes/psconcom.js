const express = require('express');
const router = express.Router();

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const psconcom = require("../controllers/psconcom-controller");

// @route   GET api/psconcom/list_group_com
// @desc    List Group Commission
// @access  Private
router.get("/list_group_com", authenticateRoute, psconcom.list_group_com);

// @route   GET api/psconcom/list_personal_com
// @desc    List Personal Commission
// @access  Private
router.get("/list_personal_com", authenticateRoute, psconcom.list_personal_com);



module.exports = router;
