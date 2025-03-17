// Import
const db = require("../models");
const _ = require("lodash");
const fs = require("fs");
const bcrypt = require("bcryptjs");
// Table File
const psagtapl = db.psagtapl;
const psmbradr = db.psmbradr;
const psapldoc = db.psapldoc;
const prgencde = db.prgencde;
const pstiepar = db.pstiepar;
const psfappar = db.psfappar;
const psnotipf = db.psnotipf;
const pstrcpar = db.pstrcpar;
const psodrmas = db.psodrmas;
const psmbrbnk = db.psmbrbnk;
const psaplhis = db.psaplhis;
const psusrprf = db.psusrprf;
const psmbrprf = db.psmbrprf;
const psmbrcom = db.psmbrcom;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");
const connection = require("../common/db");
const applicationCommon = require("../common/application_common");
const generalConfig = require("../constant/generalConfig");
const general = require("../common/general");
const notification_common = require("../common/notification_common");
// const file_common = require("../common/file_common");
// const order_common = require("../common/order_common");
// const member_common = require("../common/member_common");
// const wallet_common = require("../common/wallet_common");

// Input Validation
const validateApplicationInput = require("../validation/application-validation");
const { errors } = require("puppeteer");
const { query } = require("express");
const { adjust_member_tier } = require("../common/member_common");
const { psmbruid } = require("../constant/fieldNames");

exports.list = async (req, res) => {
  let limit = 10;
  if (req.query.limit) limit = req.query.limit;

  let from = 0;
  if (!req.query.page) from = 0;
  else from = parseInt(req.query.page) * parseInt(limit);

  let option = {};

  let orArr = [];
  if (req.query.search) {
    orArr = [
      { psaplref: { [Op.like]: "%" + req.query.search + "%" } },
      { psaplref: req.query.search },
      { psaplnme: { [Op.like]: "%" + req.query.search + "%" } },
      { psaplnme: req.query.search },
      { psaplidn: { [Op.like]: "%" + req.query.search + "%" } },
      { psaplidn: req.query.search },
      { psaplphn: { [Op.like]: "%" + req.query.search + "%" } },
      { psaplphn: req.query.search },
    ];
    // let members = await psmbrprf.findAll({
    //   where: {
    //     [Op.or]: [
    //       { psmbrphn: { [Op.like]: "%" + req.query.search + "%" } },
    //       { psmbrphn: req.query.search },
    //     ],
    //   },
    //   raw: true,
    // });

    // let arr = [];
    // for (var i = 0; i < members.length; i++) {
    //   arr.push(members.psmbruid);
    // }

    // orArr.push({ psmbruid: arr });
    option = {
      [Op.or]: orArr,
    };
  }

  if (req.query.psapldat) {
    let start = new Date(req.query.psapldat);
    let end = new Date(req.query.psapldat);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    option.psapldat = {
      [Op.and]: [{ [Op.gte]: start }, { [Op.lte]: end }],
    };
  }
  // if (req.query.psaplsts && req.query.psaplsts !== "NEW")

  if (req.query.psapltyp) option.psapltyp = req.query.psapltyp;
  // if (req.query.psaplsts === "NEW") {
  //   let start = new Date();
  //   start.setHours(0, 0, 0, 0);
  //   let end = new Date();
  //   end.setHours(23, 59, 59, 999);

  //   option.psapldat = {
  //     [Op.and]: [{ [Op.gte]: start }, { [Op.lte]: end }],
  //   };
  // }
  if (req.user.psusrtyp === "AGT") {
    option.crtuser = req.user.psusrunm;
    if (req.query.psaplsts) option.psaplsts = req.query.psaplsts;
  }
  if (req.user.psusrtyp === "ADM") {
    let arr = [{ psaplsts: { [Op.ne]: "NEW" } }];
    if (req.query.psaplsts) arr.push({ psaplsts: req.query.psaplsts });
    option[Op.and] = arr;
  }
  try {
    const { count, rows } = await psagtapl.findAndCountAll({
      limit: parseInt(limit),
      offset: from,
      where: option,
      raw: true,
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
      let obj = rows[i];
      // let tier = await pstiepar.findOne({ where: { pstiecde: obj.psapltyp } });
      // if (tier) obj.psapltypdsc = tier.pstiedsc;
      // else obj.psapltypdsc = "";

      if (!_.isEmpty(obj.crtuser)) {
        obj.crtuser = await get_display_name(obj.crtuser);
      }
      if (!_.isEmpty(obj.psaplidt)) {
        let gencode = await common.retrieveSpecificGenCodes(
          req,
          "IDTYPE",
          obj.psaplidt
        );
        obj.psaplidtdsc = gencode.prgedesc ? gencode.prgedesc : "";
      }
      if (!_.isEmpty(obj.psapltyp)) {
        let gencode = await common.retrieveSpecificGenCodes(
          req,
          "CUSTTYPE",
          obj.psapltyp
        );
        obj.psapltypdsc = gencode.prgedesc ? gencode.prgedesc : "";
      }
      if (!_.isEmpty(obj.psaplsts)) {
        let gencode = await common.retrieveSpecificGenCodes(
          req,
          "APRV",
          obj.psaplsts
        );
        obj.psaplstsdsc = gencode.prgedesc ? gencode.prgedesc : "";
      }
      if (!_.isEmpty(obj.psaplsps)) {
        let gencode = await common.retrieveSpecificGenCodes(
          req,
          "YESORNO",
          obj.psaplsps
        );
        obj.psaplspsdsc = gencode.prgedesc ? gencode.prgedesc : "";
      }
      if (!_.isEmpty(obj.psaplcom)) {
        let gencode = await common.retrieveSpecificGenCodes(
          req,
          "YESORNO",
          obj.psaplcom
        );
        obj.psaplcomdsc = gencode.prgedesc ? gencode.prgedesc : "";
      }

      obj.psapldat = await common.formatDate(obj.psapldat, "-");
      newRows.push(obj);
    }
    const isAgent = req.user.psusrtyp === "AGT";
    const userCondition = isAgent ? { crtuser: req.user.psusrunm } : {};
    const newCount = isAgent
      ? await psagtapl.count({ where: { psaplsts: "NEW", ...userCondition }, raw: true })
      : 0;

    const countObj = {
      all: await psagtapl.count({ where: { ...userCondition }, raw: true }),
      new: newCount,
      pending_review: await psagtapl.count({ where: { psaplsts: "PEN", ...userCondition }, raw: true }),
      pending_approval: await psagtapl.count({ where: { psaplsts: "PAV", ...userCondition }, raw: true }),
      rejected: await psagtapl.count({ where: { psaplsts: "REJ", ...userCondition }, raw: true }),
    };

    if (!isAgent) {
      countObj.all = await psagtapl.count({ where: { psaplsts: { [Op.ne]: "NEW" } }, raw: true });
    }


    // let add = await common.checkAction(req.user, 'prapl', 'add');
    // let edit = await common.checkAction(req.user, 'prapl', 'edit');
    // let del = await common.checkAction(req.user, 'prapl', 'delete');

    if (count > 0)
      return returnSuccess(
        200,
        {
          total: count,
          data: newRows,
          extra: { count: countObj, file: "psagtapl", key: ["psaplref"] },

        },
        res
      );
    else
      return returnSuccess(
        200,
        { total: 0, data: [], extra: { file: "psagtapl", key: ["psaplref"], count: countObj } },
        res
      );
  } catch (err) {
    console.log(err);
  }
};

exports.findOne = async (req, res) => {
  let id = req.query.id;
  if (!id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
  else {
    await psagtapl
      .findOne({
        where: {
          psaplref: id,
        },
        raw: true,
      })
      .then(async (obj) => {
        if (obj) {
          if (!_.isEmpty(obj.psaplidt)) {
            let gencode = await common.retrieveSpecificGenCodes(
              req,
              "IDTYPE",
              obj.psaplidt
            );
            obj.psaplidtdsc = gencode.prgedesc ? gencode.prgedesc : "";
          }
          if (!_.isEmpty(obj.psaplsts)) {
            let gencode = await common.retrieveSpecificGenCodes(
              req,
              "APRV",
              obj.psaplsts
            );
            obj.psaplstsdsc = gencode.prgedesc ? gencode.prgedesc : "";
          }

          let psmbrbnkobj = await psmbrbnk.findOne({
            where: { psaplref: id },
            raw: true,
          });

          let psmbradrobj = await psmbradr.findOne({
            where: { psaplref: id, psadrtyp: "REG" },
            raw: true,
          });
          let psmbradrh = await psmbradr.findOne({
            where: { psaplref: id, psadrtyp: "HOME" },
            raw: true,
          });
          if (psmbradrh) {
            obj.psadrad1h = psmbradrh.psadrad1;
            obj.psadrad2h = psmbradrh.psadrad2;
            obj.psadrad3h = psmbradrh.psadrad3;
            obj.psadrad4h = psmbradrh.psadrad4;
            obj.psadradph = psmbradrh.psadradp;
            obj.psadradch = psmbradrh.psadradc;
            obj.psadradsh = psmbradrh.psadrads;
          } else {
            obj.psadrad1h = "";
            obj.psadrad2h = "";
            obj.psadrad3h = "";
            obj.psadrad4h = "";
            obj.psadradph = "";
            obj.psadradch = "";
            obj.psadradsh = "";
          }

          let history = await psaplhis.findAll({
            where: { psaplref: req.query.id },
            raw: true,
          });
          let newHistoryArr = [];
          for (var i = 0; i < history.length; i++) {
            let h = history[i];
            if (!_.isEmpty(h.psaplstn)) {
              let gencode = await common.retrieveSpecificGenCodes(
                req,
                "APRV",
                h.psaplstn
              );
              h.psaplstndsc = gencode.prgedesc ? gencode.prgedesc : "";
            }
            if (!_.isEmpty(h.psaplsto)) {
              let gencode = await common.retrieveSpecificGenCodes(
                req,
                "APRV",
                h.psaplsto
              );
              h.psaplstodsc = gencode.prgedesc ? gencode.prgedesc : "";
            }

            h.psaplstd = await common.formatDateTime(h.psaplstd, "12");
            newHistoryArr.push(h);
          }
          obj.history = newHistoryArr;
          obj.editable = checkAuthorityMapping(obj.psaplsts, req.user.psusrtyp);
          obj.actions = getActionsForStatus(obj.psaplsts);

          return returnSuccess(
            200,
            { ...obj, ...psmbrbnkobj, ...psmbradrobj },
            res
          );
        } else return returnError(req, 500, "NORECORDFOUND", res);
      })
      .catch((err) => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  }
};

exports.create = async (req, res) => {
  //Validation
  const { errors, isValid } = validateApplicationInput(req.body, "A");
  if (!isValid) return returnError(req, 400, errors, res);

  if (req.body.psaplidn) {
    let is_exist = await psagtapl.findOne({
      where: {
        psaplsts: "APV",
        psaplidn: req.body.psaplidn,
        psaplref: { [Op.ne]: req.body.id },
      },
      raw: true,
    });
    if (is_exist)
      return returnError(req, 400, { psaplidn: "RECORDEXISTS" }, res);
  }
  const t = await connection.sequelize.transaction();

  let application = await create_application_information(req, t).catch(
    (err) => {
      console.log("Submit Application Error", err);
      return false;
    }
  );

  if (!application || application.error) {
    await t.rollback();

    if (!application) return returnError(req, 500, "UNEXPECTEDERROR", res);
    else return returnError(req, 400, application.errors, res);
  } else {
    if (application.error) {
      await t.rollback();
      return returnError(req, 400, application.errors, res);
    }

    await t.commit();

    // Write Maintenance Log -- Application
    common.writeMntLog(
      "psagtapl",
      null,
      application.application,
      application.application.psaplref,
      "A",
      req.user.psusrunm,
      "Membership Application" // Actually Useless
    );

    // Write Maintenance Log -- Address
    common.writeMntLog(
      "psmbradr",
      null,
      application.address,
      application.application.psaplref + application.address.psadrtyp,
      "A",
      req.user.psusrunm,
      "Member Address Information" // Actually Useless
    );
    // Write Maintenance Log -- Address
    common.writeMntLog(
      "psmbradr",
      null,
      application.address_home,
      application.application.psaplref + application.address_home.psadrtyp,
      "A",
      req.user.psusrunm,
      "Member Address Information" // Actually Useless
    );
    // Write Maintenance Log -- Bank
    common.writeMntLog(
      "psmbrbnk",
      null,
      application.bank,
      application.application.psaplref + application.bank.psbnkref,
      "A",
      req.user.psusrunm,
      "Member Bank Information" // Actually Useless
    );

    // Send Email & Push Notification
    // let notipf = await notification_common.getTemplateInformation(
    //   "APPLSUB",
    //   "EML"
    // );
    // if (notipf) {
    //   let member = await psmbrprf.findOne({
    //     where: { psmbruid: req.body.psmbruid },
    //     raw: true,
    //   });

    //   if (member) {
    //     let receivers = await common.formatReceiver([member.psmbreml], "EML");
    //     let members_with_lang =
    //       receivers &&
    //       receivers.members_lang &&
    //       receivers.members_lang.length > 0
    //         ? receivers.members_lang
    //         : receivers.not_found;

    //     if (members_with_lang.length > 0) {
    //       let toSend = await common.formatEmailRecvContent(
    //         members_with_lang,
    //         notipf,
    //         {
    //           psaplsal: application.application.psaplsal,
    //           psaplnme: application.application.psaplnme,
    //           psaplref: application.application.psaplref,
    //           // psapltyp: application.application.psapltyp,
    //           psapldat: await common.formatDateTime(
    //             application.application.psapldat,
    //             "12"
    //           ),
    //         }
    //       );

    //       await notification_common
    //         .bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde)
    //         .catch((err) => {
    //           console.log("Send Email Error", err);
    //         });
    //       // return returnSuccessMessage(req, 200, "EMAILSENT", res);
    //     }
    //   }
    // }

    let gencode = await common.retrieveSpecificGenCodes(req, "APRV", "PEN");
    let description = gencode.prgedesc ? gencode.prgedesc : "";

    return returnSuccess(
      200,
      {
        application_number: application.application.psaplref,
        application_date: await common.formatDate(
          application.application.psapldat,
          "-"
        ),
        application_status: description,
      },
      res
    );
  }
};

exports.update = async (req, res) => {
  //Validation
  const { errors, isValid } = validateApplicationInput(req.body, "C");
  if (!isValid) return returnError(req, 400, errors, res);
  if (req.body.psaplidn) {
    let is_exist = await psagtapl.findOne({
      where: {
        psaplsts: "APV",
        psaplidn: req.body.psaplidn,
        psaplref: { [Op.ne]: req.body.id },
      },
      raw: true,
    });
    if (is_exist)
      return returnError(req, 400, { psaplidn: "RECORDEXISTS" }, res);
  }
  const t = await connection.sequelize.transaction();

  let application = await update_application_information(
    req,
    t,
    req.body.id
  ).catch((err) => {
    console.log("Submit Application Error", err);
    return false;
  });

  if (!application || application.error) {
    await t.rollback();

    if (!application) return returnError(req, 500, "UNEXPECTEDERROR", res);
    else return returnError(req, 400, application.errors, res);
  } else {
    if (application.error) {
      await t.rollback();
      return returnError(req, 400, application.errors, res);
    }

    await t.commit();

    // Write Maintenance Log -- Application
    common.writeMntLog(
      "psagtapl",
      application.application.oldData,
      application.application.newData,
      application.application.oldData.psaplref,
      "C",
      req.user.psusrunm,
      "Membership Application" // Actually Useless
    );

    // Write Maintenance Log -- Address
    common.writeMntLog(
      "psmbradr",
      application.address.oldData,
      application.address.newData,

      application.application.oldData.psaplref +
      application.address.oldData.psadrtyp,
      "A",
      req.user.psusrunm,
      "Member Address Information" // Actually Useless
    );
    // Write Maintenance Log -- Address
    common.writeMntLog(
      "psmbradr",
      application.address_home.oldData,
      application.address_home.newData,
      application.application.oldData.psaplref +
      application.address_home.oldData.psadrtyp,
      "C",
      req.user.psusrunm,
      "Member Address Information" // Actually Useless
    );
    // Write Maintenance Log -- Bank
    common.writeMntLog(
      "psmbrbnk",
      application.bank.oldData,
      application.bank.newData,
      application.bank.oldData.psaplref + application.bank.oldData.psbnkref,
      "A",
      req.user.psusrunm,
      "Member Bank Information" // Actually Useless
    );
    try {
      // Send Email & Push Notification
      // let notipf = await notification_common.getTemplateInformation(
      //   "APPLSUB",
      //   "EML"
      // );
      // if (notipf) {
      //   let member = await psmbrprf.findOne({
      //     where: { psmbruid: req.body.psmbruid },
      //     raw: true,
      //   });
      //   if (member) {
      //     let receivers = await common.formatReceiver([member.psmbreml], "EML");
      //     let members_with_lang =
      //       receivers &&
      //       receivers.members_lang &&
      //       receivers.members_lang.length > 0
      //         ? receivers.members_lang
      //         : receivers.not_found;

      //     if (members_with_lang.length > 0) {
      //       let toSend = await common.formatEmailRecvContent(
      //         members_with_lang,
      //         notipf,
      //         {
      //           psaplsal: application.application.psaplsal,
      //           psaplnme: application.application.psaplnme,
      //           psaplref: application.application.psaplref,
      //           // psapltyp: application.application.psapltyp,
      //           psapldat: await common.formatDateTime(
      //             application.application.psapldat,
      //             "12"
      //           ),
      //         }
      //       );

      //       await notification_common
      //         .bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde)
      //         .catch((err) => {
      //           console.log("Send Email Error", err);
      //         });
      //       // return returnSuccessMessage(req, 200, "EMAILSENT", res);
      //     }
      //   }
      // }

      let gencode = await common.retrieveSpecificGenCodes(
        req,
        "APRV",
        application.application.oldData.psaplsts
      );
      let description = gencode.prgedesc ? gencode.prgedesc : "";

      return returnSuccess(
        200,
        {
          application_number: application.application.newData.psaplref,
          application_date: await common.formatDate(
            application.application.newData.psapldat,
            "-"
          ),
          application_status: description,
        },
        res
      );
    } catch (err) {
      console.log(err);
    }
  }
};
exports.approval = async (req, res) => {
  //Validation
  try {
    let isValid2 = true;
    let errors2 = {};
    if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    if (!req.body.psaplsts) {
      isValid2 = false;
      errors2.psaplsts = "FIELDISREQUIRED";
    }
    if (!isValid2) return returnError(req, 400, errors2, res);
    // Retrieve existing application data
    const existingApplication = await psagtapl.findOne({
      where: { psaplref: req.body.id },
      raw: true,
    });
    if (!existingApplication)
      return returnError(req, 500, "NORECORDFOUND", res);

    if (req.body.psaplsts === "PEN") {
      let psmbrbnkobj = await psmbrbnk.findOne({
        where: { psaplref: req.body.id },
        raw: true,
      });

      let psmbradrobj = await psmbradr.findOne({
        where: { psaplref: req.body.id, psadrtyp: "REG" },
        raw: true,
      });
      let psmbradrh = await psmbradr.findOne({
        where: { psaplref: req.body.id, psadrtyp: "HOME" },
        raw: true,
      });
      let obj = {};
      if (psmbradrh) {
        obj.psadrad1h = psmbradrh.psadrad1;
        obj.psadrad2h = psmbradrh.psadrad2;
        obj.psadrad3h = psmbradrh.psadrad3;
        obj.psadrad4h = psmbradrh.psadrad4;
        obj.psadradph = psmbradrh.psadradp;
        obj.psadradch = psmbradrh.psadradc;
        obj.psadradsh = psmbradrh.psadrads;
      } else {
        obj.psadrad1h = "";
        obj.psadrad2h = "";
        obj.psadrad3h = "";
        obj.psadrad4h = "";
        obj.psadradph = "";
        obj.psadradch = "";
        obj.psadradsh = "";
      }

      //Validation
      const { errors, isValid } = validateApplicationInput(
        { ...existingApplication, ...psmbrbnkobj, ...psmbradrobj, ...obj },
        "S"
      );
      if (!isValid) return returnError(req, 400, errors, res);
    }
    if (req.body.psaplidn) {
      let is_exist = await psagtapl.findOne({
        where: {
          psaplsts: "APV",
          psaplidn: req.body.psaplidn,
          psaplref: { [Op.ne]: req.body.id },
        },
        raw: true,
      });
      if (is_exist)
        return returnError(req, 400, { psaplidn: "RECORDEXISTS" }, res);
    }
    if (!checkAuthorityMapping(existingApplication.psaplsts, req.user.psusrtyp))
      return returnError(req, 500, "INVALIDAUTHORITY", res);
    // Update Application Information
    await psagtapl.update(
      {
        psaplsts: req.body.psaplsts || existingApplication.psaplsts, // Application Status
        psaplstd: new Date(), // Application Status Date
        psaplapv: req.body.psaplsts === "APV" && req.user.psusrunm, // Application Approver
        psaplrmk: req.body.psaplrmk, // Application Approver Remarks

        mntuser: req.user.psusrunm, // Maintained User
      },
      { where: { psaplref: req.body.id } }
    );
    let updatedApp = await psagtapl.findOne({
      where: { psaplref: req.body.id },
    });
    createHistory(
      req.body.id,
      existingApplication.psaplsts,
      req.body.psaplsts,
      req.body.psaplrmk,
      req.user.psusrunm
    );

    // Write Maintenance Log -- Application
    common.writeMntLog(
      "psagtapl",
      existingApplication,
      updatedApp,
      req.body.id,
      "C",
      req.user.psusrunm,
      "Membership Application" // Actually Useless
    );

    if (req.body.psaplsts === "REJ" || req.body.psaplsts === "APV") {
      let notification = await psnotipf.findOne({
        where: {
          psnotcde: req.body.psaplsts === "APV" ? "APLAPV" : "APLREJ",
          psnotchn: "EML",
          psnotist: "Y",
        },
        raw: true,
      });
      let template = await common.formatTemplate(notification, "1", {
        psaplsal: updatedApp.psaplsal,
        psmbrnme: updatedApp.psaplnme,
        psaplref: updatedApp.psaplref,
        // psapltyp: application.application./psapltyp,
        psapldat: await common.formatDateTime(updatedApp.psapldat, "12"),
      });

      if (template && !_.isEmpty(template.msg))
        notification_common.triggerSendEmail(
          updatedApp.psapleml,
          req.body.psaplsts === "APV" ? "APLAPV" : "APLREJ",
          {
            psaplsal: updatedApp.psaplsal,
            psmbrnme: updatedApp.psaplnme,
            psaplref: updatedApp.psaplref,
            // psapltyp: application.application./psapltyp,
            psapldat: await common.formatDateTime(updatedApp.psapldat, "12"),
          },
          [],
        );
    }
    // Send Email & Push Notification
    if (req.body.psaplsts === "APV") {
      // Retrieve Application Prefix
      let prefix = await common.retrieveSpecificGenCodes(req, "MBR", "PREFIX");
      if (!prefix || _.isEmpty(prefix.prgedesc)) prefix = "";
      else prefix = prefix.prgedesc;

      let date = await common.formatDate(new Date(), "");

      // Retrieve Application Start Sequence
      let sqn = await common.retrieveSpecificGenCodes(req, "MBR", "SEQN");
      if (!sqn || _.isEmpty(sqn.prgedesc)) sqn = "1000";
      else sqn = sqn.prgedesc;

      // Check Recruited by Which Company
      let upline = await psmbrprf.findOne({
        where: {
          psmbruid: updatedApp.psaplrcb
        }, raw: true, attributes: ['psmbrcom']
      });
      let company = "";
      if (upline) {
        company = await psmbrcom.findOne({
          where: {
            pscomuid: upline.psmbrcom
          }, raw: true, attributes: ['pscomuid']
        });

        if (company) company = company.pscomuid
        else {
          company = await psmbrcom.findOne({ where: { pscomsts: 'Y' }, raw: true, attributes: ['pscomuid'] })
          if (company) company = company.pscomuid
        }
      }

      // Generate Application ID
      let next_sqn = await common.getNextRunning("MBR");
      if (!next_sqn || _.isEmpty("" + next_sqn)) next_sqn = sqn;
      else next_sqn = next_sqn;
      const psmbruid = next_sqn;
      let newMember = {
        psmbruid,
        psmbrnme: updatedApp.psaplnme,
        psmbrphn: updatedApp.psaplphn,
        psmbreml: updatedApp.psapleml,
        psmbrpnm: updatedApp.psaplnnm,
        psmbrraw: updatedApp.psaplphn,
        psmbrctc: updatedApp.psaplphn,
        psmbrsts: "A",
        psmbrstd: new Date(),
        psmbrdob: updatedApp.psapldob,
        psmbrtyp: "WA",
        psmbrtad: new Date(),
        psaplrcb: updatedApp.psaplrcb,
        psaplref: updatedApp.psaplref,
        psmbrcom: company,
        crtuser: req.user.psusrunm,
        mntuser: req.user.psusrunm,
      };

      let agent = await createAgentProfile(req, newMember);
      adjust_member_tier(psmbruid, "WA")

      let newUser = {
        psusrunm: updatedApp.psaplidn,
        psusrnam: updatedApp.psaplnme,
        psusreml: updatedApp.psapleml,
        psmbruid,
        psusrphn: updatedApp.psaplphn,

        crtuser: req.user.psusrunm,
        mntuser: req.user.psusrunm,
      };

      let user = await createUserProfile(req, newUser);
      // Update Address Information
      await psmbradr.update(
        {
          psmbruid,
          mntuser: req.user.psusrunm, // Maintained User
        },
        { where: { psaplref: updatedApp.psaplref } }
      );
      await psmbrbnk.update(
        {
          psmbruid,
          mntuser: req.user.psusrunm, // Maintained User
        },
        { where: { psaplref: updatedApp.psaplref } }
      );
      // Write Maintenance Log
      common.writeMntLog(
        "psmbradr",
        { psmbruid: "" },
        { psmbruid },
        updatedApp.psaplref + "-REG",
        "C",
        req.user.psusrunm,
        "Member Address Information" // Actually Useless
      );
      // Write Maintenance Log
      common.writeMntLog(
        "psmbradr",
        { psmbruid: "" },
        { psmbruid },
        updatedApp.psaplref + "-HOME",
        "C",
        req.user.psusrunm,
        "Member Address Information" // Actually Useless
      );
      // Write Maintenance Log
      common.writeMntLog(
        "psmbrbnk",
        { psmbruid: "" },
        { psmbruid },
        updatedApp.psaplref,
        "C",
        req.user.psusrunm,
        "Member Bank Information" // Actually Useless
      );
      // Write Maintenance Log
      common.writeMntLog(
        "psmbrprf",
        null,
        agent,
        agent.psmbruid,
        "A",
        req.user.psusrunm,
        "Member Profile" // Actually Useless
      );
      // Write Maintenance Log
      common.writeMntLog(
        "psusrprf",
        null,
        user,
        user.psusrunm,
        "A",
        req.user.psusrunm,
        "User Profile" // Actually Useless
      );
    }
    return returnSuccess(200, "RECORDUPDATED", res);
  } catch (err) {
    console.log(err);
  }
};

exports.delete = async (req, res) => {
  const id = req.body.id;
  if (!id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

  const transaction = await db.sequelize.transaction(); // Start a new transaction

  try {
    const apl = await findApplication(id, transaction);
    if (!apl) {
      await transaction.rollback(); // Roll back transaction if application is not found
      return returnError(req, 500, "NORECORDFOUND", res);
    }

    await deleteApplication(apl, transaction);
    const spo = await findBankDetails(id, transaction);
    if (spo) await deleteBankDetails(spo, transaction);

    const adr = await findAddresses(id, transaction);
    if (adr.length > 0) await deleteAddresses(adr, transaction);

    const docs = await findDocuments(id, transaction);
    if (docs.length > 0) await deleteDocuments(docs, transaction);

    await writeLogs(apl, spo, adr, docs, req.user.psusrunm, transaction);

    await transaction.commit(); // Commit the transaction if all operations succeed

    return returnSuccessMessage(req, 200, "RECORDDELETED", res);
  } catch (err) {
    await transaction.rollback(); // Roll back the transaction in case of an error
    console.log(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};

// Helper Functions
async function findApplication(id, transaction) {
  return await psagtapl.findOne({
    where: { psaplref: id },
    raw: true,
    transaction,
  });
}

async function deleteApplication(apl, transaction) {
  return await psagtapl.destroy({
    where: { id: apl.id },
    transaction,
  });
}

async function findBankDetails(id, transaction) {
  return await psmbrbnk.findOne({
    where: { psaplref: id },
    raw: true,
    transaction,
  });
}

async function deleteBankDetails(spo, transaction) {
  return await psmbrbnk.destroy({
    where: { psaplref: spo.psaplref },
    transaction,
  });
}

async function findAddresses(id, transaction) {
  return await psmbradr.findAll({
    where: { psaplref: id },
    raw: true,
    transaction,
  });
}

async function deleteAddresses(adr, transaction) {
  const ids = adr.map((item) => item.id);
  return await psmbradr.destroy({
    where: { id: ids },
    transaction,
  });
}

async function findDocuments(id, transaction) {
  return await psapldoc.findAll({
    where: { psaplref: id },
    raw: true,
    transaction,
  });
}

async function deleteDocuments(docs, transaction) {
  const ids = docs.map((item) => item.id);
  await psapldoc.destroy({
    where: { id: ids },
    transaction,
  });

  for (const doc of docs) {
    const filePath = generalConfig.applicationDocument + doc.psdocnme;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

async function writeLogs(apl, spo, adr, docs, username, transaction) {
  await common.writeMntLog(
    "psagtapl",
    null,
    null,
    apl.psaplref || "",
    "D",
    username,
    transaction
  );

  if (spo) {
    await common.writeMntLog(
      "psmbrbnk",
      null,
      null,
      spo.psaplref || "",
      "D",
      username,
      transaction
    );
  }

  for (const address of adr) {
    await common.writeMntLog(
      "psmbradr",
      null,
      null,
      apl.psaplref + "-" + address.psadrtyp,
      "D",
      username,
      transaction
    );
  }

  for (const doc of docs) {
    await common.writeMntLog(
      "psapldoc",
      null,
      null,
      doc.psdocfnm || "",
      "D",
      username,
      transaction
    );
  }
}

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

  let all = await psapldoc.findAll({
    where: { psaplref: req.body.psaplref },
    raw: true,
  });
  await psapldoc
    .create(
      {
        psdocsqn: String(all.length + 1),
        psdoctyp: "",
        psaplref: req.body.psaplref,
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
        await common.writeImage(
          generalConfig.documentTempPath,
          generalConfig.applicationDocument,
          // req.body.psdocnme,
          req.body.psdocnme,
          req.user.psusrunm,
          "3"
        );
      } catch (err) {
        await t.rollback();
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      }

      await t.commit();

      // let created = data.get({ plain: true });

      common.writeMntLog(
        "psapldoc",
        null,
        null,
        created.psaplref + "-" + created.psdocnme,
        "A",
        req.user.psusrunm,
        "Application Document",
        created.psaplref + "-" + created.psdocnme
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
  psapldoc
    .findOne({
      where: {
        psdocnme: id,
      },
      raw: true,
    })
    .then(async (data) => {
      if (data) {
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
  if (!_.isEmpty(req.query.psaplref)) {
    option.psaplref = req.query.psaplref;
  }

  const { count, rows } = await psapldoc.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    order: [["id", "ASC"]],
    raw: true,
    attributes: [
      "psaplref",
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
        extra: { file: "psapldoc", key: ["psaplref"] },
      },
      res
    );
  else return returnSuccess(200, { total: 0, data: [] }, res);
};

exports.update_document = async (req, res) => {
  // //Validation
  // const { errors, isValid } = validatePslondocInput(req.body, "C");
  // if (!isValid) return returnError(req, 400, errors, res);

  await psapldoc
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

        await psapldoc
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
              if (
                fs.existsSync(generalConfig.applicationDocument + doc.psdocnme)
              ) {
                fs.unlink(
                  generalConfig.applicationDocument + doc.psdocnme,
                  (err) => {
                    if (err) {
                      console.log(err);
                      return returnError(req, 500, "UNEXPECTEDERROR", res);
                    }
                  }
                );
              }

              try {
                await common.writeImage(
                  generalConfig.documentTempPath,
                  generalConfig.applicationDocument,
                  // req.body.psdocnme,
                  req.body.psdocnme,
                  req.user.psusurnm,
                  "3"
                );
              } catch (err) {
                await t.rollback();
                console.log(err);
                return returnError(req, 500, "UNEXPECTEDERROR", res);
              }
            }
            await t.commit();
            common.writeMntLog(
              "psapldoc",
              doc,
              await psapldoc.findByPk(doc.id, { raw: true }),
              doc.psdocnme,
              "C",
              req.user.psusrunm,
              "Loan Application Document",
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

  psapldoc
    .findOne({
      where: {
        psdocnme: id,
      },
      raw: true,
    })
    .then((obj) => {
      if (obj) {
        psapldoc
          .destroy({
            where: { id: obj.id },
          })
          .then(() => {
            if (
              fs.existsSync(generalConfig.applicationDocument + obj.psdocnme)
            ) {
              fs.unlinkSync(
                generalConfig.applicationDocument + obj.psdocnme,
                (err) => {
                  if (err) {
                    console.log(err);
                    return returnError(req, 500, "UNEXPECTEDERROR", res);
                  }
                }
              );
            }
            common.writeMntLog(
              "psapldoc",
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

function create_application_information(req, t) {
  return new Promise(async (resolve, reject) => {
    // Retrieve Application Prefix
    let prefix = await common.retrieveSpecificGenCodes(req, "APLREF", "PREFIX");
    if (!prefix || _.isEmpty(prefix.prgedesc)) prefix = "";
    else prefix = prefix.prgedesc;

    let date = await common.formatDate(new Date(), "");

    // Retrieve Application Start Sequence
    let sqn = await common.retrieveSpecificGenCodes(req, "APLREF", "SEQN");
    if (!sqn || _.isEmpty(sqn.prgedesc)) sqn = "0";
    else sqn = sqn.prgedesc;

    // Generate Application ID
    let next_sqn = await common.getNextRunning("APL");
    if (!next_sqn || _.isEmpty("" + next_sqn)) next_sqn = sqn;
    else next_sqn = date + next_sqn;
    const psaplref = next_sqn;

    // Create Applicant Information
    let resp = await psagtapl
      .create(
        {
          psaplref: psaplref, // Application Reference
          psaplnme: req.body.psaplnme, // Applicant Name
          psaplidn: req.body.psaplidn, // Applicant ID Number
          psaplidt: req.body.psaplidt, // Applicant ID Type
          psapldat: new Date(), // Application Date
          psapltyp: req.body.psapltyp, // Application Type
          psaplsts: "NEW", // Application Status (default to "NEW")
          psaplstd: new Date(), // Application Status Date
          psaplapv: req.body.psaplapv || null, // Application Approver (if applicable)
          psaplrmk: req.body.psaplrmk || null, // Application Approver Remarks (if applicable)
          psaplnnm: req.body.psaplnnm || "", // Applicant Nickname (optional)
          psaplrcb: req.body.psaplrcb || null, // Recruited By (if applicable)
          psapldob: req.body.psapldob, // Date of Birth / Incorporation
          psaplacd: req.body.psaplacd, // Highest Academic Qualification (if applicable)
          psaplcop: req.body.psaplcop || "", // Current Occupation
          psaplicn: req.body.psaplicn, // Income Tax Number
          psapleml: req.body.psapleml, // Applicant Email Address
          psaplphn: req.body.psaplphn, // Applicant Phone Number
          crtuser: req.user.psusrunm, // Created User
          mntuser: req.user.psusrunm, // Maintained User
        },

        { transaction: t }
      )
      .catch((err) => {
        console.log("Create Applicant Information Error", err);
        return false;
      });
    if (resp) resp = resp.get({ plain: true });
    else return reject(false);

    // Create Applicant's Address
    let addr_resp = await create_address(t, req, psaplref).catch((err) => {
      console.log("Create Applicant Address Error", err);
      return false;
    });
    if (!addr_resp) return resolve({ error: true, errors: "CREATEADDRERROR" });
    // Create Applicant's Address
    let addr_home_resp = await create_address_home(t, req, psaplref).catch(
      (err) => {
        console.log("Create Applicant Address Error", err);
        return false;
      }
    );
    if (!addr_home_resp)
      return resolve({ error: true, errors: "CREATEADDRERROR" });

    let bank_resp = await create_bank_information(t, req, psaplref).catch(
      (err) => {
        console.log("Create Applicant Company Error", err);
        return false;
      }
    );

    if (!bank_resp) return reject(false);

    return resolve({
      error: false,
      application: resp,
      address: addr_resp,
      address_home: addr_home_resp,
      bank: bank_resp,
    });
  });
}

async function create_address(t, req, psaplref) {
  try {
    const createdAddress = await psmbradr.create(
      {
        psaplref, // Application Reference
        psmbruid: req.body.psmbruid, // Agent ID
        pscifuid: req.body.pscifuid, // Customer ID
        psadrtyp: "REG", // Address Type
        psadrad1: req.body.psadrad1, // Address Line 1
        psadrad2: req.body.psadrad2, // Address Line 2 (optional)
        psadrad3: req.body.psadrad3, // Address Line 3 (optional)
        psadrad4: req.body.psadrad4, // Address Line 4 (optional)
        psadradp: req.body.psadradp, // Address Postal Code
        psadradc: req.body.psadradc, // Address City
        psadrads: req.body.psadrads, // Address State
        crtuser: req.user.psusrunm, // Created User
        mntuser: req.user.psusrunm, // Maintained User
      },
      { transaction: t }
    );

    // Get plain data from createdAddress
    const created = createdAddress.get({ plain: true });
    return created;
  } catch (error) {
    throw error;
  }
}

function create_address_home(t, req, psaplref) {
  return new Promise(async (resolve, reject) => {
    await psmbradr
      .create(
        {
          psaplref, // Application Reference
          psmbruid: req.body.psmbruid, // Agent ID
          pscifuid: req.body.pscifuid, // Customer ID
          psadrtyp: "HOME", // Address Type
          psadrad1: req.body.psadrad1h, // Address Line 1
          psadrad2: req.body.psadrad2h || "", // Address Line 2 (optional)
          psadrad3: req.body.psadrad3h || "", // Address Line 3 (optional)
          psadrad4: req.body.psadrad4h || "", // Address Line 4 (optional)
          psadradp: req.body.psadradph, // Address Postal Code
          psadradc: req.body.psadradch, // Address City
          psadrads: req.body.psadradsh, // Address State
          crtuser: req.user.psusrunm, // Created User
          mntuser: req.user.psusrunm, // Maintained User
        },

        { transaction: t }
      )
      .then((resp) => {
        let created = resp.get({ plain: true });
        return resolve(created);
      })
      .catch((err) => {
        return reject(err);
      });
  });
}

function create_bank_information(t, req, reference) {
  return new Promise(async (resolve, reject) => {
    // Create Applicant's Company Information
    let resp = await psmbrbnk
      .create(
        {
          psaplref: reference, // Application Reference
          psmbruid: req.body.psmbruid, // Agent ID
          pscifuid: req.body.pscifuid, // Customer ID
          psbnkref: req.body.psbnkref, // Bank Reference
          psbnknme: req.body.psbnknme, // Bank Name
          psbnkacn: req.body.psbnkacn, // Bank Account Number
          psbnkhol: req.body.psbnkhol, // Bank Account Holder Name
          psbnkrgn: req.body.psbnkrgn, // Bank Account NRIC / Reg No
          psbnkdft: "Y", // Default Bank Account Indicator
          psspophn: req.body.psspophn, // Spouse Phone Number
          crtuser: req.user.psusrunm, // Created User
          mntuser: req.user.psusrunm, // Maintained User
        },

        // Continue with your existing code logic for saving or processing the applicationData

        { transaction: t }
      )
      .catch((err) => {
        console.log("Error Creating Company Information", err);
        return false;
      });

    if (resp) resp = resp.get({ plain: true });
    else return reject("FAILED TO CREATE COMPANY INFORMATION");

    return resolve(resp);
  });
}

function update_application_information(req, t, applicationId) {
  return new Promise(async (resolve, reject) => {
    try {
      // Retrieve existing application data
      const existingApplication = await psagtapl.findOne({
        where: { psaplref: applicationId },
        raw: true,
      });
      if (!existingApplication) return reject("NORECORDFOUND");

      if (
        !checkAuthorityMapping(existingApplication.psaplsts, req.user.psusrtyp)
      )
        return reject("INVALIDAUTHORITY");

      // Update Application Information
      await psagtapl.update(
        {
          psaplnme: req.body.psaplnme, // Applicant Name
          psaplidn: req.body.psaplidn, // Applicant ID Number
          psaplidt: req.body.psaplidt, // Applicant ID Type
          psapltyp: req.body.psapltyp, // Applicant ID Type
          // psapldat: new Date(), // Application Date
          // psapltyp: req.body.psapltyp, // Application Type
          psaplstd: new Date(), // Application Status Date
          psaplapv: req.body.psaplapv, // Application Approver
          psaplrmk: req.body.psaplrmk, // Application Approver Remarks
          psaplnnm: req.body.psaplnnm, // Applicant Nickname
          // psaplrcb: req.body.psaplrcb || existingApplication.psaplrcb, // Recruited By
          psapldob: req.body.psapldob, // Date of Birth
          psaplacd: req.body.psaplacd, // Highest Academic Qualification
          psaplcop: req.body.psaplcop, // Current Occupation
          psaplicn: req.body.psaplicn, // Income Tax Number
          psapleml: req.body.psapleml, // Applicant Email Address
          psaplphn: req.body.psaplphn, // Applicant Phone Number
          crtuser: req.user.psusrunm, // Maintained User (creator remains the same)
          mntuser: req.user.psusrunm, // Maintained User
        },
        { where: { psaplref: applicationId }, transaction: t }
      );
      const updatedApp = await psagtapl.findOne({
        where: { psaplref: applicationId },
        transaction: t,
      });
      // Create Address Update Logic
      let addr_resp = await update_address(t, req, applicationId).catch(
        (err) => {
          console.log("Update Applicant Address Error", err);
          return false;
        }
      );
      if (!addr_resp)
        return resolve({ error: true, errors: "UPDATEADDRERROR" });

      // Create Home Address Update Logic
      let addr_home_resp = await update_address_home(
        t,
        req,
        applicationId
      ).catch((err) => {
        console.log("Update Applicant Home Address Error", err);
        return false;
      });
      if (!addr_home_resp)
        return resolve({ error: true, errors: "UPDATEADDRERROR" });

      // Create Bank Information Update Logic
      let bank_resp = await update_bank_information(
        t,
        req,
        updatedApp.psaplref
      ).catch((err) => {
        console.log("Update Applicant Bank Information Error", err);
        return false;
      });
      if (!bank_resp) return reject(false);

      return resolve({
        error: false,
        application: {
          oldData: existingApplication,
          newData: updatedApp.get({ plain: true }),
        },
        address: addr_resp,
        address_home: addr_home_resp,
        bank: bank_resp,
      });
    } catch (error) {
      console.error("Error updating application information:", error);
      reject(error);
    }
  });
}

function update_address(t, req, psaplref) {
  return new Promise(async (resolve, reject) => {
    try {
      // Retrieve existing address
      const existingAddress = await psmbradr.findOne({
        where: { psaplref, psadrtyp: "REG" },
      });
      if (!existingAddress) return reject("NORECORDFOUND");

      // Update Address Information
      await psmbradr.update(
        {
          psadrad1: req.body.psadrad1, // Address Line 1
          psadrad2: req.body.psadrad2, // Address Line 2
          psadrad3: req.body.psadrad3, // Address Line 3
          psadrad4: req.body.psadrad4, // Address Line 4
          psadradp: req.body.psadradp, // Address Postal Code
          psadradc: req.body.psadradc, // Address City
          psadrads: req.body.psadrads, // Address State
          mntuser: req.user.psusrunm, // Maintained User
        },
        { where: { psaplref, psadrtyp: "REG" }, transaction: t }
      );
      // Fetch the updated address
      const updatedAddress = await psmbradr.findOne({
        where: { psaplref, psadrtyp: "REG" },
        transaction: t,
      });
      return resolve({
        oldData: existingAddress,
        newData: updatedAddress.get({ plain: true }),
      });
    } catch (error) {
      return reject(error);
    }
  });
}

function update_address_home(t, req, psaplref) {
  return new Promise(async (resolve, reject) => {
    try {
      // Retrieve existing home address
      const existingHomeAddress = await psmbradr.findOne({
        where: { psaplref, psadrtyp: "HOME" },
      });
      if (!existingHomeAddress) return reject("NORECORDFOUND");

      // Update Home Address Information
      await psmbradr.update(
        {
          psadrad1: req.body.psadrad1h, // Address Line 1
          psadrad2: req.body.psadrad2h, // Address Line 2
          psadrad3: req.body.psadrad3h, // Address Line 3
          psadrad4: req.body.psadrad4h, // Address Line 4
          psadradp: req.body.psadradph, // Address Postal Code
          psadradc: req.body.psadradch, // Address City
          psadrads: req.body.psadradsh, // Address State
          mntuser: req.user.psusrunm, // Maintained User
        },
        { where: { psaplref, psadrtyp: "HOME" }, transaction: t }
      );

      let updatedHomeAddress = await psmbradr.findOne({
        where: { psaplref, psadrtyp: "HOME" },
        transaction: t,
      });
      return resolve({
        oldData: existingHomeAddress,
        newData: updatedHomeAddress.get({ plain: true }),
      });
    } catch (error) {
      return reject(error);
    }
  });
}

function update_bank_information(t, req, reference) {
  return new Promise(async (resolve, reject) => {
    try {
      // Retrieve existing bank information
      const existingBankInfo = await psmbrbnk.findOne({
        where: { psaplref: reference },
      });
      if (!existingBankInfo) return reject("NORECORDFOUND");

      // Update Bank Information
      await psmbrbnk.update(
        {
          psmbruid: req.body.psmbruid, // Agent ID
          pscifuid: req.body.pscifuid, // Customer ID
          psbnkref: req.body.psbnkref, // Bank Reference
          psbnknme: req.body.psbnknme, // Bank Name
          psbnkacn: req.body.psbnkacn, // Bank Account Number
          psbnkhol: req.body.psbnkhol, // Bank Account Holder Name
          psbnkrgn: req.body.psbnkrgn, // Bank Account NRIC / Reg No
          psbnkdft: req.body.psbnkdft, // Default Bank Account Indicator
          psspophn: req.body.psspophn, // Spouse Phone Number
          mntuser: req.user.psusrunm, // Maintained User
        },
        { where: { psaplref: reference }, transaction: t }
      );

      let updatedBankInfo = await psmbrbnk.findOne({
        where: { psaplref: reference },
        transaction: t,
      });
      console.log("HEREE", updatedBankInfo);
      return resolve({
        oldData: existingBankInfo,
        newData: updatedBankInfo.get({ plain: true }),
      });
    } catch (error) {
      return reject(error);
    }
  });
}

function get_display_name(id) {
  return new Promise(async (resolve, reject) => {
    let name = "";

    let member = await psmbrprf.findOne({
      where: { [Op.or]: [{ psmbruid: id }, { psmbreml: id }] },
      raw: true,
    });
    if (member)
      name = member.psmbrfnm
        ? member.psmbrfnm
        : member.psmbrpnm
          ? member.psmbrpnm
          : member.psmbrnme;
    else {
      let user = await psusrprf.findOne({ where: { psusrunm: id }, raw: true });
      if (user) name = user.psusrnam;
    }
    return resolve(name);
  });
}

const checkAuthorityMapping = (status, authority) =>
  (status === "NEW" && authority === "AGT") ||
  (status !== "NEW" &&
    status !== "REJ" &&
    status !== "APV" &&
    authority === "ADM");

function getActionsForStatus(status) {
  const actionsMap = {
    NEW: ["NEW", "PEN"],
    PEN: ["PEN", "REJ", "PAV"],
    PAV: ["PAV", "APV", "REJ"],
  };

  return actionsMap[status] || [];
}

async function createHistory(
  psaplref,
  oldStatus,
  newStatus,
  remarks,
  username
) {
  try {
    const record = await psaplhis.create({
      psaplref: psaplref,
      psaplsto: oldStatus,
      psaplstn: newStatus,
      psaplstd: new Date(),
      psaplrmk: remarks,
      crtuser: username,
      mntuser: username,
    });
    return record.get({ plain: true });
  } catch (error) {
    console.error("Error creating record:", error);
    throw error;
  }
}

const createAgentProfile = async (req, data) => {
  try {
    // Assuming 'psmbrprf' is the model name and it has already been imported
    // Define regex to capture country code and the rest of the phone number
    const result = parsePhoneNumber(data.psmbrphn);

    const newRecord = await psmbrprf.create({
      psmbruid: data.psmbruid,
      psmbrnme: data.psmbrnme,
      psmbrphn: data.psmbrphn,
      psmbreml: data.psmbreml,
      psmbrpnm: data.psmbrpnm || "",
      psmbrraw: result ? result.rawPhoneNumber : data.psmbrphn,
      psmbrctc: result ? result.countryCode : "",
      psmbrsts: data.psmbrsts || "",
      psmbrstd: data.psmbrstd || new Date(),
      psmbrdob: data.psmbrdob || "",
      psmbrtyp: data.psmbrtyp,
      psaplref: data.psaplref,
      psmbrtad: data.psmbrtad || new Date(),
      psaplrcb: data.psaplrcb,
      crtuser: data.crtuser || "",
      mntuser: data.mntuser || "",
    });
    console.log("Record created successfully:", newRecord);
    return newRecord.get({ plain: true });
  } catch (error) {
    console.error("Error creating record:", error);
    throw error;
  }
};
const createUserProfile = async (req, data) => {
  try {
    // let gencode = await common.retrieveSpecificGenCodes(req, "AGT", "PWD");
    // let description = gencode.prgedesc ? gencode.prgedesc : "ABC123";


    // Assuming 'psmbrprf' is the model name and it has already been imported
    const newRecord = await psusrprf.create({
      psusrunm: data.psusrunm,
      psusrnam: data.psusrnam,
      psusreml: data.psmbreml,
      psusrpwd: await hashPassword(data.psusrunm),
      psusrsts: "A",
      psusrtyp: "AGT",
      psusrphn: data.psusrphn,
      psusrrol: "AGT",
      psfstlgn: true,
      psmbruid: data.psmbruid,
      crtuser: data.crtuser || "",
      mntuser: data.mntuser || "",
    });

    console.log("Record created successfully:", newRecord);
    return newRecord.get({ plain: true });
  } catch (error) {
    console.error("Error creating record:", error);
    throw error;
  }
};

function parsePhoneNumber(fullPhoneNumber) {
  // Define regex to capture country code and the rest of the phone number
  const phoneRegex = /^\+?(\d{1,3})\s?(\d+)$/;

  // Match the input with regex
  const match = fullPhoneNumber.match(phoneRegex);

  // Check if the match is valid
  if (match) {
    const countryCode = match[1];
    const rawPhoneNumber = match[2];
    return { countryCode, rawPhoneNumber };
  } else {
    // Return null if the phone number format is invalid
    return null;
  }
}

async function hashPassword(password) {
  try {
    // Define the salt rounds (usually between 10-12 for production)
    const saltRounds = 10;

    // Generate a salt and hash the password
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    return hashedPassword;
  } catch (error) {
    console.error("Error hashing password:", error);
    throw error;
  }
}
