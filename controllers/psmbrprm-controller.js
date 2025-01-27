// Import
const db = require("../models");
const _ = require("lodash");

// Table File
const psmbrprf = db.psmbrprf;
const psmbrprm = db.psmbrprm;
const psdsgpar = db.psdsgpar;
const psconmas = db.psconmas;
const psmbrths = db.psmbrths;
const psprdpar = db.psprdpar;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');
const member_common = require("../common/member_common");

// Input Validation
// const validatePsmbrtrxInput = require('../validation/psmbrtrx-validation');


exports.list = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};
    if (!req.query.search) req.query.search = ''
    if (req.query.search && !_.isEmpty(req.query.search)) {
        option = {
            [Op.or]: [
                { psmbruid: { [Op.like]: '%' + req.query.search + "%" } },
                { psmbruid: { [Op.eq]: req.query.search } },
                { psmbrnme: { [Op.like]: '%' + req.query.search + "%" } },
                { psmbrnme: { [Op.eq]: req.query.search } },
                { psmbrphn: { [Op.like]: '%' + req.query.search + "%" } },
                { psmbrphn: { [Op.eq]: req.query.search } },
                { psmbreml: { [Op.like]: '%' + req.query.search + "%" } },
                { psmbreml: { [Op.eq]: req.query.search } },
            ]
        }

        let mbr = await psmbrprf.findAll({
            where: option, raw: true, attributes: ['psmbruid']
        });
        let member_ids = [];
        for (var i = 0; i < mbr.length; i++) {
            member_ids.push(mbr[i].psmbruid)
        }

        option = { psmbruid: member_ids }
    }

    if (req.query.tier_ind && !_.isEmpty('' + req.query.tier_ind)) {
        option.psprmind = req.query.tier_ind
    }

    if (req.query.status && !_.isEmpty('' + req.query.status)) {
        option.psprmsts = req.query.status
    }

    const { count, rows } = await psmbrprm.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        order: [['psprmpsd', 'DESC']],
        raw: true,
        attributes: [['psprmref', 'id'], 'psmbruid', 'psprmref', 'psprmcur', 'psprmnxt', 'psprmind', 'psprmsts', 'psprmpsd']
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        if (!_.isEmpty(obj.psmbruid)) {
            let member = await psmbrprf.findOne({
                where: {
                    psmbruid: obj.psmbruid
                }, raw: true, attributes: ['psmbrnme', 'psmbrphn', 'psmbreml']
            });
            if (member) {
                obj.psmbrnme = member.psmbrnme;
                obj.psmbrphn = member.psmbrphn;
                obj.psmbreml = member.psmbreml;
            } else {
                obj.psmbrnme = "";
                obj.psmbrphn = "";
                obj.psmbreml = "";
            }
        }

        if (!_.isEmpty('' + obj.psprmcur)) {
            obj.psprmcurdsc = await get_designation(obj.psprmcur, req.headers['locale'] ? req.headers['locale'].toLowerCase() : 'en')
        }

        if (!_.isEmpty('' + obj.psprmnxt)) {
            obj.psprmnxtdsc = await get_designation(obj.psprmnxt, req.headers['locale'] ? req.headers['locale'].toLowerCase() : 'en')
        }

        if (!_.isEmpty('' + obj.psprmind)) {
            let description = await common.retrieveSpecificGenCodes(req, 'TIEIND', obj.psprmind);
            if (description && !_.isEmpty('' + description)) obj.psprminddsc = description.prgedesc;
            else obj.psprminddsc = obj.psprmind;
        }

        if (!_.isEmpty('' + obj.psprmsts)) {
            let description = await common.retrieveSpecificGenCodes(req, 'APRV', obj.psprmsts);
            if (description && !_.isEmpty('' + description)) obj.psprmstsdsc = description.prgedesc;
            else obj.psprmstsdsc = obj.psprmind;
        }

        obj.psprmpsd = await common.formatDate(obj.psprmpsd, '-');

        newRows.push(obj);
    }

    if (count > 0) return returnSuccess(200, { total: count, data: newRows, extra: { file: 'psmbrprm', key: ['psprmref'] } }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
}

exports.findOne = async (req, res) => {
    if (!req.query.psprmref) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        let promotion_details = await psmbrprm.findOne({
            where: {
                psprmref: req.query.psprmref
            }, raw: true, attributes: {
                exclude: ['updatedAt']
            }
        });

        if (!promotion_details) return returnError(req, 500, "NORECORDFOUND", res);
        else {
            // Get Member
            let member = await member_common.get_member_details(promotion_details.psmbruid);
            member.next_designation = await get_designation(promotion_details.psprmnxt, req.headers['locale'] ? req.headers['locale'].toLowerCase() : "en");

            // Get Upline
            let upline = await psmbrprf.findOne({
                where: {
                    psaplrcb: member.psmbruid
                }, raw: true, attributes: ['psmbruid', 'psmbrnme', 'psmbrtyp']
            });

            upline.psmbrtypdsc = await get_designation(upline.psmbrtyp, req.headers['locale'] ? req.headers['locale'].toLowerCase() : "en");
            promotion_details.member = member
            promotion_details.upline = upline;
            let previous_dsg_date = new Date(member.psmbrtad);
            promotion_details.eligibility_start = previous_dsg_date;
            promotion_details.eligibility_end = new Date();

            promotion_details.editable = checkAuthorityMapping(promotion_details.psprmsts, req.user.psusrtyp);
            promotion_details.actions = getActionsForStatus(promotion_details.psprmsts);
            return returnSuccess(200, promotion_details, res);

            let next_promotion_date = new Date(last_tier_date);
            next_promotion_date.setHours(23, 59, 59, 999);
            if (designation.psdsgust == 'MTH') {
                next_promotion_date.setMonth(next_promotion_date.getMonth() + parseInt(designation.psdsgusd));
            } else if (designation.psdsgust == 'YRS') {
                next_promotion_date.setFullYear(next_promotion_date.getFullYear() + parseInt(designation.psdsgusd))
            } else {
                next_promotion_date.setDate(next_promotion_date.getDate() + parseInt(designation.psdsgusd))
            }

            // Get Sales
            let personal = await member_common.get_personal_sales(member.psmbruid, member.psmbrtad, next_promotion_date, designation.psdsgsst);
            let group = await member_common.get_group_sales(member.psmbruid, member.psmbrtad, next_promotion_date, designation.psdsgsst);
            let recruited = await member_common.get_new_recruit_count(member.psmbruid, member.psmbrtad, next_promotion_date, designation.psdsguss, designation.psdsgsst, true);
            recruited.personal_sales = await member_common.get_personal_sales(recruited.member_id, member.psmbrtad, next_promotion_date, designation.psdsgsst);
            recruited.group_sales = await member_common.get_group_sales(recruited.psmbruid, member.psmbrtad, next_promotion_date, designation.psdsgsst);

            let downline_promoted = await member_common.get_downline_promotion_count(member.psmbruid, last_tier_date, next_promotion_date, designation.psdsgupr, true);
            for (var i = 0; i < downline_promoted.length; i++) {
                let obj = downline_promoted[i];
                let member = await psmbrprf.findOne({
                    where: {
                        psmbruid: obj.psmbruid
                    }, raw: true, attributes: ['psmbrnme', 'psmbreml', 'psmbrphn']
                });
                downline_promoted.psmbrnme = member && member.psmbrnme ? member.psmbrnme : "";
                downline_promoted.psmbreml = member && member.psmbreml ? member.psmbreml : "";
                downline_promoted.psmbrphn = member && member.psmbrphn ? member.psmbrphn : "";
            }

            promotion_details.personal_sales = await common.formatDecimal(parseFloat(personal));
            promotion_details.group_sales = await common.formatDecimal(parseFloat(group));
            promotion_details.recruited_agent = recruited;
            promotion_details.downline_promoted = downline_promoted;

            return returnSuccess(200, promotion_details, res);
        }
    }
}

exports.list_sales = async (req, res) => {
    if (!req.query.psprmref) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        let limit = 10;
        if (req.query.limit) limit = req.query.limit;

        let from = 0;
        if (!req.query.page) from = 0;
        else from = parseInt(req.query.page) * parseInt(limit);

        let promotion_details = await psmbrprm.findOne({
            where: {
                psprmref: req.query.psprmref
            }, raw: true, attributes: ['psmbruid','psprmcur']
        });

        if (!promotion_details) return returnError(req, 500, "NORECORDFOUND", res);
        else {
            // Get Member
            let member = await member_common.get_member_details(promotion_details.psmbruid);
            let designation = await psdsgpar.findOne({
                where: {
                    psdsgcde: promotion_details.psprmcur
                }, raw: true
            });

            let next_promotion_date = new Date(member.psmbrtad);
            let previous_promotion_date = new Date(member.psmbrtad);
            next_promotion_date.setHours(23, 59, 59, 999);
            previous_promotion_date.setHours(0, 0, 0, 0);

            if (designation.psdsgust == 'MTH') {
                next_promotion_date.setMonth(next_promotion_date.getMonth() + parseInt(designation.psdsgusd));
            } else if (designation.psdsgust == 'YRS') {
                next_promotion_date.setFullYear(next_promotion_date.getFullYear() + parseInt(designation.psdsgusd))
            } else {
                next_promotion_date.setDate(next_promotion_date.getDate() + parseInt(designation.psdsgusd))
            }

            let related_group_members = await psmbrprf.findAll({
                where: {
                    psaplrcb: member.psmbruid,
                    psmbrsts: 'A'
                }, raw: true, attributes: ['psmbruid', 'psmbrnme']
            });
            let related_member_ids = [];
            let group_sales = 0;
            for (var i = 0; i < related_group_members.length; i++) {
                related_member_ids.push(related_group_members[i].psmbruid);
                group_sales = group_sales + parseFloat(await member_common.get_personal_sales(related_group_members[i].psmbruid, previous_promotion_date, next_promotion_date, designation.psdsgsst));
            }
            related_member_ids.push(member.psmbruid);

            const { count, rows } = await psconmas.findAndCountAll({
                where: {
                    psmbruid: related_member_ids,
                    pscomstp: designation.psdsgsst,
                    psconesd:
                    {
                        [Op.and]: [
                            { [Op.gte]: previous_promotion_date },
                            { [Op.lte]: next_promotion_date }
                        ]
                    }
                }, raw: true, limit: parseInt(limit), offset: from,
            });

            const formatted_sales = rows.map(item1 => {
                const item2 = related_group_members.find(item => item.psmbruid === item1.psmbruid);
                return { ...item1, ...item2 };
            });

            for (var i = 0; i < formatted_sales.length; i++) {
                let obj = formatted_sales[i];

                obj.psconsbd = await common.formatDate(obj.psconsbd);
                obj.psconesd = await common.formatDate(obj.psconesd);
                obj.pscomtrn = await common.formatDate(obj.pscomtrn);

                obj.pscomstp = await common.retrieveSpecificGenCodes(req, "SALETYPE", obj.pscomstp);

                // Product Code
                let product = await psprdpar.findOne({
                    where: {
                        psprdcde: obj.psprdcde
                    }, raw: true
                });
                if (product) obj.psprdcdedsc = req.headers['locale'] && req.headers['locale'].toLowerCase() == 'en' ? obj.psprddsc : obj.psprdlds;
                else obj.psprdcdedsc = obj.psprdcde;

                obj.psconamt = await common.formatDecimal(parseFloat(obj.psconamt));

                if (obj.psmbruid != member.psmbruid) obj.indicator = "Group";
                else obj.indicator = "Personal";

            }

            let personal = parseFloat(await member_common.get_personal_sales(member.psmbruid, previous_promotion_date, next_promotion_date, designation.psdsgsst));

            if (count > 0) return returnSuccess(200, {
                total: count,
                data: formatted_sales,
                extra: {
                    file: 'psmbrprm',
                    key: ['psmbruid'],
                    personal_sales: await common.formatDecimal(parseFloat(personal)),
                    group_sales: await common.formatDecimal(parseFloat(group_sales))
                }
            }, res);
            else return returnSuccess(200, {
                total: 0, data: [], extra: {
                    file: 'psmbrprm',
                    key: ['psmbruid'],
                    personal_sales: "0.00",
                    group_sales: "0.00"
                }
            }, res);
        }
    }
}

exports.list_promotions = async (req, res) => {
    if (!req.query.psprmref) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        let limit = 10;
        if (req.query.limit) limit = req.query.limit;

        let from = 0;
        if (!req.query.page) from = 0;
        else from = parseInt(req.query.page) * parseInt(limit);

        let promotion_details = await psmbrprm.findOne({
            where: {
                psprmref: req.query.psprmref
            }, raw: true, attributes: ['psmbruid','psprmcur']
        });

        if (!promotion_details) return returnError(req, 500, "NORECORDFOUND", res);
        else {
            // Get Member
            let member = await member_common.get_member_details(promotion_details.psmbruid);
            let designation = await psdsgpar.findOne({
                where: {
                    psdsgcde: promotion_details.psprmcur
                }, raw: true
            });

            let next_promotion_date = new Date(member.psmbrtad);
            let previous_promotion_date = new Date(member.psmbrtad);
            next_promotion_date.setHours(23, 59, 59, 999);
            previous_promotion_date.setHours(0, 0, 0, 0);

            if (designation.psdsgust == 'MTH') {
                next_promotion_date.setMonth(next_promotion_date.getMonth() + parseInt(designation.psdsgusd));
            } else if (designation.psdsgust == 'YRS') {
                next_promotion_date.setFullYear(next_promotion_date.getFullYear() + parseInt(designation.psdsgusd))
            } else {
                next_promotion_date.setDate(next_promotion_date.getDate() + parseInt(designation.psdsgusd))
            }

            let related_group_members = await psmbrprf.findAll({
                where: {
                    psaplrcb: member.psmbruid,
                    psmbrsts: 'A'
                }, raw: true, attributes: ['psmbruid', 'psmbrnme', 'createdAt']
            });
            let related_member_ids = [];
            for (var i = 0; i < related_group_members.length; i++) {
                related_member_ids.push(related_group_members[i].psmbruid);
            }

            const { count, rows } = await psmbrths.findAndCountAll({
                where: {
                    psmbruid: related_member_ids,
                    psmbrpte: { [Op.ne]: "" },
                    createdAt: {
                        [Op.and]: [
                            { [Op.gte]: previous_promotion_date },
                            { [Op.lte]: next_promotion_date }
                        ]
                    }
                }, raw: true, attributes: [['createdAt', 'promotedAt'], 'psmbrtie', 'psmbruid'], limit: parseInt(limit), offset: from
            });


            const formatted_sales = rows.map(item1 => {
                const item2 = related_group_members.find(item => item.psmbruid === item1.psmbruid);
                return { ...item1, ...item2 };
            });

            let formatted = [];
            for (var i = 0; i < formatted_sales.length; i++) {
                let obj = formatted_sales[i];

                obj.recruited_at = await common.formatDate(obj.createdAt);
                obj.promoted_at = await common.formatDate(obj.promotedAt);

                formatted.push({
                    psmbruid: obj.psmbruid,
                    psmbrnme: obj.psmbrnme,
                    recruited_at: obj.recruited_at,
                    promoted_at: obj.promoted_at,
                    new_designation: await get_designation(obj.psmbrtie, req.headers['locale'] ? req.headers['locale'].toLowerCase() : "en")
                })
            }
            if (count > 0) return returnSuccess(200, {
                total: count,
                data: formatted,
                extra: {
                    file: 'psmbrths',
                    key: ['psmbruid']
                }
            }, res);
            else return returnSuccess(200, {
                total: 0, data: [], extra: {
                    file: 'psmbrths',
                    key: ['psmbruid'],
                }
            }, res);
        }
    }
}

exports.list_recruitments = async (req, res) => {
    if (!req.query.psprmref) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        let limit = 10;
        if (req.query.limit) limit = req.query.limit;

        let from = 0;
        if (!req.query.page) from = 0;
        else from = parseInt(req.query.page) * parseInt(limit);

        let promotion_details = await psmbrprm.findOne({
            where: {
                psprmref: req.query.psprmref
            }, raw: true, attributes: ['psmbruid', 'psprmcur']
        });

        if (!promotion_details) return returnError(req, 500, "NORECORDFOUND", res);
        else {
            // Get Member
            let member = await member_common.get_member_details(promotion_details.psmbruid);
            let designation = await psdsgpar.findOne({
                where: {
                    psdsgcde: promotion_details.psprmcur
                }, raw: true
            });

            let next_promotion_date = new Date(member.psmbrtad);
            let previous_promotion_date = new Date(member.psmbrtad);
            next_promotion_date.setHours(23, 59, 59, 999);
            previous_promotion_date.setHours(0, 0, 0, 0);

            if (designation.psdsgust == 'MTH') {
                next_promotion_date.setMonth(next_promotion_date.getMonth() + parseInt(designation.psdsgusd));
            } else if (designation.psdsgust == 'YRS') {
                next_promotion_date.setFullYear(next_promotion_date.getFullYear() + parseInt(designation.psdsgusd))
            } else {
                next_promotion_date.setDate(next_promotion_date.getDate() + parseInt(designation.psdsgusd))
            }

            const { count, rows } = await psmbrprf.findAndCountAll({
                limit: parseInt(limit),
                offset: from,
                where: {
                    psaplrcb: member.psmbruid,
                    psmbrsts: 'A'
                }, raw: true, attributes: ['psmbruid', 'psmbrnme', 'createdAt']
            });

            let formatted = [];
            for (var i = 0; i < rows.length; i++) {
                let obj = rows[i];
                // Check Cases
                let case_count = await member_common.get_member_contract_count(obj.psmbruid, previous_promotion_date, next_promotion_date, designation.psdsgsst);
                formatted.push({
                    psmbruid: obj.psmbruid,
                    psmbrnme: obj.psmbrnme,
                    recruited_at: await common.formatDate(obj.createdAt, '-'),
                    case_count
                });
            }

            if (count > 0) return returnSuccess(200, {
                total: count,
                data: formatted,
                extra: {
                    file: 'psmbrprf',
                    key: ['psmbruid']
                }
            }, res);
            else return returnSuccess(200, {
                total: 0, data: [], extra: {
                    file: 'psmbrths',
                    key: ['psmbruid'],
                }
            }, res);
        }
    }
}

exports.update = async (req, res) => {
    if (req.user.psusrtyp != 'ADM') return returnError(req, 500, "INVALIDAUTHORITY", res);

    let id = req.body.psprmref;
    if (!id || _.isEmpty('' + id)) return returnError(req, 500, "RECORDIDISREQUIRED", res);

    let promotion_details = await psmbrprm.findOne({
        where: {
            psprmref: req.body.psprmref
        }, raw: true, attributes: {
            exclude: ['createdAt', 'updatedAt']
        }
    });
    if (!promotion_details) return returnError(req, 500, "NORECORDFOUND", res);

    let errors = {};
    let err_ind = false;
    let status = req.body.psprmsts ? req.body.psprmsts : "";
    if (!status || _.isEmpty('' + status)) {
        err_ind = true;
        errors.psprmsts = "FIELDISREQUIRED"
    } else {
        let description = await common.retrieveSpecificGenCodes(req, "APRV", status);
        if (!description || _.isEmpty('' + description.prgedesc)) {
            err_ind = true;
            errors.psprmsts = "INVALIDDATAVALUE"
        }
    }
    if (err_ind) return returnError(req, 400, errors, res);

    await psmbrprm.update({
        psprmsts: status,
        psprmstd: new Date(),
        psprmapd: status == 'APV'?new Date():promotion_details?.psprmapd,
        psprmrmk: req.body.psprmrmk,
        psprmapv: req.user.psusrunm
    }, {
        where: {
            id: promotion_details.id
        }
    });

    if (status == 'APV') {
        await member_common.adjust_member_tier(promotion_details.psmbruid, promotion_details.psprmnxt);
        // template_code = "TIERUP";
    }

    return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
}

// Local Function
function get_designation(dsg_code, locale) {
    return new Promise(async (resolve, reject) => {
        let designation = await psdsgpar.findOne({
            where: {
                psdsgcde: dsg_code
            }, raw: true
        });
        if (designation) return resolve(locale == 'en' ? designation.psdsgdsc : designation.psdsglds);
        else return resolve(dsg_code)
    })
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