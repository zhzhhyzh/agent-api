// Import
const db = require("../models");
const _ = require("lodash");
const { v4: uuidv4 } = require('uuid');
const dayjs = require('dayjs')

// Table File
const psagtinc = db.psagtinc;
const psmbrprf = db.psmbrprf;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");
const general = require("../common/general");

// Input Validation
const validatePsagtinc = require("../validation/psagtinc-validation");

exports.list = async (req, res) => {
  if (!req.query.id && _.isEmpty(req.query.id)) {
    return returnError(req, 500, "RECORDIDISREQUIRED", res);
  }

  let limit = 10;
  if (req.query.limit) limit = req.query.limit;

  let from = 0;
  if (!req.query.page) from = 0;
  else from = parseInt(req.query.page) * parseInt(limit);

  let option = {};


  option.psmbruid = req.query.id;

  if (req.query.status && !_.isEmpty(req.query.status)) {
    option.psincsts = req.query.status;
  }

  if (req.query.type && !_.isEmpty(req.query.type)) {
    option.psinctyp = req.query.type;
  }

  if (req.query.from && !_.isEmpty("" + req.query.from)) {
    let fromDate = new Date(req.query.from);
    fromDate.setHours(0, 0, 0, 0);
    if (!_.isNaN(fromDate.getTime())) {
      if (req.query.to && !_.isEmpty("" + req.query.to)) {
        let toDate = new Date(req.query.to);
        toDate.setHours(23, 59, 59, 999);
        if (!_.isNaN(toDate.getTime())) {
          option.psincdat = {
            [Op.and]: [{ [Op.gte]: fromDate }, { [Op.lte]: toDate }],
          };
        } else {
          option.psincdat = {
            [Op.gte]: fromDate,
          };
        }
      } else {
        option.psincdat = {
          [Op.gte]: fromDate,
        };
      }
    }
  } else if (req.query.to && !_.isEmpty("" + req.query.to)) {
    let toDate = new Date(req.query.to);
    toDate.setHours(23, 59, 59, 999);
    if (!_.isNaN(toDate.getTime())) {
      option.psincdat = {
        [Op.lte]: toDate,
      };
    }
  }



  const { count, rows } = await psagtinc.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    raw: true,
    attributes: [
      ["psincref", "id"],
      "psmbruid",
      "psincrmk",
      "psincdat",
      "psincamt",
      "psincsts",
      "psincdsc",
      "psinctyp",
      "psincref",
    ],
    order: [["psincdat", "asc"]],
  });

  let newRows = [];
  for (var i = 0; i < rows.length; i++) {
    let obj = rows[i];


    if (!_.isEmpty(obj.psincsts)) {
      let description = await common.retrieveSpecificGenCodes(
        req,
        "YESORNO",
        obj.psincsts
      );
      obj.psincstsdsc =
        description.prgedesc && !_.isEmpty(description.prgedesc)
          ? description.prgedesc
          : "";
    }

    if (!_.isEmpty(obj.psinctyp)) {
      let description = await common.retrieveSpecificGenCodes(
        req,
        "INCTYP",
        obj.psinctyp
      );
      obj.psinctypdsc =
        description.prgedesc && !_.isEmpty(description.prgedesc)
          ? description.prgedesc
          : "";
    }

    newRows.push(obj);
  }

  if (count > 0)
    return returnSuccess(
      200,
      {
        total: count,
        data: newRows,
        extra: { file: "psagtinc", key: ["psincref"] },
      },
      res
    );
  else return returnSuccess(200, { total: 0, data: [] }, res);
};

exports.findOne = async (req, res) => {
  const id = req.query.id ? req.query.id : "";
  if (id == "") return returnError(req, 500, "RECORDIDISREQUIRED", res);
  psagtinc
    .findOne({ where: { psincref: id }, raw: true })
    .then(async (obj) => {
      if (obj) {

        if (!_.isEmpty(obj.psincsts)) {
          let description = await common.retrieveSpecificGenCodes(
            req,
            "YESORNO",
            obj.psincsts
          );
          obj.psincstsdsc =
            description.prgedesc && !_.isEmpty(description.prgedesc)
              ? description.prgedesc
              : "";
        }

        if (!_.isEmpty(obj.psinctyp)) {
          let description = await common.retrieveSpecificGenCodes(
            req,
            "INCTYP",
            obj.psinctyp
          );
          obj.psinctypdsc =
            description.prgedesc && !_.isEmpty(description.prgedesc)
              ? description.prgedesc
              : "";
        }

        return returnSuccess(200, obj, res);
      } else return returnError(req, 500, "NORECORDFOUND", res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.create = async (req, res) => {
  //Validation
  const { errors, isValid } = validatePsagtinc(req.body, "A");
  if (!isValid) return returnError(req, 400, errors, res);

  // Duplicate Check
  psagtinc
    .findOne({
      where: {
        psmbruid: req.body.psmbruid,
        psinctyp: req.body.psinctyp,
        psincdat: req.body.psincdat,
      },
      raw: true,
    })
    .then(async (trnscd) => {
      if (trnscd)
        return returnError(req, 400, { psagtinc: "RECORDEXISTS" }, res);
      else {
        let ddlErrors = {};
        let err_ind = false;

        let member = await psmbrprf.findOne({
          where: {
            psmbruid: req.body.psmbruid
          }, raw: true
        });
        if (!member) {
          ddlErrors.psmbruid = "INVALIDDATAVALUE";
          err_ind = true;
        }
        let aff1 = await common.retrieveSpecificGenCodes(
          req,
          "YESORNO",
          req.body.psincsts
        );
        if (!aff1 || !aff1.prgedesc) {
          ddlErrors.psincsts = "INVALIDDATAVALUE";
          err_ind = true;
        }

        let trntype = await common.retrieveSpecificGenCodes(
          req,
          "INCTYP",
          req.body.psinctyp
        );
        if (!trntype || !trntype.prgedesc) {
          ddlErrors.psinctyp = "INVALIDDATAVALUE";
          err_ind = true;
        }

        if (err_ind) return returnError(req, 400, ddlErrors, res);
        else {
          psagtinc
            .create({
              psmbruid: req.body.psmbruid,
              psincdsc: req.body.psincdsc,
              psincrmk: req.body.psincrmk,
              psincdat: req.body.psincdat,
              psincamt: req.body.psincamt,
              psincsts: req.body.psincsts,
              psinctyp: req.body.psinctyp,
              psincref: uuidv4(),
              crtuser: req.user.psusrunm,
              mntuser: req.user.psusrunm,
            })
            .then(async (data) => {
              let created = data.get({ plain: true });
              let temp = dayjs(created.psincdat).format('DD/MM/YYYY HH:mm');
              common.writeMntLog(
                "psagtinc",
                null,
                null,
                created.psmbruid + '-' + created.psinctyp + "-" + temp,
                "A",
                req.user.psusrunm,
                "", created.psmbruid + '-' + created.psinctyp + "-" + temp);
              return returnSuccessMessage(req, 200, "RECORDCREATED", res);
            })
            .catch((err) => {
              console.log(err);
              return returnError(req, 500, "UNEXPECTEDERROR", res);
            });
        }
      }
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.update = async (req, res) => {
  const id = req.body.id ? req.body.id : "";
  if (id == "") return returnError(req, 500, "RECORDIDISREQUIRED", res);

  //Validation
  const { errors, isValid } = validatePsagtinc(req.body, "C");
  if (!isValid) return returnError(req, 400, errors, res);

  await psagtinc
    .findOne({
      where: {
        psincref: id,
      },
      raw: true,
      attributes: {
        exclude: ["createdAt", "crtuser", "mntuser"],
      },
    })
    .then(async (data) => {
      if (data) {
        if (isNaN(new Date(req.body.updatedAt)) || (new Date(data.updatedAt).getTime() !== new Date(req.body.updatedAt).getTime())) return returnError(req, 500, "RECORDOUTOFSYNC", res)

        let ddlErrors = {};
        let err_ind = false;

        let aff1 = await common.retrieveSpecificGenCodes(
          req,
          "YESORNO",
          req.body.psincsts
        );
        if (!aff1 || !aff1.prgedesc) {
          ddlErrors.psincsts = "INVALIDDATAVALUE";
          err_ind = true;
        }


        let trntype = await common.retrieveSpecificGenCodes(
          req,
          "INCTYP",
          req.body.psinctyp
        );
        if (!trntype || !trntype.prgedesc) {
          ddlErrors.psinctyp = "INVALIDDATAVALUE";
          err_ind = true;
        }


        if (err_ind) return returnError(req, 400, ddlErrors, res);

        psagtinc
          .update(
            {
              psincrmk: req.body.psincrmk,
              psincamt: req.body.psincamt,
              psincdsc: req.body.psincdsc,
              psincsts: req.body.psincsts,
              mntuser: req.user.psusrunm,
            },
            {
              where: {
                id: data.id,
              },
            }
          )
          .then(async () => {
            common.writeMntLog(
              "psagtinc",
              data,
              await psagtinc.findByPk(data.id, { raw: true }),
              data.psmbruid + '-' + data.psinctyp + "-" + dayjs(data.psincdat).format('DD/MM/YYYY HH:mm'),
              "C",
              req.user.psusrunm
            );
            return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
          });
      } else return returnError(req, 500, "NORECORDFOUND", res);
    })
    .catch((err) => {
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.delete = async (req, res) => {
  const id = req.body.id ? req.body.id : "";
  if (id == "") return returnError(req, 500, "RECORDIDISREQUIRED", res);

  await psagtinc
    .findOne({
      where: {
        psincref: id,
      },
      raw: true,
    })
    .then((trnscd) => {
      if (trnscd) {
        psagtinc
          .destroy({
            where: { id: trnscd.id },
          })
          .then(() => {
            common.writeMntLog(
              "psagtinc",
              null,
              null,
              trnscd.psmbruid + '-' + trnscd.psinctyp + "-" + dayjs(trnscd.psincdat).format('DD/MM/YYYY HH:mm'),
              "D",
              req.user.psusrunm,
              "",
              trnscd.psmbruid + '-' + trnscd.psinctyp + "-" + dayjs(trnscd.psincdat).format('DD/MM/YYYY HH:mm')
            );
            return returnSuccessMessage(req, 200, "RECORDDELETED", res);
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
