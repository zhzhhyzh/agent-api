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
const psagtapl = db.psagtapl;
const psmbradr = db.psmbradr;
const psmbrbnk = db.psmbrbnk;
const psdsgpar = db.psdsgpar;
const pscifmas = db.pscifmas;
const psconmas = db.psconmas;
const psconpsn = db.psconpsn;
const psmbrtrx = db.psmbrtrx;
const psprdpar = db.psprdpar;

// Common Function
const Op = db.Sequelize.Op;
const sequelize = db.Sequelize;
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const common = require("../common/common");
const connection = require("../common/db");
const file_common = require("../common/file_common");
const member_common = require("../common/member_common");
const validateApplicationInput = require("../validation/application-validation");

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
        { psmbrnme: { [Op.eq]: req.query.search } },
        { psmbrnme: { [Op.like]: "%" + req.query.search + "%" } },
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
  if (req.query.psmbrcom && !_.isEmpty(req.query.psmbrcom))
    option.psmbrcom = req.query.psmbrcom;

  let rows = [];
  let count = 0;
  if (req.user.psusrtyp === "AGT") {
    rows = await member_common.getAllSuccessors(req.user.psmbruid, option, false);
    count = rows.length;
  } else {
    const { count: c, rows: r } = await psmbrprf.findAndCountAll({
      limit: parseInt(limit),
      offset: from,
      where: option,
      order: [["id", "ASC"]],
      raw: true,
      attributes: [
        ["psmbruid", "id"],
        "psmbruid",
        "psmbrnme",
        "psmbrphn",
        "psmbreml",
        "psmbrpnm",
        "psmbrraw",
        "psmbrctc",
        "psmbrsts",
        "psmbrstd",
        "psmbrdob",
        "psmbrtyp",
        "psmbrtad",
        "psmbrcom",
      ],
    });

    rows = r;
    count = c;
  }

  let newRows = [];
  for (var i = 0; i < rows.length; i++) {
    let obj = rows[i];

    // if (!_.isEmpty(obj.psmbrchk)) {
    //   let gencode = await common.retrieveSpecificGenCodes(
    //     req,
    //     "YESORNO",
    //     obj.psmbrchk
    //   );
    //   obj.psmbrchkdsc = gencode.prgedesc ? gencode.prgedesc : "";
    // }
    if (!_.isEmpty(obj.psmbrsts)) {
      let gencode = await common.retrieveSpecificGenCodes(
        req,
        "MBRSTS",
        obj.psmbrsts
      );
      obj.psmbrstsdsc = gencode.prgedesc ? gencode.prgedesc : "";
    }

    if (!_.isEmpty(obj.psmbrtyp)) {
      let designation = await psdsgpar.findOne({
        where: {
          psdsgcde: obj.psmbrtyp,
        },
        raw: true,
      });

      if (designation)
        obj.psmbrtypdsc =
          req.headers["locale"] && req.headers["locale"].toLowerCase() == "zh"
            ? designation.psdsglds
            : designation.psdsgdsc;
      else obj.psmbrtypdsc = obj.psmbrtyp;
    }

    obj.user_tag = await member_common.get_member_tag(obj);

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

// Utility to parse pagination
function getPagination(req) {
  const limit = req.query.limit ? parseInt(req.query.limit) : 10;
  const page = req.query.page ? parseInt(req.query.page) : 0;
  const offset = page * limit;
  return { limit, offset };
}

// Utility to format date range conditions
function getDateRangeCondition(fromDate, toDate) {
  let condition = {};
  if (fromDate) {
    let from = new Date(fromDate);
    from.setHours(0, 0, 0, 0);
    condition[Op.gte] = from;
  }
  if (toDate) {
    let to = new Date(toDate);
    to.setHours(23, 59, 59, 999);
    condition[Op.lte] = to;
  }
  return condition;
}

// Function to get member options based on user type
async function getMemberOptions(req) {
  const option = {};
  if (req.user.psusrtyp === "AGT") {
    let members = await member_common.getAllSuccessors(req.query.id, {}, true)
    let contracts = await psconpsn.findAll({ where: { pspsntyp: "AGT", pspsnuid: members.map((mbr) => mbr.psmbruid) }, raw: true })

    option.psconuid = contracts.map((c) => c.psconuid)
  }
  return option;
}

// Function to get sales data within a date range
async function getSalesDataWithinRange(fromDate, toDate, psconuid) {
  return psconmas.sum("psconamt", {
    where: {
      psconuid,
      psconsbd: getDateRangeCondition(fromDate, toDate),
    },
  });
}

// Main handler for sales
exports.sales = async (req, res) => {
  if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
  try {
    const { limit, offset } = getPagination(req);
    const option = await getMemberOptions(req);

    if (req.query.psprdcde) {
      option.psprdcde = req.query.psprdcde;
    }

    const { from_date: fromDate, to_date: toDate } = req.query;
    // if (!fromDate && !toDate) {
    //   let date = new Date();
    //   date.setDate(1);
    //   date.setHours(0, 0, 0, 0);
    //   fromDate = date;
    // }
    if (fromDate || toDate) {
      const dateCondition = getDateRangeCondition(fromDate, toDate);
      psconmas.psconsbd = dateCondition
    } else {
    }

    const { count, rows } = await psconmas.findAndCountAll({
      limit,
      offset,
      where: option,
      order: [["id", "ASC"]],
      raw: true,
    });

    const summary = await summarizeSalesData(req, rows);

    return returnSuccess(
      200,
      {
        total: count,
        data: summary.newRows,
        extra: summary.extra,
      },
      res
    );
  } catch (error) {
    console.log(error);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};

// Function to calculate sales summary
async function summarizeSalesData(req, rows) {
  let newRows = [];
  let personal_sales_by_search = 0;
  let group_sales_by_search = 0;

  for (let row of rows) {
    // const transaction = await psmbrtrx.findOne({
    //   where: { psconuid row:.psconuid },
    //   raw: true,
    // });
    const product = await psprdpar.findOne({
      where: { psprdcde: row.psprdcde },
      raw: true,
    });


    const newObj = {
      trans_date: await common.formatDate(row?.psconsbd, "-"),
      sales_type: row.pssaltyp,
      product_code: row.psprdcde,
      product_desc: product?.psprddsc || "",
      trans_amount: await common.formatDecimal(parseFloat(row.psconamt)),
    };

    let agent = await psconpsn.findOne({ where: { psconuid: row.psconuid, pspsntyp: "AGT" }, raw: true })
    if (agent.pspsnuid === req.query.psmbruid) {
      personal_sales_by_search += row?.psconamt || 0;
    } else {
      group_sales_by_search += row?.psconamt || 0;
    }

    newRows.push(newObj);
  }

  const { personal_3_month_sales, personal_6_month_sales } =
    await getPersonalSales(req);
  const { group_3_month_sales, group_6_month_sales } = await getGroupSales(req);

  return {
    newRows,
    extra: {
      file: "psconmas",
      key: ["psconuid"],
      personal_sales_by_search: await common.formatDecimal(
        parseFloat(personal_sales_by_search ?? 0)
      ),
      group_sales_by_search: await common.formatDecimal(
        parseFloat(group_sales_by_search ?? 0)
      ),
      personal_3_month_sales: await common.formatDecimal(
        parseFloat(personal_3_month_sales ?? 0)
      ),
      personal_6_month_sales: await common.formatDecimal(
        parseFloat(personal_6_month_sales ?? 0)
      ),
      group_3_month_sales: await common.formatDecimal(
        parseFloat(group_3_month_sales ?? 0)
      ),
      group_6_month_sales: await common.formatDecimal(
        parseFloat(group_6_month_sales ?? 0)
      ),
      total_sales_by_search: await common.formatDecimal(
        parseFloat(
          (personal_sales_by_search ?? 0) + (group_sales_by_search ?? 0)
        )
      ),
      total_3_month_sales: await common.formatDecimal(
        parseFloat((personal_3_month_sales ?? 0) + (group_3_month_sales ?? 0))
      ),
      total_6_month_sales: await common.formatDecimal(
        parseFloat((personal_6_month_sales ?? 0) + (group_6_month_sales ?? 0))
      ),
    },
  };
}

// Get personal sales for the last 3 and 6 months
async function getPersonalSales(req) {
  let contractIds = await psconpsn.findAll({
    where: { pspsnuid: req.query.id }, raw: true
  })
  const personalContracts = await psconmas.findAll({
    where: { psconuid: contractIds.map(contract => contract.psconuid) },
    raw: true,
  });
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const personal_3_month_sales = await getSalesDataWithinRange(
    personalContracts.map((con) => con.psconuid),
    // personalContracts.map((c) => c.psconuid),
    threeMonthsAgo, new Date()
  );
  const personal_6_month_sales = await getSalesDataWithinRange(
    personalContracts.map((con) => con.psconuid),
    // personalContracts.map((c) => c.psconuid),
    sixMonthsAgo, new Date()
  );

  return { personal_3_month_sales, personal_6_month_sales };
}

// Get group sales for the last 3 and 6 months
async function getGroupSales(req) {
  const option = await getMemberOptions(req);
  const groupContracts = await psconmas.findAll({
    where: option,
    raw: true,
  });
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const group_3_month_sales = await getSalesDataWithinRange(
    threeMonthsAgo, new Date(),
    groupContracts.map((c) => c.psconuid),
  );
  const group_6_month_sales = await getSalesDataWithinRange(
    sixMonthsAgo, new Date(),
    groupContracts.map((c) => c.psconuid),
  );

  return { group_3_month_sales, group_6_month_sales };
}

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
          let id = mbr.psaplref;
          let application = await psagtapl.findOne({
            where: { psaplref: id },
            raw: true,
          });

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

          if (!_.isEmpty(application.psaplrcb)) {
            let spv = await psmbrprf.findOne({ where: { psmbruid: application.psaplrcb }, raw: true, attributes: ["psmbruid", "psmbrcom", "psmbrtyp"] })
            application.psaplrcbdsc = await member_common.get_member_tag(spv)
          }
          // if (!_.isEmpty(mbr.psmbrtad)) {
          let date = await common.formatDate(mbr.psmbrtad, "-");
          mbr.psmbrtad = date;
          // }
          // if (!_.isEmpty(application.psaplstd)) {
          let recruited_by = ""
          if (application) {


            let date2 = await common.formatDate(application.psaplstd, "-");

            application.psaplstd = date2;

            // }

            recruited_by = application.psaplrcb;
            let recruited_by_application = await psagtapl.findOne({
              where: { psaplidn: application.psaplrcb },
              raw: true,
            });
            if (recruited_by_application) {
              let member = await psmbrprf.findOne({
                where: { psaplref: recruited_by_application.psaplref },
                raw: true,
              });
              if (member) {
                // recruited_by = `${member.psmbruid} (${member.psmbrnme}) ${member.psmbrtyp}`;
                // let dsg = await psdsgpar.findOne({
                //   where: { psdsgcde: member.psmbrtyp },
                //   raw: true,
                // });
                // if (dsg)
                //   recruited_by = `${member.psmbruid} (${member.psmbrnme}) ${dsg.psdsgdsc}`;
                let thisname = await member_common.get_display_name(recruited_by)
                if (thisname && thisname != "") {
                  recruited_by = `${recruited_by} - ${thisname}`
                }
              }
            }
          }

          if (!_.isEmpty(mbr.psmbrtyp)) {
            let mbrtyp = await psdsgpar.findOne({
              where: {
                psdsgcde: mbr.psmbrtyp,
              },
              raw: true,
            });
            if (mbrtyp) mbr.psmbrtypdsc = mbrtyp.psdsgdsc;
            else mbr.psmbrtypdsc = mbr.psmbrtyp;
          }

          // Retrieve User Status
          if (mbr.psmbrsts && !_.isEmpty(mbr.psmbrsts)) {
            let status = await common.retrieveSpecificGenCodes(
              req,
              "MBRSTS",
              mbr.psmbrsts
            );
            if (status && !_.isEmpty(status.prgedesc))
              mbr.psmbrstsdsc = status.prgedesc;
            else mbr.psmbrstsdsc = "";
          }

          mbr.user_tag = await member_common.get_member_tag(mbr);

          return returnSuccess(
            200,
            {
              recruited_by,
              ...mbr,
              ...obj,
              ...application,
              ...psmbrbnkobj,
              ...psmbradrobj,
            },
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

exports.update = async (req, res) => {
  if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

  // Validation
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
        if (req.body.psmbrcom && !_.isEmpty('' + req.body.psmbrcom)) {
          // Validate Company
          let company = await psmbrcom.findOne({
            where: {
              pscomuid: req.body.psmbrcom
            }, raw: true
          });
          if (!company) return returnError(req, 400, { psmbrcom: "INVALIDDATAVALUE" }, res);
        }

        // Find User Profile
        let user = {
          psmbrnme: req.body.psmbrnme,
          psmbrphn: req.body.psmbrphn,
          psmbreml: req.body.psmbreml,
          mntuser: req.body.username,
        };

        psmbrprf
          .update(user, {
            where: { psmbruid: req.body.id },
          })
          .then(async (updated) => {
            if (updated) {
              // Audit log
              common.recordAuditLog(
                req,
                "psmbrprf",
                "UPDATE",
                user,
                req.body.id
              );
              return returnSuccess(200, mbr, res);
            } else return returnError(req, 500, "UPDATEFAILED", res);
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
    if (dup_check)
      return returnError(req, 400, { psmbreml: "EMAILEXISTS" }, res);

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
      member_dob =
        member_dob.getFullYear() +
        "-" +
        _.padStart(member_dob.getMonth() + 1, 2, "0") +
        "-" +
        _.padStart(member_dob.getDate(), 2, "0");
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
          psmbrdob: member_dob,
        },
        { transaction: t }
      )
      .then(async () => {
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
            await psusrprf
              .create(
                {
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
              )
              .then(async () => {
                // Write Member Tier History
                await psmbrths
                  .create(
                    {
                      psmbruid: member_uid,
                      psmbrtie: "FREE",
                      psmbrind: "N",
                      pstieacm: 0,
                    },
                    { transaction: t }
                  )
                  .catch(async (err) => {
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
  if (req.user.psusrtyp !== "AGT") {
    return returnError(req, 500, "INVALIDAUTHORITY", res);
  }

  let member = await psmbrprf.findOne({
    where: { psmbruid: req.user.psmbruid },
    raw: true,
  });

  if (!member) {
    return returnError(req, 500, "USERNOTFOUND", res);
  }
  //Validation
  const { errors, isValid } = validateApplicationInput(req.body, "C");
  if (!isValid) return returnError(req, 400, errors, res);

  const t = await connection.sequelize.transaction();

  let application = await update_application_information(
    req,
    t,
    req.body.psaplref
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
  }
  const result = parsePhoneNumber(req.body.psaplphn);

  let update_payload = {
    psmbrnme: req.body.psaplnme,
    psmbrphn: req.body.psaplphn,
    psmbreml: req.body.psapleml,
    psmbrpnm: req.body.psmbrpnm,
    psmbrraw: result ? result.rawPhoneNumber : req.body.psaplphn,
    psmbrctc: result ? result.countryCode : "",
    psmbrdob: req.body.psapldob,
  };

  try {
    await psmbrprf.update(update_payload, {
      where: { psmbruid: member.psmbruid },
      transaction: t,
    });

    let user = await psusrprf.findOne({
      where: { psusrunm: req.user.psusrunm },
      raw: true,
    });
    if (!user) {
      await t.rollback();
      return returnError(req, 500, "USERNOTFOUND", res);
    }

    await psusrprf.update(
      {
        psusrnam: req.body.psaplnme,
        psusreml: req.body.psapleml,
      },
      { where: { psusrunm: user.psusrunm }, transaction: t }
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
    common.writeMntLog(
      "psmbrprf",
      member,
      update_payload,
      member.psmbruid,
      "C",
      req.user.psusrunm
    );
    common.writeMntLog(
      "psusrprf",
      user,
      { psusrnam: req.body.psaplnme, psusreml: req.body.psapleml },
      user.psusrunm,
      "C",
      req.user.psusrunm
    );

    await t.commit();
    return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
  } catch (err) {
    await t.rollback();
    console.log(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};

exports.profile = async (req, res) => {
  if (req.user.psusrtyp !== "AGT") {
    return returnError(req, 500, "INVALIDAUTHORITY", res);
  } else {
    await psmbrprf
      .findOne({
        where: {
          psmbruid: req.user.psmbruid,
        },
        raw: true,
      })
      .then(async (mbr) => {
        if (mbr) {
          mbr.id = mbr.psmbruid;
          let id = mbr.psaplref;
          let application = await psagtapl.findOne({
            where: { psaplref: id },
            raw: true,
          });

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

          // if (!_.isEmpty(mbr.psmbrtad)) {
          let date = await common.formatDate(mbr.psmbrtad, "-");
          mbr.psmbrtad = date;
          // }
          // if (!_.isEmpty(application.psaplstd)) {
          let date2 = await common.formatDate(application.psaplstd, "-");

          application.psaplstd = date2;
          // }

          let recruited_by = application.psaplrcb;
          let recruited_by_application = await psagtapl.findOne({
            where: { psaplidn: application.psaplrcb },
            raw: true,
          });
          if (recruited_by_application) {
            let member = await psmbrprf.findOne({
              where: { psaplref: recruited_by_application.psaplref },
              raw: true,
            });
            if (member) {
              recruited_by = `${member.psmbruid} (${member.psmbrnme}) ${member.psmbrtyp}`;
              let dsg = await psdsgpar.findOne({
                where: { psdsgcde: member.psmbrtyp },
                raw: true,
              });
              if (dsg)
                recruited_by = `${member.psmbruid} (${member.psmbrnme}) ${dsg.psdsgdsc}`;
            }
          }

          if (!_.isEmpty(mbr.psmbrtyp)) {
            let mbrtyp = await psdsgpar.findOne({
              where: {
                psdsgcde: mbr.psmbrtyp,
              },
              raw: true,
            });
            if (mbrtyp) mbr.psmbrtypdsc = mbrtyp.psdsgdsc;
            else mbr.psmbrtypdsc = mbr.psmbrtyp;
          }

          // Retrieve User Status
          if (mbr.psmbrsts && !_.isEmpty(mbr.psmbrsts)) {
            let status = await common.retrieveSpecificGenCodes(
              req,
              "MBRSTS",
              mbr.psmbrsts
            );
            if (status && !_.isEmpty(status.prgedesc))
              mbr.psmbrstsdsc = status.prgedesc;
            else mbr.psmbrstsdsc = "";
          }

          mbr.recruiter_agent_id = "";
          mbr.recruiter_agent_name = "";
          mbr.recruiter_agent_designation = "";
          mbr.psusrunm = "";
          if (mbr.psaplref) {
            let application = await psagtapl.findOne({
              where: { psaplref: mbr.psaplref },
              raw: true,
            });
            if (application) {
              mbr.psusrunm = application.psaplidn;

              mbr.recruiter_agent_id = application.psaplrcb;
              let recruiter_appl = await psagtapl.findOne({
                where: { psaplidn: application.psaplrcb },
                raw: true,
              });
              if (recruiter_appl) {
                let recruiter = await psmbrprf.findOne({
                  where: { psaplref: recruiter_appl.psaplref },
                  raw: true,
                });
                mbr.recruiter_agent_name = recruiter.psmbrnme;
                mbr.recruiter_agent_designation = recruiter.psmbrtyp;
              }
            }
          }

          mbr.user_tag = await member_common.get_member_tag(mbr);

          return returnSuccess(
            200,
            {
              recruited_by,
              ...mbr,
              ...obj,
              ...application,
              ...psmbrbnkobj,
              ...psmbradrobj,
              psmbruid: mbr.psmbruid,
            },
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

exports.home = async (req, res) => {
  let member = await psmbrprf.findOne({
    where: {
      psmbruid: req.user.psmbruid,
    },
    raw: true,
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

    if (member.psmbrsal && !_.isEmpty("" + member.psmbrsal)) {
      let sal_description = await common.retrieveSpecificGenCodes(
        req,
        "SALTN",
        member.psmbrsal
      );

      if (sal_description && !_.isEmpty("" + sal_description))
        data.psmbrsal = sal_description.prgedesc;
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
  let wallet_balance = await wallet_common.wallet_balance_by_member(
    req.user.psmbruid
  );
  if (wallet_balance && wallet_balance.length > 0) {
    data.balance = await common.formatDecimal(
      parseFloat(wallet_balance[0].pswltbal)
    );
  } else data.balance = "0.00"; //await common.formatDecimal(93493.58);

  // Get Annoucement List
  let ann_arr = [];
  let announcement_list = await pssysann.findAll({
    where: {
      psannsts: "Y",
    },
    raw: true,
    attributes: ["psanncde", "psannttl", "psannmsg", "psannimg"],
  });
  if (announcement_list) {
    for (var i = 0; i < announcement_list.length; i++) {
      let ann_obj = announcement_list[i];
      let short_text = "";

      if (ann_obj.psannmsg != "") {
        let message = ann_obj.psannmsg.trim();
        short_text = message.substring(0, 50);
        if (short_text.length >= 50) short_text = short_text + "...";
      }

      ann_arr.push({
        psanncde: ann_obj.psanncde,
        psannttl: ann_obj.psannttl,
        psannstm: short_text,
        psannmsg: ann_obj.psannmsg,
        psannimg: ann_obj.psannimg,
      });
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
  if (category && !_.isEmpty("" + category)) option.psnotcat = category;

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

    if (obj.psnottyp == "ACTION") {
      // Get Decision
      let request = await psmbrrqt.findOne({
        where: {
          psnotref: obj.psnotref,
        },
        raw: true,
      });
      if (request) {
        let decision = await common.retrieveSpecificGenCodes(
          req,
          "APRV",
          request.psrqtaut
        );
        if (decision && !_.isEmpty(decision.prgedesc))
          obj.decision = decision.prgedesc;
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

    if (notification.psnottyp == "ACTION") {
      // Get Decision
      let request = await psmbrrqt.findOne({
        where: {
          psnotref: notification.psnotref,
        },
        raw: true,
      });
      if (request) {
        let decision = await common.retrieveSpecificGenCodes(
          req,
          "APRV",
          request.psrqtaut
        );
        if (decision && !_.isEmpty(decision.prgedesc))
          notification.decision = decision.prgedesc;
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
          psnotref: notification.psnotref,
        },
        raw: true,
      });
      if (request) {
        let decision = await common.retrieveSpecificGenCodes(
          req,
          "APRV",
          request.psrqtaut
        );
        if (decision && !_.isEmpty(decision.prgedesc))
          notification.decision = decision.prgedesc;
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
function update_application_information(req, t, applicationId) {
  return new Promise(async (resolve, reject) => {
    try {
      // Retrieve existing application data
      const existingApplication = await psagtapl.findOne({
        where: { psaplref: applicationId },
        raw: true,
      });
      if (!existingApplication) return reject("NORECORDFOUND");

      // if (
      //   !checkAuthorityMapping(existingApplication.psaplsts, req.user.psusrtyp)
      // )
      //   return returnError(req, 500, "INVALIDAUTHORITY", res);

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
function formatDateTime(date) {
  return new Promise((resolve, reject) => {
    // Format the date as YYYY-MM-DD
    const year = date.getFullYear();
    const month = _.padStart(date.getMonth() + 1, 2, "0"); // Months are zero-based
    const day = _.padStart(date.getDate(), 2, "0");

    // Format the time as HH:MM:SS
    const hours = _padStart(date.getHours(), 2, "0");
    const minutes = _.padStart(date.getMinutes(), 2, "0");
    const seconds = _.padStart(date.getSeconds(), 2, "0");

    return resolve(`${year}-${month}-${day} ${hours}:${minutes}:${seconds}`);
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
      return resolve({
        oldData: existingBankInfo,
        newData: updatedBankInfo.get({ plain: true }),
      });
    } catch (error) {
      return reject(error);
    }
  });
}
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
