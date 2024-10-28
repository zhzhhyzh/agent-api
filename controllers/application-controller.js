// Import
const db = require("../models");
const _ = require("lodash");
const fs = require("fs");
// Table File
const psagtapl = db.psagtapl;
const psmbrspo = db.psmbrspo;
const psmbradr = db.psmbradr;
const psmbrcom = db.psmbrcom;
const psmbrfap = db.psmbrfap;
const psapldoc = db.psapldoc;
const prgencde = db.prgencde;
const psaplckl = db.psaplckl;
const psmbrprf = db.psmbrprf;
const pstiepar = db.pstiepar;
const psfappar = db.psfappar;
const psnotipf = db.psnotipf;
const pstrcpar = db.pstrcpar;
const psodrmas = db.psodrmas;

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
const file_common = require("../common/file_common");
const order_common = require("../common/order_common");
const member_common = require("../common/member_common");
const wallet_common = require("../common/wallet_common");

// Input Validation
const validateApplicationInput = require("../validation/application-validation");
const validatePsmbrfapInput = require("../validation/psmbrfap-validation");
const { default: psmbrbnk } = require("../models/psmbrbnk");
const { errors } = require("puppeteer");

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
  if (req.query.psaplsts && req.query.psaplsts !== "NEW")
    option.psaplsts = req.query.psaplsts;
  if (req.query.psapltyp) option.psapltyp = req.query.psapltyp;
  if (req.query.psaplsts === "NEW") {
    let start = new Date();
    start.setHours(0, 0, 0, 0);
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    option.psapldat = {
      [Op.and]: [{ [Op.gte]: start }, { [Op.lte]: end }],
    };
  }
  const { count, rows } = await psagtapl.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    raw: true,
  });

  let newRows = [];
  for (var i = 0; i < rows.length; i++) {
    let obj = rows[i];
    let tier = await pstiepar.findOne({ where: { pstiecde: obj.psapltyp } });
    if (tier) obj.psapltypdsc = tier.pstiedsc;
    else obj.psapltypdsc = "";

    if (!_.isEmpty(obj.crtuser)) {
      obj.crtuser = await member_common.get_display_name(obj.crtuser);
    }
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
    newRows.push(obj);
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
        extra: { file: "psagtapl", key: ["psaplref"] },
      },
      res
    );
  else
    return returnSuccess(
      200,
      { total: 0, data: [], extra: { file: "psagtapl", key: ["psaplref"] } },
      res
    );
};

exports.findOne = async (req, res) => {
  let id = req.query.id;
  let tab = req.query.tab;
  if (!id ) return returnError(req, 500, "RECORDIDISREQUIRED", res);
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


            return returnSuccess(
              200,
              { ...obj, ...psmbrbnkobj, ...psmbradrobj, },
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
    let notipf = await notification_common.getTemplateInformation(
      "APPLSUB",
      "EML"
    );
    if (notipf) {
      let receivers = await common.formatReceiver([member.psmbreml], "EML");
      let members_with_lang =
        receivers && receivers.members_lang && receivers.members_lang.length > 0
          ? receivers.members_lang
          : receivers.not_found;

      if (members_with_lang.length > 0) {
        let toSend = await common.formatEmailRecvContent(
          members_with_lang,
          notipf,
          {
            psaplsal: application.application.psaplsal,
            psaplnme: application.application.psaplnme,
            psaplref: application.application.psaplref,
            psapltyp: application.application.psapltyp,
            psapldat: await common.formatDateTime(
              application.application.psapldat,
              "12"
            ),
          }
        );

        await notification_common
          .bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde)
          .catch((err) => {
            console.log("Send Email Error", err);
          });
        // return returnSuccessMessage(req, 200, "EMAILSENT", res);
      }
    }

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
      member.psmbruid,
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

    // Send Email & Push Notification
    let notipf = await notification_common.getTemplateInformation(
      "APPLSUB",
      "EML"
    );
    if (notipf) {
      let receivers = await common.formatReceiver([member.psmbreml], "EML");
      let members_with_lang =
        receivers && receivers.members_lang && receivers.members_lang.length > 0
          ? receivers.members_lang
          : receivers.not_found;

      if (members_with_lang.length > 0) {
        let toSend = await common.formatEmailRecvContent(
          members_with_lang,
          notipf,
          {
            psaplsal: application.application.psaplsal,
            psaplnme: application.application.psaplnme,
            psaplref: application.application.psaplref,
            psapltyp: application.application.psapltyp,
            psapldat: await common.formatDateTime(
              application.application.psapldat,
              "12"
            ),
          }
        );

        await notification_common
          .bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde)
          .catch((err) => {
            console.log("Send Email Error", err);
          });
        // return returnSuccessMessage(req, 200, "EMAILSENT", res);
      }
    }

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
exports.approval = async (req, res) => {
  //Validation
  const isValid = true
  if(!req.body.psaplsts) errors.psaplsts = "FIELDISREQUIRED"
  if (!isValid) return returnError(req, 400, errors, res);
// Retrieve existing application data
const existingApplication = await psagtapl.findOne({where:{psaplref:applicationId},raw:true});
if (!existingApplication) return returnError(req,500,"NORECORDFOUND",res);

// Update Application Information
let updatedApp = await psagtapl.update(
  {

    psaplsts: req.body.psaplsts || existingApplication.psaplsts, // Application Status
    psaplstd: new Date(), // Application Status Date
    psaplapv: req.user.psusrunm, // Application Approver
    psaplrmk: req.body.psaplrmk || existingApplication.psaplrmk, // Application Approver Remarks
  
    mntuser: req.user.psusrunm, // Maintained User
  },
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

   
    // Send Email & Push Notification
    let notipf = await notification_common.getTemplateInformation(
      req.body.psaplsts==="APV"?"APPLAPV":"APPLREJ",
      "EML"
    );
    if (notipf) {
      let receivers = await common.formatReceiver([member.psmbreml], "EML");
      let members_with_lang =
        receivers && receivers.members_lang && receivers.members_lang.length > 0
          ? receivers.members_lang
          : receivers.not_found;

      if (members_with_lang.length > 0) {
        let toSend = await common.formatEmailRecvContent(
          members_with_lang,
          notipf,
          {
            psaplsal: application.application.psaplsal,
            psaplnme: application.application.psaplnme,
            psaplref: application.application.psaplref,
            psapltyp: application.application.psapltyp,
            psapldat: await common.formatDateTime(
              application.application.psapldat,
              "12"
            ),
          }
        );

        await notification_common
          .bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde)
          .catch((err) => {
            console.log("Send Email Error", err);
          });
        // return returnSuccessMessage(req, 200, "EMAILSENT", res);
      }
    }

    return returnSuccess(
      200,
      "RECORDUPDATED",
      res
    );
  
};

exports.delete = (req, res) => {
  const id = req.body.id;
  if (!id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
  psagtapl
    .findOne({
      where: {
        psaplref: id,
      },
      raw: true,
    })
    .then((apl) => {
      if (apl) {
        psagtapl
          .destroy({
            where: { id: apl.id },
          })
          .then(() => {
            psmbrbnk
              .findOne({
                where: {
                  psaplref: id,
                },
                raw: true,
              })
              .then((spo) => {
                // if (spo) {
                psmbrbnk
                  .destroy({
                    where: { psaplref: apl.psaplref },
                  })
                  .then(() => {
                    psmbradr
                      .findAll({
                        where: {
                          psaplref: id,
                        },
                        raw: true,
                      })
                      .then((adr) => {
                        // if (adr) {
                        psmbradr
                          .destroy({
                            where: { id: adr.map((item) => item.id) },
                          })

                          .then(() => {
                            psapldoc
                              .findAll({
                                where: {
                                  psaplref: id,
                                },
                                raw: true,
                              })
                              .then((docs) => {
                                // if (fap.length>0) {
                                psapldoc
                                  .destroy({
                                    where: {
                                      id: docs.map((item) => item.id),
                                    },
                                  })

                                  .then(() => {
                                    common.writeMntLog(
                                      "psagtapl",
                                      null,
                                      null,
                                      apl.psaplref || "",
                                      "D",
                                      req.user.psusrunm
                                    );

                                    if (spo) {
                                      common.writeMntLog(
                                        "psmbrbnk",
                                        null,
                                        null,
                                        spo.psaplref || "",
                                        "D",
                                        req.user.psusrunm
                                      );
                                    }

                                    for (var i = 0; i < adr.length; i++) {
                                      common.writeMntLog(
                                        "psmbradr",
                                        null,
                                        null,
                                        id + "-" + adr[i].psadrtyp,
                                        "D",
                                        req.user.psusrunm
                                      );
                                    }

                                    for (var i = 0; i < docs.length; i++) {
                                      if (
                                        fs.existsSync(
                                          generalConfig.applicationDocument +
                                            docs[i].psdocnme
                                        )
                                      )
                                        fs.unlinkSync(
                                          generalConfig.applicationDocument +
                                            docs[i].psdocnme
                                        );
                                      common.writeMntLog(
                                        "psapldoc",
                                        null,
                                        null,
                                        docs[i].psdocfnm || "",
                                        "D",
                                        req.user.psusrunm
                                      );
                                    }

                                    return returnSuccessMessage(
                                      req,
                                      200,
                                      "RECORDDELETED",
                                      res
                                    );
                                  })
                                  .catch((err) => {
                                    console.log(err);
                                    return returnError(
                                      req,
                                      500,
                                      "UNEXPECTEDERROR",
                                      res
                                    );
                                  });
                                // } else
                                //   return returnError(
                                //     req,
                                //     500,
                                //     "NORECORDFOUND",
                                //     res
                                //   );
                              })
                              .catch((err) => {
                                console.log(err);
                                return returnError(
                                  req,
                                  500,
                                  "UNEXPECTEDERROR",
                                  res
                                );
                              });
                          })
                          .catch((err) => {
                            console.log(err);
                            return returnError(
                              req,
                              500,
                              "UNEXPECTEDERROR",
                              res
                            );
                          });
                        // } else
                        //   return returnError(
                        //     req,
                        //     500,
                        //     "NORECORDFOUND",
                        //     res
                        //   );
                      })
                      .catch((err) => {
                        console.log(err);
                        return returnError(req, 500, "UNEXPECTEDERROR", res);
                      });
                  })
                  .catch((err) => {
                    console.log(err);
                    return returnError(req, 500, "UNEXPECTEDERROR", res);
                  });
                // } else
                //   return returnError(
                //     req,
                //     500,
                //     "NORECORDFOUND",
                //     res
                //   );
              })
              .catch((err) => {
                console.log(err);
                return returnError(req, 500, "UNEXPECTEDERROR", res);
              });
          })
          .catch((err) => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          });
        // }
        // else
        //   return returnError(
        //     req,
        //     500,
        //     "NORECORDFOUND",
        //     res
        //   );
      }
    })
    .catch((err) => {
      console.log(err);
      return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
};

exports.upload_document = async (req, res) => {
  if (!req.body.psdocnme)
    return returnError(req, 400, { psdocnme: "FIELDISREQUIRED" }, res);
  // if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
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
          "10"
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
                  "10"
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
    if (!prefix || _.isEmpty(prefix.prgedesc)) prefix = "A";
    else prefix = prefix.prgedesc;

    let date = await common.formatDate(new Date(), "");

    // Retrieve Application Start Sequence
    let sqn = await common.retrieveSpecificGenCodes(req, "APLREF", "SEQN");
    if (!sqn || _.isEmpty(sqn.prgedesc)) sqn = "0";
    else sqn = sqn.prgedesc;

    // Generate Application ID
    let next_sqn = await common.getNextRunning("APL");
    if (!next_sqn || _.isEmpty("" + next_sqn)) next_sqn = sqn;
    else next_sqn = prefix + "-" + date + "-" + next_sqn;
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
          psaplsts: req.body.psaplsts || "PEN", // Application Status (default to "PEN")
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
    let addr_resp = await create_address(t, psaplref, req).catch((err) => {
      console.log("Create Applicant Address Error", err);
      return false;
    });
    if (!addr_resp) return resolve({ error: true, errors: "CREATEADDRERROR" });
    // Create Applicant's Address
    let addr_home_resp = await create_address_home(t, psaplref, req).catch(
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

function create_address(t, req, psaplref) {
  return new Promise(async (resolve, reject) => {
    await psmbradr
      .create(
        {
          psaplref, // Application Reference
          psmbruid: req.body.psmbruid, // Agent ID
          pscifuid: req.body.pscifuid, // Customer ID
          psadrtyp: req.body.psadrtyp, // Address Type
          psadrad1: req.body.psadrad1, // Address Line 1
          psadrad2: req.body.psadrad2 || "", // Address Line 2 (optional)
          psadrad3: req.body.psadrad3 || "", // Address Line 3 (optional)
          psadrad4: req.body.psadrad4 || "", // Address Line 4 (optional)
          psadradp: req.body.psadradp, // Address Postal Code
          psadradc: req.body.psadradc, // Address City
          psadrads: req.body.psadrads, // Address State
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

function create_address_home(t, req, psaplref) {
  return new Promise(async (resolve, reject) => {
    await psmbradr
      .create(
        {
          psaplref, // Application Reference
          psmbruid: req.body.psmbruid, // Agent ID
          pscifuid: req.body.pscifuid, // Customer ID
          psadrtyp: req.body.psadrtyph, // Address Type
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
          psbnkdft: req.body.psbnkdft, // Default Bank Account Indicator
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
      const existingApplication = await psagtapl.findOne({where:{psaplref:applicationId},raw:true});
      if (!existingApplication) return reject("NORECORDFOUND");

      // Update Application Information
      let updatedApp = await psagtapl.update(
        {
          psaplnme: req.body.psaplnme || existingApplication.psaplnme, // Applicant Name
          psaplidn: req.body.psaplidn || existingApplication.psaplidn, // Applicant ID Number
          psaplidt: req.body.psaplidt || existingApplication.psaplidt, // Applicant ID Type
          // psapldat: new Date(), // Application Date
          psapltyp: req.body.psapltyp || existingApplication.psapltyp, // Application Type
          // psaplsts: req.body.psaplsts || existingApplication.psaplsts, // Application Status
          psaplstd: new Date(), // Application Status Date
          psaplapv: req.body.psaplapv || existingApplication.psaplapv, // Application Approver
          psaplrmk: req.body.psaplrmk || existingApplication.psaplrmk, // Application Approver Remarks
          psaplnnm: req.body.psaplnnm || existingApplication.psaplnnm, // Applicant Nickname
          // psaplrcb: req.body.psaplrcb || existingApplication.psaplrcb, // Recruited By
          psapldob: req.body.psapldob || existingApplication.psapldob, // Date of Birth
          psaplacd: req.body.psaplacd || existingApplication.psaplacd, // Highest Academic Qualification
          psaplcop: req.body.psaplcop || existingApplication.psaplcop, // Current Occupation
          psaplicn: req.body.psaplicn || existingApplication.psaplicn, // Income Tax Number
          psapleml: req.body.psapleml || existingApplication.psapleml, // Applicant Email Address
          psaplphn: req.body.psaplphn || existingApplication.psaplphn, // Applicant Phone Number
          crtuser: req.user.psusrunm, // Maintained User (creator remains the same)
          mntuser: req.user.psusrunm, // Maintained User
        },
        { transaction: t }
      );

      // Create Address Update Logic
      let addr_resp = await update_address(t, req, updatedApp.psaplref).catch(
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
        updatedApp.psaplref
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
        where: { psaplref, psadrtyp: req.body.psadrtyp },
      });
      if (!existingAddress) return reject("NORECORDFOUND");

      // Update Address Information
      let updatedAddress = await psmbradr.update(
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
        { transaction: t }
      );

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
        where: { psaplref, psadrtyp: req.body.psadrtyph },
      });
      if (!existingHomeAddress) return reject("NORECORDFOUND");

      // Update Home Address Information
      let updatedHomeAddress = await psmbradr.update(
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
        { transaction: t }
      );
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
      let updatedBankInfo = await psmbrbnk.update(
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
        { transaction: t }
      );
      return resolve({
        oldData: existingBankInfo,
        newData: updatedBankInfo.get({ plain: true }),
      });
    } catch (error) {
      return reject(error);
    }
  });
}
