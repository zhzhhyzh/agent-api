// Import
const db = require("../models");
const _ = require("lodash");

// Table File
const psconmas = db.psconmas;
const psconcom = db.psconcom;
const psconspn = db.psconspn;
const pscifmas = db.pscifmas;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");

// Input Validation
const validatePsconmasInput = require("../validation/psconmas-validation");
const validateCifmasInput = require("../validation/pscifmas-validation");

exports.list = async (req, res) => {
  let limit = 10;
  if (req.query.limit) limit = req.query.limit;

  let from = 0;
  if (!req.query.page) from = 0;
  else from = parseInt(req.query.page) * parseInt(limit);

  let option = {};
  if (req.query.search && !_.isEmpty(req.query.search)) {
    option = {
      [Op.or]: [
        { psconuid: { [Op.eq]: req.query.search } },
        { psconuid: { [Op.like]: "%" + req.query.search + "%" } },
        { psconsts: { [Op.like]: "%" + req.query.search + "%" } },
        { pscontyp: { [Op.like]: "%" + req.query.search + "%" } },
      ],
    };
  }

  const { count, rows } = await psconmas.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    order: [["psconuid", "ASC"]],
    raw: true,
    attributes: [
      "psconuid",
      "psconsts",
      "pscontyp",
      "psconesd",
      "psconexd",
      "pscontmd",
      "pscifuid",
      "psconamt",
      "psprdcde",
      "psconsbd",
      "psconlcd",
    ],
  });

  let newRows = [];
  for (let i = 0; i < rows.length; i++) {
    let obj = rows[i];

    if (!_.isEmpty(obj.psconsts)) {
      let status = await common.retrieveSpecificGenCodes(
        req,
        "CONSTS",
        obj.psconsts
      );
      obj.psconstsdsc = status ? status.prgedesc : "";
    }
    if (!_.isEmpty(obj.pscontyp)) {
      let type = await common.retrieveSpecificGenCodes(
        req,
        "CTXSTS",
        obj.pscontyp
      );
      obj.pscontypdsc = type ? type.prgedesc : "";
    }

    newRows.push(obj);
  }

  if (count > 0)
    return returnSuccess(
      200,
      {
        total: count,
        data: newRows,
        extra: { file: "psconmas", key: ["psconuid"] },
      },
      res
    );
  else return returnSuccess(200, { total: 0, data: [] }, res);
};

exports.findOne = async (req, res) => {
  if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

  psconmas
    .findOne({
      where: { psconuid: req.query.id },
      raw: true,
      attributes: [
        "psconuid",
        "psconsts",
        "pscontyp",
        "psconesd",
        "psconexd",
        "pscontmd",
        "psagtuid",
        "pscifuid",
        "psconamt",
        "psprdcde",
        "psconsbd",
        "psconlcd",
        "updatedAt",
      ],
    })
    .then(async (contract) => {
      if (contract) {
        if (!_.isEmpty(contract.pscontyp)) {
          let type = await common.retrieveSpecificGenCodes(
            req,
            "CTXSTS",
            contract.pscontyp
          );
          contract.pscontypdsc = type ? type.prgedesc : "";
        }
        if (!_.isEmpty(contract.psconsts)) {
          let status = await common.retrieveSpecificGenCodes(
            req,
            "CONSTS",
            contract.psconsts
          );
          contract.psconstsdsc = status ? status.prgedesc : "";
        }

        let concom = await psconcom.findOne({
          where: { psconuid: contract.psconuid },
          raw: true,
        });
        if (concom) contract.psmbruid = concom.psmbruid;

        let conspn = await psconspn.findOne({
          where: { psconuid: contract.psconuid, pspsntyp: "CUS" },
          raw: true,
        });
        if (conspn) {
          contract.pscifuid = conspn.pspsnuid;
          let cifmas = await pscifmas.findOne({
            where: { pscifuid: conspn.pspsnuid },
            raw: true,
          });
          if (cifmas) {
            contract.pscifnme = cifmas.pscifnme;
            contract.pscifnme = cifmas.pscifnme;
            contract.pscifidn = cifmas.pscifidn;
            contract.pscifidt = cifmas.pscifidt;
            contract.pscifphn = cifmas.pscifphn;
            contract.pscifeml = cifmas.pscifeml;
            contract.pscifrmk = cifmas.pscifrmk;
            contract.psciftyp = cifmas.psciftyp;
          }
        }

        return returnSuccess(200, contract, res);
      } else return returnError(req, 500, "NORECORDFOUND", res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.create = async (req, res) => {
  const { errors, isValid } = validatePsconmasInput(req.body, "A");
  if (!isValid) return returnError(req, 400, errors, res);

  psconmas
    .findOne({
      where: { psconuid: req.body.psconuid },
      raw: true,
    })
    .then(async (data) => {
      if (data) return returnError(req, 500, "RECORDEXISTS", res);

      const newContract = {
        psconsts: "N",
        pscomstp: req.body.pscomstp,
        psconrmk: req.body.psconrmk,
        pscontyp: "N",
        psconesd: new Date(),
        pscifuid: req.body.pscifuid,
        psconamt: req.body.psconamt,
        psprdcde: req.body.psprdcde,
        psconsbd: new Date(),
        crtuser: req.user.psusrunm,
        mntuser: req.user.psusrunm,
      };

      const t = await connection.sequelize.transaction();

      let createdCustomer = null;
      psconmas
        .create(newContract, { transaction: t })
        .then(async (data) => {
          if (createCifInd) {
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

            try {
              let customerData = await pscifmas.create(newCustomer, {
                transaction: t,
              });
              createdCustomer = customerData.get({ plain: true });
            } catch (err) {
              console.log(err);
              await t.rollback();
              return returnError(req, 500, "UNEXPECTEDERROR", res);
            }
          }

          await t.commit();

          if (createdCustomer)
            common.writeMntLog(
              "pscifmas",
              null,
              null,
              createdCustomer.pscifmas,
              "A",
              req.user.psusrunm,
              "Customer Profile",
              createdCustomer.pscifmas
            );
          let created = data.get({ plain: true });

          common.writeMntLog(
            "psconmas",
            null,
            null,
            created.psconuid,
            "A",
            req.user.psusrunm,
            "Contract Creation",
            created.psconuid
          );
          return returnSuccessMessage(req, 200, "RECORDCREATED", res);
        })
        .catch(async (err) => {
          await t.rollback();

          console.log(err);
          return returnError(req, 500, "UNEXPECTEDERROR", res);
        });
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.update = async (req, res) => {
  if (!req.body.psconuid)
    return returnError(req, 500, "RECORDIDISREQUIRED", res);
  const { errors, isValid } = validatePsconmasInput(req.body, "C");
  if (!isValid) return returnError(req, 400, errors, res);

  await psconmas
    .findOne({
      where: { psconuid: req.body.psconuid },
      raw: true,
      attributes: { exclude: ["mntuser", "createdAt"] },
    })
    .then(async (contract) => {
      if (contract) {
        if (
          isNaN(new Date(req.body.updatedAt)) ||
          new Date(contract.updatedAt).getTime() !==
            new Date(req.body.updatedAt).getTime()
        ) {
          return returnError(req, 500, "RECORDOUTOFSYNC", res);
        }

        const newContract = {
          psconrmk: req.body.psconrmk,
          pscontyp: req.body.pscontyp,
          pscomstp: req.body.pscomstp,
          pscifuid: req.body.pscifuid,
          psconamt: req.body.psconamt,
          psprdcde: req.body.psprdcde,
          mntuser: req.user.psusrunm,
        };

        psconmas
          .update(newContract, {
            where: { psconuid: contract.psconuid },
            returning: true,
            plain: true,
          })
          .then(async () => {
            common.writeMntLog(
              "psconmas",
              contract,
              await psconmas.findByPk(contract.psconuid, { raw: true }),
              contract.psconuid,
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
    });
};

exports.delete = (req, res) => {
  if (!req.body.psconuid)
    return returnError(req, 500, "RECORDIDISREQUIRED", res);

  psconmas
    .findOne({
      where: { psconuid: req.body.psconuid },
      raw: true,
    })
    .then((contract) => {
      if (contract) {
        psconmas
          .destroy({
            where: { psconuid: contract.psconuid },
          })
          .then(() => {
            common.writeMntLog(
              "psconmas",
              null,
              null,
              contract.psconuid,
              "D",
              req.user.psusrunm,
              "Contract Deletion",
              contract.psconuid
            );
            return returnSuccessMessage(req, 200, "RECORDDELETED", res);
          })
          .catch((err) => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          });
      } else return returnError(req, 400, { psconuid: "NORECORDFOUND" }, res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};
