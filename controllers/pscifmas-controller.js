// Import
const db = require("../models");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const _ = require("lodash");

// Table File
const pscifmas = db.pscifmas;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");

// Input Validation
const validateCifmasInput = require("../validation/pscifmas-validation");

exports.list = async (req, res) => {
  let limit = 10;
  if (req.query.limit) limit = req.query.limit;

  let from = 0;
  if (!req.query.page) from = 0;
  else from = parseInt(req.query.page) * parseInt(limit);

  let option = {};
  if (!_.isEmpty(req.query.search)) {
    option = {
      [Op.or]: [
        { pscifuid: { [Op.like]: "%" + req.query.search + "%" } },
        { pscifnme: { [Op.like]: "%" + req.query.search + "%" } },
        { pscifidn: { [Op.like]: "%" + req.query.search + "%" } },
      ],
    };
  }
  if (!_.isEmpty(req.query.psciftyp)) option.psciftyp = req.query.psciftyp;

  const { count, rows } = await pscifmas.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    order: [["pscifuid", "ASC"]],
    raw: true,
  });

  if (count > 0) return returnSuccess(200, { total: count, data: rows }, res);
  else return returnSuccess(200, { total: 0, data: [] }, res);
};

exports.findOne = async (req, res) => {
  if (!req.query.id) return returnError(req, 400, "RECORDISREQUIRED", res);
  else {
    pscifmas
      .findOne({
        where: {
          pscifuid: req.query.id,
        },
        raw: true,
      })
      .then(async (data) => {
        if (data) {
          return returnSuccess(200, data, res);
        } else return returnError(req, 400, "NORECORDFOUND", res);
      })
      .catch((err) => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  }
};

exports.create = async (req, res) => {
  // Validation
  const { errors, isValid } = validateCifmasInput(req.body, "A");
  if (!isValid) return returnError(req, 400, errors, res);
  // Retrieve Application Start Sequence
  let sqn = await common.retrieveSpecificGenCodes(req, "CIF", "SEQN");
  if (!sqn || _.isEmpty(sqn.prgedesc)) sqn = "1000";
  else sqn = sqn.prgedesc;

  // Generate Application ID
  let next_sqn = await common.getNextRunning("CIF");
  if (!next_sqn || _.isEmpty("" + next_sqn)) next_sqn = sqn;
  else next_sqn = next_sqn;
  const newCustomer = {
    pscifuid: next_sqn,
    pscifnme: req.body.pscifnme,
    pscifidn: req.body.pscifidn,
    pscifidt: req.body.pscifidt,
    pscifphn: req.body.pscifphn,
    pscifeml: req.body.pscifeml,
    pscifrmk: req.body.pscifrmk || "",
    psciftyp: req.body.psciftyp,
    crtuser: req.user.psusrunm,
  };

  pscifmas
    .create(newCustomer)
    .then((data) => {
      const created = data.get({ plain: true });
      common.writeMntLog(
        "pscifmas",
        null,
        null,
        created.pscifuid,
        "A",
        req.user.psusrunm,
        "",
        created.pscifuid
      );
      return returnSuccessMessage(req, 200, "RECORDCREATED", res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.update = async (req, res) => {
  if (!req.body.pscifuid)
    return returnError(req, 500, "RECORDIDISREQUIRED", res);
  const { errors, isValid } = validateCifmasInput(req.body, "C");
  if (!isValid) return returnError(req, 400, errors, res);

  await pscifmas
    .findOne({
      where: { pscifuid: req.body.pscifuid },
      raw: true,
      attributes: { exclude: ["mntuser", "createdAt"] },
    })
    .then(async (customer) => {
      if (customer) {
        if (
          isNaN(new Date(req.body.updatedAt)) ||
          new Date(customer.updatedAt).getTime() !==
            new Date(req.body.updatedAt).getTime()
        ) {
          return returnError(req, 500, "RECORDOUTOFSYNC", res);
        }

        const updatedCustomer = {
          pscifnme: req.body.pscifnme,
          pscifidn: req.body.pscifidn,
          pscifidt: req.body.pscifidt,
          pscifphn: req.body.pscifphn,
          pscifeml: req.body.pscifeml,
          pscifrmk: req.body.pscifrmk,
          psciftyp: req.body.psciftyp,
          mntuser: req.user.psusrunm,
        };

        pscifmas
          .update(updatedCustomer, {
            where: { pscifuid: customer.pscifuid },
            returning: true,
            plain: true,
          })
          .then(async () => {
            common.writeMntLog(
              "pscifmas",
              customer,
              await pscifmas.findByPk(customer.pscifuid, { raw: true }),
              customer.pscifuid,
              "C",
              req.user.psusrunm
            );
            return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
          })
          .catch((err) => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          });
      } else return returnError(req, 500, "NORECORDFOUND", res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.delete = (req, res) => {
  const id = req.body.id;
  pscifmas
    .findOne({
      where: {
        pscifuid: id,
      },
      raw: true,
    })
    .then((found) => {
      if (found) {
        pscifmas
          .destroy({
            where: { pscifuid: found.pscifuid },
          })
          .then(() => {
            common.writeMntLog(
              "pscifmas",
              null,
              null,
              found.pscifuid,
              "D",
              req.user.psusrunm,
              "",
              found.pscifuid
            );
            return returnSuccessMessage(req, 200, "RECORDDELETED", res);
          })
          .catch((err) => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          });
      } else return returnError(req, 400, { id: "NORECORDFOUND" }, res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};
