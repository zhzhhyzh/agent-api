// Import
const db = require("../models");
const _ = require("lodash");
const bcrypt = require("bcryptjs");
const moment = require("moment");
const qrcode = require("qrcode");
const { v4: uuidv4 } = require("uuid");

// Table File
const psmbrprf = db.psmbrprf;
const pssysvrf = db.pssysvrf;
const psusrprf = db.psusrprf;
const pstiepar = db.pstiepar;
const psmbrths = db.psmbrths;
const psbnrimg = db.psbnrimg;
const psmbrnot = db.psmbrnot;
const psmbrprg = db.psmbrprg;
const psmbrrqt = db.psmbrrqt;
const pssysann = db.pssysann;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");
const connection = require("../common/db");
const file_common = require("../common/file_common");

// Input Validation
const validatePsmbrprfInput = require("../validation/psmbrprf-validation");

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
        { psmbruid: { [Op.eq]: req.query.search } },
        { psmbruid: { [Op.like]: "%" + req.query.search + "%" } },
        { psmbrnam: { [Op.eq]: req.query.search } },
        { psmbrnam: { [Op.like]: "%" + req.query.search + "%" } },

        { psmbreml: { [Op.eq]: req.query.search } },
        { psmbreml: { [Op.like]: "%" + req.query.search + "%" } },
      ],
    };
  }

  if (req.query.psmbrphn && !_.isEmpty(req.query.psmbrphn)) {
    option.psmbrphn = {
      [Op.or]: [
        { [Op.like]: "%" + req.query.psmbrphn + "%" },
        { [Op.eq]: req.query.psmbrphn },
      ],
    };
  }
  if (req.query.psmbrtyp && !_.isEmpty(req.query.psmbrtyp))
    option.psmbrtyp = req.query.psmbrtyp;

  const { count, rows } = await psmbrprf.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    order: [["id", "ASC"]],
    raw: true,
    attributes: [
      ["psmbruid", "id"],
      "psmbruid",
      "psmbrnam",
      "psmbrphn",
      "psmbreml",
      "psmbrdob",
      "psmbrtyp",
      "psmbrpts",
      "psmbracs",
      "psmbrchk",
      "psmbrchd",
      "psmbrack",
    ],
  });

  let newRows = [];
  for (var i = 0; i < rows.length; i++) {
    let obj = rows[i];

    if (!_.isEmpty(obj.psmbrchk)) {
      let gencode = await common.retrieveSpecificGenCodes(
        req,
        "YESORNO",
        obj.psmbrchk
      );
      obj.psmbrchkdsc = gencode.prgedesc ? gencode.prgedesc : "";
    }

    if (!_.isEmpty(obj.psmbrtyp)) {
      let tier = await pstiepar.findOne({
        where: {
          pstiecde: obj.psmbrtyp,
        },
        raw: true,
      });

      if (tier)
        obj.psmbrtypdsc =
          req.headers["locale"] && req.headers["locale"].toLowerCase() == "zh"
            ? tier.pstields
            : tier.pstiedsc;
      else obj.psmbrtypdsc = obj.psmbrtyp;
    }

    obj.psmbrpts = parseInt(obj.psmbrpts);
    newRows.push(obj);
  }

  if (count > 0)
    return returnSuccess(
      200,
      {
        total: count,
        data: newRows,
        extra: { file: "psmbrprf", key: ["psmbruid"] },
      },
      res
    );
  else return returnSuccess(200, { total: 0, data: [] }, res);
};

exports.findOne = async (req, res) => {
  if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
  else {
    psmbrprf
      .findOne({
        where: {
          psmbruid: req.query.id,
        },
        raw: true,
      })
      .then(async (mbr) => {
        if (mbr) {
          mbr.id = mbr.psmbruid;

          if (!_.isEmpty(mbr.psmbrchk)) {
            let gencode = await common.retrieveSpecificGenCodes(
              req,
              "YESORNO",
              mbr.psmbrchk
            );
            mbr.psmbrchkdsc = gencode.prgedesc ? gencode.prgedesc : "";
          }

          if (!_.isEmpty(mbr.psmbrtyp)) {
            let mbrtyp = await pstiepar.findOne({
              where: {
                pstiecde: mbr.psmbrtyp,
              },
              raw: true,
            });
            if (mbrtyp) mbr.psmbrtypdsc = mbrtyp.pstiedsc;
            else mbr.psmbrtypdsc = mbr.psmbrtyp;
          }

          // Retrieve User Status
          if (mbr.psmbrsts && !_.isEmpty(mbr.psmbrsts)) {
            let status = await common.retrieveSpecificGenCodes(
              req,
              "USRSTS",
              mbr.psmbrsts
            );
            if (status && !_.isEmpty(status.prgedesc))
              mbr.psmbrstsdsc = status.prgedesc;
            else mbr.psmbrstsdsc = "";
          }

          return returnSuccess(200, mbr, res);
        } else return returnError(req, 500, "NORECORDFOUND", res);
      })
      .catch((err) => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  }
};

exports.update = async (req, res) => {
  if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

  // //Validation
  const { errors, isValid } = validatePsmbrprfInput(req.body, "C", false);
  if (!isValid) return returnError(req, 400, errors, res);

  await psmbrprf
    .findOne({
      where: {
        psmbruid: req.body.id,
      },
      raw: true,
      attributes: { exclude: ["mntuser", "updatedAt", "createdAt"] },
    })
    .then(async (mbr) => {
      if (mbr) {
        // Find User Profile
        let user = await psusrprf.findOne({
          where: {
            psusrunm: mbr.psmbrphn,
          },
          raw: true,
          attributes: { exclude: ["mntuser", "updatedAt", "createdAt"] },
        });
        if (!user) return returnError(req, 500, "NORECORDFOUND", res);
        // let ddlErrors = {}
        // Validate Type

        // let yesorno = await common.retrieveSpecificGenCodes(req,'YESORNO', req.body.psmbrchk);
        // if (!yesorno || _.isEmpty(yesorno.prgedesc)) errors.psmbrchk = 'INVALIDDATAVALUE'

        // if (!_.isEmpty(ddlErrors)) return returnError(req, 400, ddlErrors, res)
        // let idt = await common.retrieveSpecificGenCodes(req,'IDTYPE', req.body.psmbridt);
        // if (!idt || _.isEmpty(idt.prgedesc)) return returnError(req, 400, { psmbridt: "INVALIDDATAVALUE" }, res);

        let status = await common.retrieveSpecificGenCodes(
          req,
          "USRSTS",
          req.body.psmbrsts
        );
        if (!status || _.isEmpty(status.prgedesc))
          return returnError(req, 400, { psmbrsts: "INVALIDDATAVALUE" }, res);

        let member_dob = new Date(req.body.psmbrdob);
        if (!member_dob || _.isNaN(member_dob.getTime())) {
          return returnError(req, 400, { psmbrdob: "INVALIDDATAVALUE" }, res);
        } else {
          member_dob = member_dob.getFullYear() + "-" + _.padStart(member_dob.getMonth() + 1, 2, '0') + "-" + _.padStart(member_dob.getDate(), 2, '0');
        }

        const new_mbr = {
          psmbrnam: req.body.psmbrnam,
          // psmbrphn: req.body.psmbrphn,
          psmbreml: req.body.psmbreml,
          psmbrdob: member_dob,
          // psmbrtyp: req.body.psmbrtyp,
          // psmbrpts: req.body.psmbrpts,
          // psmbracs: req.body.psmbracs,
          // psmbrchk: req.body.psmbrchk,
          // psmbrchd: req.body.psmbrchd,
          // psmbrack: req.body.psmbrack,
          psmbrsts: req.body.psmbrsts,
          mntuser: req.user.psusrunm,
        };

        psmbrprf
          .update(new_mbr, {
            where: {
              id: mbr.id,
            },
            returning: true,
            plain: true,
          })
          .then(async () => {
            if (new_mbr.psmbrsts != user.psusrsts) {
              // Update User Status
              await psusrprf.update(
                {
                  psusrsts: new_mbr.psmbrsts,
                },
                {
                  where: {
                    id: user.id,
                  },
                }
              );
              common.writeMntLog(
                "psusrprf",
                user,
                await psusrprf.findByPk(user.id, { raw: true }),
                user.psusrunm,
                "C",
                req.user.psusrunm
              );
            }
            common.writeMntLog(
              "psmbrprf",
              mbr,
              await psmbrprf.findByPk(mbr.id, { raw: true }),
              mbr.psmbruid,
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

exports.register = async (req, res) => {
  // //Validation
  const { errors, isValid } = validatePsmbrprfInput(req.body, "A");
  if (!isValid) return returnError(req, 400, errors, res);

  // Code Validation
  let prefix = await common.retrieveSpecificGenCodes(
    req,
    "PHNPRE",
    req.body.psmbrctc
  );
  if (!prefix || _.isEmpty(prefix.prgedesc))
    return returnError(req, 400, { psmbrctc: "INVALIDDATAVALUE" }, res);

  let phn = req.body.psmbrctc.split("+")[1] + req.body.psmbrphn;

  // Find Verification
  let verification = await pssysvrf.findOne({
    where: {
      psotpref: req.body.reference,
      psvrfreq: req.body.psmbreml,
      psvrfind: "Y",
    },
    raw: true,
  });
  if (!verification)
    return returnError(req, 400, { psmbreml: "EMAILNOTVERIFY" }, res);
  else {
    // Check Exist
    let dup_check = await psmbrprf
      .findOne({
        where: {
          psmbreml: req.body.psmbreml,
        },
        raw: true,
      })
      .catch((err) => {
        console.log(err);
      });
    if (dup_check) return returnError(req, 400, { psmbreml: "EMAILEXISTS" }, res);

    // Get Default Member Type
    let mbt = await common.retrieveSpecificGenCodes(req, "REG", "MBRTYPE");
    if (!mbt && !_.isEmpty(mbt.prgedesc)) mbt = mbt.prgedesc;
    else mbt = "FREE";

    let pref_lang = "";
    if (!pref_lang || pref_lang === "") pref_lang = "1";

    let member_dob = new Date(req.body.psmbrdob);
    if (!member_dob || _.isNaN(member_dob.getTime())) {
      return returnError(req, 400, { psmbrdob: "INVALIDDATAVALUE" }, res);
    } else {
      member_dob = member_dob.getFullYear() + "-" + _.padStart(member_dob.getMonth() + 1, 2, '0') + "-" + _.padStart(member_dob.getDate(), 2, '0');
    }

    const t = await connection.sequelize.transaction();
    let member_uid = uuidv4();
    await psmbrprf
      .create(
        {
          psmbruid: member_uid,
          psmbrnme: req.body.psmbrnme,
          psmbrpnm: req.body.psmbrnme,
          psmbrphn: phn,
          psmbrctc: req.body.psmbrctc,
          psmbrraw: req.body.psmbrphn,
          psmbreml: req.body.psmbreml,
          psmbrtyp: mbt,
          psmbrpln: pref_lang,
          psmbrdob: member_dob
        },
        { transaction: t }
      ).then(async () => {
        // Create psusrprf
        bcrypt.genSalt(10, async (err, salt) => {
          if (err) {
            await t.rollback();
            return returnError(req, 500, "UNEXPECTEDERROR", res);
          }
          bcrypt.hash(req.body.psmbrpwd, salt, async (err, hash) => {
            if (err) {
              await t.rollback();
              return returnError(req, 500, "UNEXPECTEDERROR", res);
            }
            await psusrprf.create({
              psusrunm: req.body.psmbreml,
              psusrnam: req.body.psmbrnme,
              psusreml: req.body.psmbreml,
              psusrpwd: hash,
              psusrsts: "A",
              psusrtyp: "R",
              psusrphn: phn,
              psusrrol: "MBR",
            },
              { transaction: t }
            ).then(async () => {
              // Write Member Tier History
              await psmbrths.create({
                psmbruid: member_uid,
                psmbrtie: "FREE",
                psmbrind: "N",
                pstieacm: 0,
              },
                { transaction: t }
              ).catch(async (err) => {
                console.log("Tier History Error", err);
                await t.rollback();
                return returnError(req, 500, "UNEXPECTEDERROR", res);
              });
              await t.commit();

              // let notipf = await notification_common.getTemplateInformation("MEMREG", "EML");
              // if (notipf) {
              //   let receivers = await common.formatReceiver([req.body.psmbreml], "EML");
              //   let members_with_lang = receivers.members_lang;
              //   if (members_with_lang.length > 0) {
              //     let toSend = await common.formatEmailRecvContent(members_with_lang, notipf, { psmbrnme: req.body.psmbrnme });
              //     await common.bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde).catch(err => {
              //       console.log("Send Email Error", err);
              //       return returnSuccess(200, { otp: otp }, res);
              //     });
              //     return returnSuccessMessage(req, 200, "REGISTRATIONCOMPLETED", res);
              //   }
              // }

              return returnSuccessMessage(
                req,
                200,
                "REGISTRATIONCOMPLETED",
                res
              );
            })
              .catch(async (err) => {
                console.log("Create psusrprf Error :", err);
                await t.rollback();
                return returnError(req, 500, "UNEXPECTEDERROR", res);
              });
          });
        });
      })
      .catch((err) => {
        console.log("Registration Successfully", err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  }
};

exports.check_exist = async (req, res) => {
  let psmbrphn = req.query.psmbrphn;
  if (!psmbrphn || _.isEmpty(psmbrphn))
    return returnError(req, 500, "RECORDIDISREQUIRED", res);

  let member = await psmbrprf
    .findOne({
      where: {
        psmbrphn: psmbrphn,
      },
      raw: true,
    })
    .catch((err) => console.log(err));
  if (!member) return returnSuccess(200, { new: "Y" }, res);
  else return returnSuccess(200, { new: "N" }, res);
};

exports.update_profile = async (req, res) => {
  if (req.user.psusrrol != "MBR")
    return returnError(req, 500, "INVALIDAUTHORITY", res);
  let member = await psmbrprf.findOne({
    where: { psmbruid: req.user.psmbruid },
    raw: true,
  });

  if (member) {
    // const t = await connection.sequelize.transaction();

    let err = {};
    let err_ind = false;
    if (!req.body.psmbrnme || req.body.psmbrnme == "") {
      err_ind = true;
      err.psmbrnme = "FIELDISREQUIRED";
    }

    if (!req.body.psmbrdob || req.body.psmbrdob == "") {
      err_ind = true;
      err.psmbrdob = "FIELDISREQUIRED";
    }
    else if (isNaN(new Date(req.body.psmbrdob).getTime())) {
      err_ind = true;
      err.psmbrdob = "INVALIDDATAVALUE";
    }

    if (!req.body.psmbrctc || req.body.psmbrctc == "") {
      err_ind = true;
      err.psmbrctc = "FIELDISREQUIRED"
    } else {
      // Check Country Code if Exist
      let ctc_description = await common.retrieveSpecificGenCodes(req, "PHNPRE", req.body.psmbrctc);
      if (!ctc_description || _.isEmpty('' + ctc_description.prgedesc)) {
        err_ind = true;
        err.psmbrctc = "INVALIDDATAVALUE"
      }
    }

    if (!req.body.psmbrraw || req.body.psmbrraw == "") {
      err_ind = true;
      err.psmbrraw = "FIELDISREQUIRED"
    }

    if (err_ind) return returnError(req, 400, err, res);

    let psmbrphn = member.psmbrphn
    if (member.psmbrraw != req.body.psmbrraw) {
      let prefix = req.body.psmbrctc;
      prefix = prefix.replace("+", "");
      psmbrphn = prefix + req.body.psmbrraw;
    }

    let update_payload = {
      psmbrphn: psmbrphn,
      psmbrctc: req.body.psmbrctc,
      psmbrraw: req.body.psmbrraw
    }

    let member_dob = new Date(req.body.psmbrdob);
    if (!member_dob || _.isNaN(member_dob.getTime())) {
      return returnError(req, 400, { psmbrdob: "INVALIDDATAVALUE" }, res);
    } else {
      member_dob = member_dob.getFullYear() + "-" + _.padStart(member_dob.getMonth() + 1, 2, '0') + "-" + _.padStart(member_dob.getDate(), 2, '0');
    }

    if (member.psmbrnme != req.body.psmbrnme) update_payload.psmbrnme = req.body.psmbrnme;
    if (member.psmbrdob != member_dob) update_payload.psmbrdob = member_dob;

    if (req.body.psmbrpic && !_.isEmpty('' + req.body.psmbrpic) && req.body.psmbrpic != member.psmbrpic) {
      // Update Profile Picture
      // Find Existence of the picture
      let picture_obj = await file_common.retrieve_document(req.body.psmbrpic).catch(err => { return false; });
      if (!picture_obj) return returnError(req, 500, "DOCUMENTNOTFOUND", res);

      update_payload.psmbrpic = req.body.psmbrpic;
    }

    psmbrprf
      .update(
        update_payload,
        { where: { psmbruid: member.psmbruid } }
      )
      .then(async () => {
        psusrprf
          .findOne({ where: { psusrunm: req.user.psusrunm }, raw: true })
          .then(async (user) => {
            if (user) {
              psusrprf
                .update(
                  {
                    psusrnam: req.body.psmbrnam,
                    psusreml: req.body.psmbreml,
                  },
                  { where: { psusrunm: user.psusrunm } }
                )
                .then(async () => {
                  common.writeMntLog(
                    "psmbrprf",
                    member,
                    await psmbrprf.findOne({
                      where: { psmbruid: member.psmbruid },
                      raw: true,
                    }),
                    member.psmbruid,
                    "C",
                    req.user.psusrunm
                  );
                  common.writeMntLog(
                    "psusrprf",
                    user,
                    await psusrprf.findOne({
                      where: { psusrunm: user.psusrunm },
                      raw: true,
                    }),
                    user.psusrunm,
                    "C",
                    req.user.psusrunm
                  );

                  await file_common.move_document(req.body.psmbrpic, 15);
                  return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
                })
                .catch(async (err) => {
                  console.log(err);
                  return returnError(req, 500, "UNEXPECTEDERROR", res);
                });
            } else {
              return returnError(req, 500, "USERNOTFOUND", res);
            }
          });
      })
      .catch(async (err) => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  } else {
    return returnError(req, 500, "USERNOTFOUND", res);
  }
};

exports.profile = async (req, res) => {
  if (req.user.psusrrol != "MBR")
    return returnError(req, 500, "INVALIDAUTHORITY", res);
  else {
    psmbrprf
      .findOne({
        where: {
          psmbruid: req.user.psmbruid,
        },
        raw: true,
      })
      .then(async (mbr) => {
        if (mbr) {
          mbr.id = mbr.psmbruid;

          if (!_.isEmpty(mbr.psmbrtyp)) {
            let tier = await pstiepar.findOne({
              where: { pstiecde: mbr.psmbrtyp },
              raw: true,
              attributes: ["pstiedsc"],
            });
            if (tier) {
              mbr.psmbrtypdsc = tier.pstiedsc ? tier.pstiedsc : "";
            }
          }
          return returnSuccess(200, mbr, res);
        } else return returnError(req, 500, "NORECORDFOUND", res);
      })
      .catch((err) => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  }
};

exports.home = async (req, res) => {
  let member = await psmbrprf.findOne({
    where: {
      psmbruid: req.user.psmbruid
    }, raw: true
  });

  // Banner
  let banners = await psbnrimg.findAll({
    where: {
      psbnrsts: "Y",
    },
    raw: true,
    attributes: ["psbnrsqn", "psbnrimg", "psbnrrdr"],
  });
  let new_banner = [];
  for (var i = 0; i < banners.length; i++) {
    new_banner.push(banners[i].psbnrimg);
  }

  // Check First Login
  let data = {};
  data.country = "MY";
  data.banners = new_banner;

  if (member) {
    data.psmbrtyp = member.psmbrtyp;
    data.psmbruid = member.psmbruid;
    data.psmbrnme = member.psmbrnme;
    data.psmbrctc = member.psmbrctc;
    data.psmbrphn = member.psmbrphn;
    data.psmbrraw = member.psmbrraw;
    data.psmbridn = member.psmbridn;

    if (member.psmbrsal && !_.isEmpty('' + member.psmbrsal)) {
      let sal_description = await common.retrieveSpecificGenCodes(req, "SALTN", member.psmbrsal)

      if (sal_description && !_.isEmpty('' + sal_description)) data.psmbrsal = sal_description.prgedesc;
      else data.psmbrsal = member.psmbrsal;
    }
  }

  // Count Unread
  let unread = await psmbrnot.count({
    where: {
      psmbruid: req.user.psmbruid,
      psnotsts: "N",
    },
  });
  if (!unread) unread = 0;
  data.unread_count = unread;

  // Get Current Wallet Balance
  let wallet_balance = await wallet_common.wallet_balance_by_member(req.user.psmbruid);
  if (wallet_balance && wallet_balance.length > 0) {
    data.balance = await common.formatDecimal(parseFloat(wallet_balance[0].pswltbal));
  } else
    data.balance = "0.00";//await common.formatDecimal(93493.58);

  // Get Annoucement List
  let ann_arr = [];
  let announcement_list = await pssysann.findAll({
    where: {
      psannsts: "Y"
    }, raw: true, attributes: ['psanncde', 'psannttl', 'psannmsg', 'psannimg']
  });
  if (announcement_list) {
    for (var i = 0; i < announcement_list.length; i++) {
      let ann_obj = announcement_list[i];
      let short_text = "";

      if (ann_obj.psannmsg != "") {
        let message = (ann_obj.psannmsg).trim();
        short_text = message.substring(0, 50);
        if (short_text.length >= 50) short_text = short_text + "...";
      }

      ann_arr.push({
        psanncde: ann_obj.psanncde,
        psannttl: ann_obj.psannttl,
        psannstm: short_text,
        psannmsg: ann_obj.psannmsg,
        psannimg: ann_obj.psannimg,
      })
    }
  }
  if (ann_arr.length > 0) data.announcement = ann_arr;

  return returnSuccess(200, data, res);
};

exports.my_notifications = async (req, res) => {
  // Count Unread
  let unread = await psmbrnot.count({
    where: {
      psmbruid: req.user.psmbruid,
      psnotsts: "N",
    },
  });

  let limit = 10;
  if (req.query.limit) limit = req.query.limit;

  let from = 0;
  if (!req.query.page) from = 0;
  else from = parseInt(req.query.page) * parseInt(limit);

  let option = { psmbruid: req.user.psmbruid };
  let category = req.query.category ? req.query.category : "";
  if (category && !_.isEmpty('' + category)) option.psnotcat = category;

  // Fetch All Notification Order by Unred
  const { count, rows } = await psmbrnot.findAndCountAll({
    limit: parseInt(limit),
    offset: from,
    where: option,
    order: [["createdAt", "DESC"]],
    raw: true,
  });

  let newRows = [];
  for (var i = 0; i < rows.length; i++) {
    let obj = rows[i];

    if (obj.psnotsts && !_.isEmpty(obj.psnotsts)) {
      let status = await common.retrieveSpecificGenCodes(
        req,
        "YESORNO",
        obj.psnotsts
      );
      if (status && !_.isEmpty(status.prgedesc))
        obj.psnotstsdsc = status.prgedesc;
    }

    if (obj.psnottyp && !_.isEmpty(obj.psnottyp)) {
      let type = await common.retrieveSpecificGenCodes(
        req,
        "MBRNTP",
        obj.psnottyp
      );
      if (type && !_.isEmpty(type.prgedesc)) obj.psnottypdsc = type.prgedesc;
    }

    if (obj.psnottyp == 'ACTION') {
      // Get Decision
      let request = await psmbrrqt.findOne({
        where: {
          psnotref: obj.psnotref
        }, raw: true
      });
      if (request) {
        let decision = await common.retrieveSpecificGenCodes(req, "APRV", request.psrqtaut);
        if (decision && !_.isEmpty(decision.prgedesc)) obj.decision = decision.prgedesc;
        else obj.decision = "";
      } else {
        obj.decision = "";
      }
    } else obj.decision = "";

    newRows.push(obj);
  }

  return returnSuccess(200, { unread: unread, data: newRows }, res);
};

exports.notification_detail = async (req, res) => {
  if (!req.body.id || _.isEmpty("" + req.body.id))
    return returnError(req, 500, "RECORDIDISREQUIRED", res);

  let notification = await psmbrnot.findOne({
    where: {
      id: req.body.id,
    },
    raw: true,
  });

  if (notification) {
    await psmbrnot.update(
      {
        psnotsts: "Y",
      },
      {
        where: {
          id: notification.id,
        },
      }
    );

    if (notification.psnotsts && !_.isEmpty(notification.psnotsts)) {
      let status = await common.retrieveSpecificGenCodes(
        req,
        "YESORNO",
        notification.psnotsts
      );
      if (status && !_.isEmpty(status.prgedesc))
        notification.psnotstsdsc = status.prgedesc;
    }

    if (notification.psnottyp && !_.isEmpty(notification.psnottyp)) {
      let type = await common.retrieveSpecificGenCodes(
        req,
        "MBRNTP",
        notification.psnottyp
      );
      if (type && !_.isEmpty(type.prgedesc))
        notification.psnottypdsc = type.prgedesc;
    }

    if (notification.psnottyp == 'ACTION') {
      // Get Decision
      let request = await psmbrrqt.findOne({
        where: {
          psnotref: notification.psnotref
        }, raw: true
      });
      if (request) {
        let decision = await common.retrieveSpecificGenCodes(req, "APRV", request.psrqtaut);
        if (decision && !_.isEmpty(decision.prgedesc)) notification.decision = decision.prgedesc;
        else notification.decision = "";

        notification.remarks = request.psrqtrmk;
      } else {
        notification.decision = "";
      }
    } else {
      notification.decision = "";
      // Get Decision
      let request = await psmbrrqt.findOne({
        where: {
          psnotref: notification.psnotref
        }, raw: true
      });
      if (request) {
        let decision = await common.retrieveSpecificGenCodes(req, "APRV", request.psrqtaut);
        if (decision && !_.isEmpty(decision.prgedesc)) notification.decision = decision.prgedesc;
        else notification.decision = "";

        notification.remarks = request.psrqtrmk;
      }
    }

    return returnSuccess(200, notification, res);
  } else return returnError(req, 500, "NORECORDFOUND", res);
};

exports.read_all = async (req, res) => {
  await psmbrnot
    .update(
      {
        psnotsts: "Y",
      },
      {
        where: {
          psmbruid: req.user.psmbruid,
          psnotsts: "N",
        },
      }
    )
    .then(() => {
      return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
    });
};

exports.request_purge = async (req, res) => {
  // Validation
  let psprgrsn = req.body.psprgrsn;
  let errors = {};
  let err_ind = false;
  if (!psprgrsn || _.isEmpty(psprgrsn)) {
    err_ind = true;
    errors.psprgrsn = "FIELDISREQUIRED";
  } else {
    let code = await common.retrieveSpecificGenCodes(req, "DELRSN", psprgrsn);
    if (!code || _.isEmpty(code.prgedesc)) {
      err_ind = true;
      errors.psprgrsn = "INVALIDDATAVALUE";
    }
  }

  let psprgrmk = req.body.psprgrmk;
  if (psprgrmk && !_.isEmpty(psprgrmk) && psprgrmk.length > 500) {
    err_ind = true;
    errors.psprgrmk = "INVALIDVALUELENGTH&500";
  }
  if (err_ind) return returnError(req, 400, errors, res);

  let reference = req.body.reference;
  if (!reference || _.isEmpty(reference))
    return returnError(req, 500, "PHNNOTVERIFICATION", res);

  // Find Verification
  let verification = await pssysvrf.findOne({
    where: {
      psotpref: req.body.reference,
      psotptyp: "VER",
    },
    raw: true,
  });

  if (!verification || verification.psvrfind != "Y")
    return returnError(req, 400, { psmbrphn: "PHNNOTVERIFICATION" }, res);
  else {
    let prev_request = await psmbrprg.findOne({
      where: {
        psmbruid: req.user.psmbruid,
        psprgsts: "PEN",
      },
      raw: true,
    });
    if (prev_request)
      return returnError(req, 500, "PREVIOUSREQUESTPENDING", res);
    let uuid = uuidv4();
    // Submit Purge Request
    await psmbrprg
      .create({
        psmbruid: req.user.psmbruid,
        psprgref: uuid,
        psprgrsn,
        psprgrmk,
        crtuser: req.user.psusrunm,
        mntuser: req.user.psusrunm,
      })
      .then(async (data) => {
        common.writeMntLog(
          "psmbrprg",
          null,
          null,
          uuid,
          "A",
          req.user.psusrunm,
          ""
        );
        let created = data.get({ plain: true });
        return returnSuccess(200, created, res);
      })
      .catch((err) => {
        console.log("Purge Error", err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
      });
  }
};

exports.purge_detail = async (req, res) => {
  let purge_request = await psmbrprg.findOne({
    where: {
      psmbruid: req.user.psmbruid,
      psprgsts: "PEN",
    },
    raw: true,
  });

  if (purge_request) {
    // Map Status Description
    let status = await common.retrieveSpecificGenCodes(
      req,
      "APRV",
      purge_request.psprgsts
    );
    if (status && !_.isEmpty(status.prgedesc))
      purge_request.psprgstsdsc = status.prgedesc;
    else purge_request.psprgstsdsc = purge_request.psprgsts;

    // Map Approval Description
    let reason = await common.retrieveSpecificGenCodes(
      req,
      "DELRSN",
      purge_request.psprgrsn
    );
    if (reason && !_.isEmpty(reason.prgedesc))
      purge_request.psprgrsndsc = reason.prgedesc;
    else purge_request.psprgrsndsc = purge_request.psprgrsn;

    if (purge_request.psprgpic && !_.isEmpty(purge_request.psprgpic)) {
      // Find PIC
      let pic = await psusrprf.findOne({
        where: {
          psusrunm: purge_request.psprgpic,
        },
        raw: true,
        attributes: ["psusrunm", "psusrnam"],
      });
      if (pic) purge_request.psprgpicdsc = pic.psusrnam;
      else purge_request.psprgpicdsc = purge_request.psprgpic;
    }

    purge_request.existing = true;
    purge_request.psmbrnam = req.user.psmbrnam;
    return returnSuccess(200, purge_request, res);
  } else return returnSuccess(200, { existing: "N" }, res);
};

function formatDateTime(date) {
  return new Promise((resolve, reject) => {
    // Format the date as YYYY-MM-DD
    const year = date.getFullYear();
    const month = _.padStart(date.getMonth() + 1, 2, '0'); // Months are zero-based
    const day = _.padStart(date.getDate(), 2, '0');

    // Format the time as HH:MM:SS
    const hours = _padStart(date.getHours(), 2, '0');
    const minutes = _.padStart(date.getMinutes(), 2, '0');
    const seconds = _.padStart(date.getSeconds(), 2, '0');

    return resolve(`${year}-${month}-${day} ${hours}:${minutes}:${seconds}`);
  });
}