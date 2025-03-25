// Import
const db = require("../models");
const _ = require("lodash");
const { v4: uuidv4 } = require("uuid");
// Table File
const psconmas = db.psconmas;
const psconcom = db.psconcom;
const psconpsn = db.psconpsn;
const pscifmas = db.pscifmas;
const psmbrprf = db.psmbrprf;
const psprdpar = db.psprdpar;
const pscondoc = db.pscondoc;
const pscurrat = db.pscurrat;

// Common Function
const Op = db.Sequelize.Op;
const connection = require("../common/db");
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");
const member_common = require("../common/member_common");

// Input Validation
const validatePsconmasInput = require("../validation/psconmas-validation");
const validateCifmasInput = require("../validation/pscifmas-validation");
const { calculate_closing_date } = require("../common/contract_common");
const { psmbruid } = require("../constant/fieldNames");
const { retrieve_document_cloud, upload_document_cloud, remove_document } = require("../common/file_common");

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
  if (!_.isEmpty(req.query.from_date)) {
    let from = new Date(req.query.from_date);
    from.setHours(0, 0, 0, 0);
    if (!_.isEmpty(req.query.to_date)) {
      let to = new Date(req.query.to_date);
      to.setHours(23, 59, 59, 999);
      option.psconesd = {
        [Op.and]: [{ [Op.gte]: from }, { [Op.lte]: to }],
      };
    } else {
      option.psconesd = {
        [Op.gte]: from,
      };
    }
  } else if (!_.isEmpty(req.query.to_date) && _.isEmpty(req.query.from_date)) {
    let to = new Date(req.query.to_date);
    to.setHours(23, 59, 59, 999);
    option.psconesd = {
      [Op.lte]: to,
    };
  }

  if (req.user.psusrtyp === "AGT") {
    let members = await member_common.getAllSuccessors(req.user.psmbruid, {}, true);
    console.log(members, "MEMBERS")
    let agents = await psconpsn.findAll({
      where: {
        pspsnuid: members.map((mbr) => mbr.psmbruid),
      },
      raw: true,
    });
    console.log(agents, "AGENTS")

    option.psconuid = agents.map((agent) => agent.psconuid);
  }

  if (req.query.pscifuid) {

    option.pscifuid = req.query.pscifuid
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
        "CTXSTS",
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
    if (!_.isEmpty(obj.pscifuid)) {
      let customer = await pscifmas.findOne({
        where: { pscifuid: obj.pscifuid },
        raw: true,
      });
      obj.pscifnme = customer ? customer.pscifnme : "";
    }

    if (!_.isEmpty(obj.psprdcde)) {
      const product = await psprdpar.findOne({
        where: { psprdcde: obj.psprdcde },
        raw: true,
      });
      obj.psprddsc = product ? product.psprddsc : "";
    }

    let person = await psconpsn.findOne({
      where: { psconuid: obj.psconuid, pspsntyp: "AGT" },
      raw: true,
    });
    let agent = await psmbrprf.findOne({
      where: { psmbruid: person.pspsnuid },
      raw: true,
    });
    if (agent) {
      obj.psmbruid = agent.psmbruid;
      obj.psmbrnme = agent.psmbrnme;
    }
    obj.psconamt = await common.formatDecimal(parseFloat(obj.psconamt));
    obj.psconesd = await common.formatDate(obj.psconesd, "-");
    obj.psconexd = await common.formatDate(obj.psconexd, "-");
    obj.pscontmd = await common.formatDate(obj.pscontmd, "-");
    obj.psconsbd = await common.formatDate(obj.psconsbd, "-");
    obj.psconlsd = await common.formatDate(obj.psconlsd, "-");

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

        let conspn = await psconpsn.findOne({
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
        contract.editable = checkAuthorityMapping(
          contract.psconsts,
          req.user.psusrtyp,
          Boolean(contract.pscomtrc)
        );
        contract.actions = getActionsForStatus(contract.psconsts);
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

  const t = await connection.sequelize.transaction();
  const uuid = uuidv4();
  try {
    // const existingData = await psconmas.findOne({
    //   where: { psconuid: req.body.psconuid },
    //   raw: true,
    // });

    // if (existingData) {
    //   await t.rollback();
    //   return returnError(req, 500, "RECORDEXISTS", res);
    // }

    let customerObj = null;
    let next_sqn = null;
    let newUplineObj = null;
    let upline = null;

    // Validation
    if (req.body.newCifInd) {
      // Retrieve Application Start Sequence
      let sqn = await common.retrieveSpecificGenCodes(req, "CIF", "SEQN");
      if (!sqn || _.isEmpty(sqn.prgedesc)) sqn = "1000";
      else sqn = sqn.prgedesc;

      // Generate Application ID
      next_sqn = await common.getNextRunning("CIF");
      if (!next_sqn || _.isEmpty("" + next_sqn)) next_sqn = sqn;
      else next_sqn = next_sqn;
      const { errors, isValid } = validateCifmasInput(req.body, "A");
      if (!isValid) return returnError(req, 400, errors, res);

      const newCustomer = {
        pscifuid: next_sqn,
        pscifnme: req.body.pscifnme,
        pscifidn: req.body.pscifidn,
        pscifidt: req.body.pscifidt,
        pscifphn: req.body.pscifphn,
        pscifeml: req.body.pscifeml,
        pscifrmk: req.body.pscifrmk,
        psciftyp: req.body.psciftyp,
        crtuser: req.user.psusrunm,
      };

      customerObj = await createCustomer(newCustomer, t)
      if (!customerObj) {
        await t.rollback()
        return returnError(req, 500, "UNEXPECTEDERROR", res)

      }
    }
    const psprdparRecord = await psprdpar.findOne({
      where: { psprdcde: req.body.psprdcde },
      raw: true,
    });
    // if (req.body.psconamt < psprdparRecord.psprdmin) {
    //   return returnError(
    //     req,
    //     400,
    //     {
    //       psconamt: `Contract amount must be greater than ${await common.formatDecimal(parseFloat(psprdparRecord.psprdmin))}`,
    //     },
    //     res
    //   );
    // }
    const yearsToAdd =
      psprdparRecord && psprdparRecord.psprdten
        ? parseInt(psprdparRecord.psprdten)
        : 0;


    let conversion_rate = await pscurrat.findOne({
      where: {
        pscurcde: psprdparRecord.psprdccr
      }, raw: true
    });

    let closing_date = await calculate_closing_date(req.body.psconsbd, psprdparRecord)
    // console.log(yearsToAdd, "years");
    // Create `psconmas` contract record
    const newContract = {
      psmbruid: req.body.psmbruid,
      psconuid: uuid,
      psconsts: req.body.psconsts,
      pscomstp: req.body.pscomstp,
      psconrmk: req.body.psconrmk,
      pscontyp: "N",
      psconexd: generateMaturityDate(closing_date, yearsToAdd),
      psconesd: closing_date,
      pscifuid: req.body.newCifInd ? next_sqn : req.body.pscifuid,
      psconamt: (psprdparRecord.psprdccr !== "MYR") ? await common.convert_to_myr(req.body.psconfam, psprdparRecord.psprdccr) : req.body.psconamt,
      psprdcde: req.body.psprdcde,
      psconsbd: req.body.psconsbd,
      pscomtna: req.body.pscomtna,
      pscomtrc: req.body.pscomtrc,
      pscomtrn: req.body.pscomtrn,
      pscomfcd: req.body.pscomfcd,
      pscomncd: req.body.pscomncd,
      psconrmk: req.body.psconrmk,
      psconfam: req.body.psconfam,


      psconcex: conversion_rate?.pscurrat ? conversion_rate?.pscurrat : 0,
      crtuser: req.user.psusrunm,
      mntuser: req.user.psusrunm,
    };


    const contractData = await psconmas.create(newContract, { transaction: t });

    // Create `psconpsn` person record
    const newPerson = {
      psconuid: contractData.psconuid,
      pspsnuid: req.body.newCifInd ? next_sqn : req.body.pscifuid,
      pspsntyp: "CUS", // Default to "CUS" if not provided
      // pspsndsg: req.body.pspsndsg, // Person's designation
    };

    await psconpsn.create(newPerson, { transaction: t });
    // Create `psconpsn` person record

    let agent = await psmbrprf.findOne({
      where: { psmbruid: req.body.psmbruid },
      raw: true,
    });
    const newAgentPerson = {
      psconuid: contractData.psconuid,
      pspsnuid: req.body.psmbruid, // Assuming this is passed in the request body
      pspsntyp: "AGT", // Default to "CUS" if not provided
      pspsndsg: agent ? agent?.psmbrtyp : "", // Person's designation
    };

    await psconpsn.create(newAgentPerson, { transaction: t });

    if (agent.psaplrcb) {
      upline = await psmbrprf.findOne({ where: { psmbruid: agent.psaplrcb }, raw: true })
      if (upline) {
        newUplineObj = {
          psconuid: contractData.psconuid,
          pspsnuid: upline.psmbruid, // Assuming this is passed in the request body
          pspsntyp: "UAG", // Default to "CUS" if not provided
          pspsndsg: upline.psmbrtyp, // Person's designation
        };

        await psconpsn.create(newUplineObj, { transaction: t });

        // if (upline.psmbrtyp !== "DR") {
        let hq = await member_common.getHq(req.body.psmbruid)
        if (hq) {
          const newDirectorObj = {
            psconuid: contractData.psconuid,
            pspsnuid: hq.psmbruid, // Assuming this is passed in the request body
            pspsntyp: "HQ", // Default to "CUS" if not provided
            pspsndsg: hq.psmbrtyp, // Person's designation
          };

          await psconpsn.create(newDirectorObj, { transaction: t });
        }
        // }s
      }
    }

    await t.commit();

    if (customerObj)
      common.writeMntLog(
        "pscifmas",
        null,
        null,
        customerObj.pscifuid,
        "A",
        req.user.psusrunm,
        "Contract",
        customerObj.pscifuid
      );
    common.writeMntLog(
      "psconmas",
      null,
      null,
      contractData.psconuid,
      "A",
      req.user.psusrunm,
      "Contract",
      contractData.psconuid
    );
    common.writeMntLog(
      "psconpsn",
      null,
      null,
      newPerson.psconuid + "-CUS",
      "A",
      req.user.psusrunm,
      "Person",
      newPerson.psconuid
    );
    common.writeMntLog(
      "psconpsn",
      null,
      null,
      newAgentPerson.psconuid + "-AGT",
      "A",
      req.user.psusrunm,
      "Person",
      newAgentPerson.psconuid
    );

    if (upline) {
      common.writeMntLog(
        "psconpsn",
        null,
        null,
        newUplineObj.psconuid + "-UAG",
        "A",
        req.user.psusrunm,
        "Person",
        newPerson.psconuid
      );
    }

    if (upline && upline.psmbrtyp !== "DR") {
      common.writeMntLog(
        "psconpsn",
        null,
        null,
        newAgentPerson.psconuid + "-DR",
        "A",
        req.user.psusrunm,
        "Person",
        newPerson.psconuid
      );
    }


    return returnSuccess(200, { psconuid: uuid }, res,);

  } catch (error) {
    await t.rollback();
    console.log(error);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }

};

exports.update = async (req, res) => {
  if (!req.body.psconuid)
    return returnError(req, 500, "RECORDIDISREQUIRED", res);

  const { errors, isValid } = validatePsconmasInput(req.body, "C");
  if (!isValid) return returnError(req, 400, errors, res);

  const t = await connection.sequelize.transaction();

  try {



    const contract = await psconmas.findOne({
      where: { psconuid: req.body.psconuid },
      raw: true,
      attributes: { exclude: ["mntuser", "createdAt"] },
    });

    if (!contract) {
      await t.rollback();
      return returnError(req, 500, "NORECORDFOUND", res);
    }

    // if (
    //   isNaN(new Date(req.body.updatedAt)) ||
    //   new Date(contract.updatedAt).getTime() !==
    //   new Date(req.body.updatedAt).getTime()
    // ) {
    //   await t.rollback();
    //   return returnError(req, 500, "RECORDOUTOFSYNC", res);
    // }

    let customerObj = null;
    let next_sqn = null;
    // Validation
    if (req.body.newCifInd) {
      const { errors, isValid } = validateCifmasInput(req.body, "A");
      if (!req.body.psconesd) errors.psconesd = "FIELDISREQUIRED"
      if (!isValid) return returnError(req, 400, errors, res);
      // Retrieve Application Start Sequence
      let sqn = await common.retrieveSpecificGenCodes(req, "CIF", "SEQN");
      if (!sqn || _.isEmpty(sqn.prgedesc)) sqn = "1000";
      else sqn = sqn.prgedesc;

      // Generate Application ID
      next_sqn = await common.getNextRunning("CIF");
      if (!next_sqn || _.isEmpty("" + next_sqn)) next_sqn = sqn;
      else next_sqn = next_sqn;
      const newCustomer = {
        pscifuid: next_sqn,
        pscifnme: req.body.pscifnme,
        pscifidn: req.body.pscifidn,
        pscifidt: req.body.pscifidt,
        pscifphn: req.body.pscifphn,
        pscifeml: req.body.pscifeml,
        pscifrmk: req.body.pscifrmk,
        psciftyp: req.body.psciftyp,
        crtuser: req.user.psusrunm,
      };
      let customerObj = await createCustomer(newCustomer, t)
      if (!customerObj) {
        await t.rollback()
        return returnError(req, 500, "UNEXPECTEDERROR", res)

      }
      // Create `psconpsn` person record
      const newPerson = {
        psconuid: req.body.psconuid,
        pspsnuid: req.body.newCifInd ? next_sqn : req.body.pscifuid,
        pspsntyp: "CUS", // Default to "CUS" if not provided
        // pspsndsg: req.body.pspsndsg, // Person's designation
      };

      await psconpsn.create(newPerson, { transaction: t });
      // Create `psconpsn` person record

    }
    const psprdparRecord = await psprdpar.findOne({
      where: { psprdcde: req.body.psprdcde },
      raw: true,
    });
    // if (req.body.psconamt < psprdparRecord.psprdmin) {
    //   return returnError(
    //     req,
    //     400,
    //     {
    //       psconamt: `Contract amount must be greater than ${await common.formatDecimal(parseFloat(psprdparRecord.psprdmin))}`,
    //     },
    //     res
    //   );
    // }
    const yearsToAdd =
      psprdparRecord && psprdparRecord.psprdten
        ? parseInt(psprdparRecord.psprdten)
        : 0;

        let conversion_rate = await pscurrat.findOne({
          where: {
            pscurcde: psprdparRecord.psprdccr
          }, raw: true
        });
    
    // console.log(yearsToAdd, "years");
    // Update `psconmas` contract record
    const updatedContract = {
      psconexd: generateMaturityDate(req.body.psconesd, yearsToAdd),
      pscomtna: req.body.pscomtna,
      pscomtrc: req.body.pscomtrc,
      pscomtrn: req.body.pscomtrn,
      psconsbd: req.body.psconsbd,
      psconesd: req.body.psconesd,
      psconsts: req.body.psconsts,
      pscontmd: req.body.pscontmd,
      psconrmk: req.body.psconrmk,
      pscontyp: req.body.pscontyp,
      pscomstp: req.body.pscomstp,
      pscifuid: req.body.pscifuid,
      psconamt: (psprdparRecord.psprdccr !== "MYR") ? await common.convert_to_myr(req.body.psconfam, psprdparRecord.psprdccr) :
        req.body.psconamt,
      psprdcde: req.body.psprdcde,
      psconfcd: req.body.psconfcd,
      psconncd: req.body.psconncd,
      psconfam: req.body.psconfam,
      psconcex: conversion_rate?.pscurrat ? conversion_rate?.pscurrat : 0,
      mntuser: req.user.psusrunm,
    };

    await psconmas.update(updatedContract, {
      where: { psconuid: contract.psconuid },
      transaction: t,
    });

    // const oldPerson = await psconpsn.findOne({
    //   where: { psconuid: req.body.psconuid, pspsntyp: "CUS" },
    //   raw: true,
    //   attributes: { exclude: ["mntuser", "createdAt"] },
    // });
    // // Update `psconpsn` person record (assuming person UID might change)
    // const updatedPerson = {
    //   pspsnuid: req.body.pscifuid,
    //   // pspsntyp: req.body.pspsntyp || "CUS", // Default to "CUS" if not provided
    //   // pspsndsg: req.body.pspsndsg, // Update designation
    // };

    // await psconpsn.update(updatedPerson, {
    //   where: { psconuid: req.body.psconuid, pspsntyp: "CUS" },
    //   transaction: t,
    // });
    // const oldAgent = await psconpsn.findOne({
    //   where: { psconuid: req.body.psconuid, pspsntyp: "AGT" },
    //   raw: true,
    //   attributes: { exclude: ["mntuser", "createdAt"] },
    // });
    // let agent = await psmbrprf.findOne({
    //   where: { psmbruid: req.body.psmbruid },
    //   raw: true,
    // });
    // const updatedAgent = {
    //   pspsnuid: req.body.psmbruid, // Assuming this is passed in the request body
    //   pspsntyp: "AGT", // Default to "CUS" if not provided
    //   pspsndsg: agent ? agent?.psmbrtyp : "", // Person's designation
    // };
    // await psconpsn.update(updatedAgent, {
    //   where: { psconuid: req.body.psconuid, pspsntyp: "AGT" },
    //   transaction: t,
    // });
    await t.commit();
    if (customerObj)
      common.writeMntLog(
        "pscifmas",
        null,
        null,
        customerObj.pscifuid,
        "A",
        req.user.psusrunm,
        "Contract",
        customerObj.pscifuid
      );
    common.writeMntLog(
      "psconmas",
      contract,
      await psconmas.findByPk(contract.psconuid, { raw: true }),
      contract.psconuid,
      "C",
      req.user.psusrunm
    );
    // common.writeMntLog(
    //   "psconpsn",
    //   oldPerson,
    //   await psconpsn.findByPk(oldPerson.id, { raw: true }),
    //   updatedPerson.psconuid + "-CUS",
    //   "C",
    //   req.user.psusrunm,
    //   "Person",
    //   updatedPerson.psconuid + "-CUS"
    // );
    // common.writeMntLog(
    //   "psconpsn",
    //   oldAgent,
    //   await psconpsn.findByPk(oldAgent.id, { raw: true }),
    //   updatedAgent.psconuid + "-AGT",
    //   "C",
    //   req.user.psusrunm,
    //   "Person ",
    //   updatedAgent.psconuid + "-AGT"
    // );

    return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
  } catch (error) {
    await t.rollback();
    console.log(error);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};

exports.delete = (req, res) => {
  if (!req.body.id)
    return returnError(req, 500, "RECORDIDISREQUIRED", res);

  psconmas
    .findOne({
      where: { psconuid: req.body.id },
      raw: true,
    })
    .then(async (contract) => {
      if (contract) {
        const t = await connection.sequelize.transaction();

        try {
          psconmas
            .destroy({
              where: { id: contract.id }, transaction: t
            })
            .then(async () => {

              let ppl = await psconpsn.findAll({ where: { psconuid: req.body.id }, raw: true })

              let mntlogs = []
              for (var i = 0; i < ppl.length; i++) {
                mntlogs.push(ppl[i].pspsntyp)
                await psconpsn.destroy({ where: { id: ppl[i].id }, transaction: t })
              }
              await t.commit()
              common.writeMntLog(
                "psconmas",
                null,
                null,
                contract.psconuid,
                "D",
                req.user.psusrunm,
                "Contract",
                contract.psconuid
              );
              for (var k = 0; k < mntlogs.length; k++) {
                common.writeMntLog(
                  "psconpsn",
                  null,
                  null,
                  contract.psconuid + "-" + mntlogs[k],
                  "D",
                  req.user.psusrunm,
                  "Contract Person",
                  contract.psconuid
                );
              }
              return returnSuccessMessage(req, 200, "RECORDDELETED", res);
            })
            .catch((err) => {
              console.log(err);
              return returnError(req, 500, "UNEXPECTEDERROR", res);
            });
        } catch (err) {
          console.log(err);
          await t.rollback();
          return returnError(req, 500, "UNEXPECTEDERROR", res);
        }

      } else return returnError(req, 400, { psconuid: "NORECORDFOUND" }, res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};



exports.upload_document = async (req, res) => {
  let isValid = true;
  let err = {};
  if (!req.body.psdocnme) {
    isValid = false;
    err.psdocnme = "FIELDISREQUIRED";
  }
  // if (!req.body.psdoctyp)
  //   { isValid = false; err.psdoctyp = "FIELDISREQUIRED"}

  if (!isValid) return returnError(req, 400, err, res);
  const t = await connection.sequelize.transaction();

  let all = await pscondoc.findAll({
    where: { psconuid: req.body.psconuid },
    raw: true,
  });
  await pscondoc
    .create(
      {
        psdocsqn: String(all.length + 1),
        psdoctyp: "",
        psconuid: req.body.psconuid,
        psdocnme: req.body.psdocnme,
        psdocdsc: req.body.psdocdsc,
        crtuser: req.user.psusrunm,
        mntuser: req.user.psusrunm,
      },
      { transaction: t }
    )
    .then(async (createdDoc) => {
      let created = createdDoc.get({ plain: true });

      try {
        await upload_document_cloud(req.body.psdocnme, 7)

      } catch (err) {
        await t.rollback();
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      }

      await t.commit();

      // let created = data.get({ plain: true });

      common.writeMntLog(
        "pscondoc",
        null,
        null,
        created.psconuid + "-" + created.psdocnme,
        "A",
        req.user.psusrunm,
        "Contract Document",
        created.psconuid + "-" + created.psdocnme
      );

      return returnSuccessMessage(req, 200, "RECORDCREATED", res);
    })
    .catch(async (err) => {
      await t.rollback();
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.document_detail = async (req, res) => {
  const id = req.query.id;
  if (!id) return returnError(req, 400, { id: "RECORDIDISREQUIRED" }, res);
  pscondoc
    .findOne({
      where: {
        psdocnme: id,
      },
      raw: true,
    })
    .then(async (data) => {
      if (data) {
        // data.original_filename = await common.retrieveOriginalFilename(
        //   data.psdocnme
        // );
        // data.psdocnme = await retrieve_document_cloud(data.psdocnme)
        data.document_link = await retrieve_document_cloud(data.psdocnme)
        data.original_filename = await common.retrieveOriginalFilename(
          data.psdocnme
        );
        return returnSuccess(200, data, res);
      } else return returnError(req, 400, "NORECORDFOUND", res);
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.list_documents = async (req, res) => {
  let limit = 10;
  if (req.query.limit) limit = req.query.limit;

  let from = 0;
  if (!req.query.page) from = 0;
  else from = parseInt(req.query.page) * parseInt(limit);

  let option = {};
  if (!_.isEmpty(req.query.search)) {
    option = {
      [Op.or]: [
        { psdocnme: { [Op.like]: "%" + req.query.search + "%" } },
        { psdocnme: req.query.search },
      ],
    };
  }
  if (!_.isEmpty(req.query.psconuid)) {
    option.psconuid = req.query.psconuid;
  }

  const { count, rows } = await pscondoc.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    order: [["id", "ASC"]],
    raw: true,
    attributes: [
      "psconuid",
      "psdocnme",
      "psdocdsc",
      "psdoctyp",
      "psdocsqn",
      "createdAt",
    ],
  });

  let newRows = [];
  for (var i = 0; i < rows.length; i++) {
    let obj = rows[i];
    obj.createdAt = await common.formatDate(obj.createdAt, "-");
    obj.original_filename = await common.retrieveOriginalFilename(obj.psdocnme);
    newRows.push(obj);
  }

  if (count > 0)
    return returnSuccess(
      200,
      {
        total: count,
        data: newRows,
        extra: { file: "pscondoc", key: ["psconuid"] },
      },
      res
    );
  else return returnSuccess(200, { total: 0, data: [] }, res);
};

exports.update_document = async (req, res) => {
  // //Validation
  // const { errors, isValid } = validatePslondocInput(req.body, "C");
  // if (!isValid) return returnError(req, 400, errors, res);

  await pscondoc
    .findOne({
      where: {
        psdocnme: req.body.id,
      },
      raw: true,
      attributes: { exclude: ["mntuser", "createdAt"] },
    })
    .then(async (doc) => {
      if (doc) {
        // if (
        //   isNaN(new Date(req.body.updatedAt)) ||
        //   new Date(doc.updatedAt).getTime() !==
        //     new Date(req.body.updatedAt).getTime()
        // )
        //   return returnError(req, 500, "RECORDOUTOFSYNC", res);
        const t = await connection.sequelize.transaction();

        req.body.mntuser = req.user.psusrunm;

        const new_doc = {
          psdocdsc: req.body.psdocdsc,
          psdocnme: req.body.psdocnme,
          mntuser: req.user.psusrunm,
        };

        await pscondoc
          .update(new_doc, {
            where: {
              id: doc.id,
            },
            transaction: t,
            returning: true,
            plain: true,
          })
          .then(async () => {
            if (doc.psdocnme !== req.body.psdocnme) {

              try {
                await remove_document(req.body.psdocnme)
                await upload_document_cloud(req.body.psdocnme, 6)
              } catch (err) {
                await t.rollback();
                console.log(err);
                return returnError(req, 500, "UNEXPECTEDERROR", res);
              }
            }
            await t.commit();
            common.writeMntLog(
              "pscondoc",
              doc,
              await pscondoc.findByPk(doc.id, { raw: true }),
              doc.psdocnme,
              "C",
              req.user.psusrunm,
              "Contract Document",
              doc.psdocnme
            );
            return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
          })
          .catch(async (err) => {
            await t.rollback();
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          });
      } else return returnError(req, 500, "NORECORDFOUND", res);
    });
};

exports.delete_document = (req, res) => {
  const id = req.body.id;
  if (!id) return returnError(req, 400, { id: "RECORDIDISREQUIRED" }, res);

  pscondoc
    .findOne({
      where: {
        psdocnme: id,
      },
      raw: true,
    })
    .then((obj) => {
      if (obj) {
        pscondoc
          .destroy({
            where: { id: obj.id },
          })
          .then(async () => {
            await remove_document(obj.psdocnme)
            common.writeMntLog(
              "pscondoc",
              null,
              null,
              obj.psdocnme,
              "D",
              req.user.psusrunm,
              "Application Document",
              obj.psdocnme
            );
            return returnSuccessMessage(req, 200, "RECORDDELETED", res);
          })
          .catch((err) => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          });
      } else return returnError(req, 400, { id: "NORECORDFOUND" }, res);
    });
};
function generateMaturityDate(startDate, yearsToAdd) {
  // If the startDate is a string, convert it to a dayjs object
  const start = new Date(startDate);
  console.log(start, "START 1");
  console.log(yearsToAdd, "YEARSTOADD");

  // Add the number of years to the start date
  start.setFullYear(start.getFullYear() + yearsToAdd);
  console.log(start, "START 2");

  // Return the maturity date
  return start;
}

function getActionsForStatus(status) {
  const actionsMap = {
    P: ["R", "C"],
  };

  return actionsMap[status] || [];
}

const checkAuthorityMapping = (status, authority, hasTrustDeed) =>
  (status === "P" && authority === "ADM") || (status === "R" && !hasTrustDeed) || (status === "N" && authority === "AGT")

async function createCustomer(customerObj, transaction) {
  try {
    const customer = await pscifmas.create(customerObj, { transaction })
    return customer
  } catch (err) {
    await transaction.rollback()
    console.log("CREATE CUSTOMER ERROR: ", err)
    return false
  }
}