// Import
const db = require("../models");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const _ = require("lodash");
const connection = require("../common/db");
const fs = require("fs");
const genConfig = require("../constant/generalConfig");
const { v4: uuidv4 } = require("uuid");

// Table File
const psconcom = db.psconcom;
const psmbrprf = db.psmbrprf;
const psmbrbnk = db.psmbrbnk;
const psconmas = db.psconmas;
const psconcmb = db.psconcmb;
const psdsgpar = db.psdsgpar;
const psagtapl = db.psagtapl;
const psmbrtrx = db.psmbrtrx;

// Common Function
const Op = db.Sequelize.Op;
const Sequelize = db.Sequelize
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');
const { get_personal_sales, get_group_sales, getAllSuccessors, find_downline, get_member_tag } = require("../common/member_common");
const { psdsgcde } = require("../constant/fieldNames");
const { where } = require("sequelize");

// // Input Validation
// const validateCncparInput = require('../validation/pscncpar-validation');

exports.list = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};
    let option2 = {}
    if (req.query.month && req.query.year) {
        let start = new Date(req.query.year, req.query.month - 1, 1)
        let end = new Date(req.query.year, req.query.month, 0)
        end.setHours(23, 59, 59, 999)
        option2.pstrxdat = { [Op.and]: [{ [Op.gte]: start }, { [Op.lte]: end }], }
        let trans = await psmbrtrx.findAll({ where: option2, raw: true })
        option.pscomref = trans.map((t) => t.psextref)
    }

    // if(req.query.psmbruid || req.query.psprdcde){
    //     option.psconuid = []
    // }

    if (req.query.id) {
        // let members = await getAllSuccessors(req.query.id, {}, true, false)
        // option[Op.or] = [
        //     {
        //         pscomern: (members.map(c=>c.psmbruid))
        //     },
        //     {
        //         psmbruid: req.query.id
        //     }
        // ]
        option.psmbruid = req.query.id
    }
    if (req.query.psprdcde) {
        let contracts = await psconmas.findAll({ where: { psprdcde: req.query.psprdcde }, raw: true })
        option.psconuid = (contracts.map(c => c.psconuid))
    }

    if (req.query.psmbruid) {
        option.pscomern = req.query.psmbruid
    }


    // const errors = validateDateInputs(req.query.fromYear, req.query.fromMonth, req.query.toYear, req.query.toMonth);
    // if (Object.keys(errors).length > 0) return returnError(req, 400, errors, res)

    // if (!_.isEmpty(req.query.search)) {
    //     option = {
    //         [Op.or]: [
    //             { pscnccde: { [Op.like]: '%' + req.query.search + '%' } },
    //             { pscnccde: req.query.search },
    //             { pscncnme: { [Op.lik e]: '%' + req.query.search + '%' } },
    //             { pscncnme: req.query.search }
    //         ]
    //     }
    // }

    // FILTER TODO


    const { count, rows } = await psconcom.findAndCountAll({

        where: { ...option, },
        limit: parseInt(limit),
        offset: from,
        raw: true
    });

    let newRows = [];
    let onHold = 0
    let personalCommission = 0
    let groupCommission = 0
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        console.log(obj)
        if (obj.pscomtyp == "P") {
            personalCommission += parseFloat(obj.pscomamt)
        } else {
            groupCommission += parseFloat(obj.pscomamt)
        }

        let contract = await psconmas.findOne({ where: { psconuid: obj.psconuid }, raw: true })
        if (contract) {
            obj.psprdcde = contract.psprdcde
            obj.psconamt = await common.formatDecimal(parseFloat(contract.psconamt))
        }
        if (obj.pscomtyp === "O") {

            let oriMember = await psmbrprf.findOne({ where: { psmbruid: obj.pscomern }, raw: true })
            obj.agentId = obj.pscomern
            if (oriMember) obj.agentName = oriMember.psmbrnme
        } else {
            let member = await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true })
            obj.agentId = obj.psmbruid

            if (member) obj.agentName = member.psmbrnme

        }
        let onhold = await psconcmb.findOne({ where: { pscomref: obj.pscomref, pscomsts: "P" }, raw: true })
        if (onhold) {
            obj.onhold = await common.formatDecimal(parseFloat(onhold.pscomamt))
            obj.paid = await common.formatDecimal(parseFloat(obj.pscomamt - onhold.pscomamt))
            onHold += parseFloat(onhold.pscomamt)
        }
        else {
            obj.onhold = "0.00"
            obj.paid = await common.formatDecimal(parseFloat(parseFloat(obj.pscomamt)))
        }

        let transaction = await psmbrtrx.findOne({ where: { psextref: obj.pscomref }, raw: true })
        if (transaction) {
            obj.pstrxdat = await common.formatDate(transaction.pstrxdat, "-")
        }
        obj.user_tag = await get_member_tag(obj.psmbruid)

        obj.pscomamt = await common.formatDecimal(parseFloat(obj.pscomamt))
        newRows.push(obj);
    }


    console.log(personalCommission)
    console.log(groupCommission)
    console.log(onHold)

    let totalPaid = personalCommission + groupCommission - onHold
    console.log("HAHHAHAH", totalPaid)


    if (count > 0) return returnSuccess(200, { total: count, data: newRows, extra: { file: 'psconcom', key: ['pscomref'], personalCommission: await common.formatDecimal(parseFloat(personalCommission)), groupCommission: await common.formatDecimal(parseFloat(groupCommission)), onHold: await common.formatDecimal(parseFloat(onHold)), totalPaid: await common.formatDecimal(parseFloat(totalPaid)) } }, res);
    else return returnSuccess(200, { total: 0, data: [], extra: { personalCommission: "0.00", groupCommission: "0.00", onHold: "0.00", totalPaid: "0.00" } }, res);
}

exports.list_personal_com = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};

    if (req.user.psusrtyp === "AGT") {
        option.psmbruid = req.user.psmbruid;
    } else {
        if (req.query.psmbruid) option.psmbruid = req.query.psmbruid
    }

    if (req.query.psmbruid) option.psmbruid = req.query.psmbruid


    const errors = validateDateInputs(req.query.fromYear, req.query.fromMonth, req.query.toYear, req.query.toMonth);
    if (Object.keys(errors).length > 0) return returnError(req, 400, errors, res)

    if (req.query.fromYear && req.query.toYear) {
        option.createdAt =
        {
            [Sequelize.Op.between]: [
                getStartAndEndDate(req.query.fromYear, req.query.fromMonth).startDate,
                getStartAndEndDate(req.query.toYear, req.query.toMonth).endDate,
            ],
        }
    } else if (req.query.toYear) {
        option.createdAt =
        {
            [Sequelize.Op.lte]:
                getStartAndEndDate(req.query.toYear, req.query.toMonth).endDate,

        }
    } else if (req.query.fromYear) {
        option.createdAt =
        {
            [Sequelize.Op.gte]:
                getStartAndEndDate(req.query.toYear, req.query.toMonth).endDate,

        }
    }
    // if (!_.isEmpty(req.query.search)) {
    //     option = {
    //         [Op.or]: [
    //             { pscnccde: { [Op.like]: '%' + req.query.search + '%' } },
    //             { pscnccde: req.query.search },
    //             { pscncnme: { [Op.lik e]: '%' + req.query.search + '%' } },
    //             { pscncnme: req.query.search }
    //         ]
    //     }
    // }




    const { count, rows } = await psconcom.findAndCountAll({
        attributes: [
            [Sequelize.fn("MONTH", Sequelize.col("createdAt")), "month"],
            [Sequelize.fn("YEAR", Sequelize.col("createdAt")), "year"],
            [Sequelize.fn("SUM", Sequelize.col("pscomamt")), "totalCommission"],
            "psmbruid",
            // "pscompec"
        ],
        group: [Sequelize.fn("YEAR", Sequelize.col("createdAt")), Sequelize.fn("MONTH", Sequelize.col("createdAt")), "psmbruid"
            // "pscompec"

        ],
        order: [
            [Sequelize.fn("YEAR", Sequelize.col("createdAt")), "ASC"],
            [Sequelize.fn("MONTH", Sequelize.col("createdAt")), "ASC"],
        ],
        where: { ...option, },
        raw: true,
        limit: parseInt(limit),
        offset: from,
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        let member = await psmbrprf.findOne({ where: { psmbruid: rows[i].psmbruid }, raw: true })
        obj.psmbrnme = member.psmbrnme
        let appl = await psagtapl.findOne({ where: { psaplref: member.psaplref }, raw: true })
        obj.psaplidn = appl?.psaplidn
        // let designation = await psdsgpar.findOne({ where: { psdsgcde: member.psmbrtyp }, raw: true })
        let com = await psconcom.findOne({
            where: {
                ...option, psmbruid: obj.psmbruid, pscomtyp: "P", createdAt:
                {
                    [Sequelize.Op.between]: [
                        new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0)
                    ],
                }
            }, raw: true
        })
        if (com) obj.pscompec = await common.formatDecimal(parseFloat(com.pscompec))
        else obj.pscompec = null

        const { count: pCount, rows: pCom } = await psconcom.findAndCountAll({
            where: {
                createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                },
                ...option,
                psmbruid: obj.psmbruid,
                pscomtyp: "P",

            }, raw: true,

        });

        let submission_personal = 0

        let done2 = []
        for (var k = 0; k < pCom.length; k++) {
            if (!done2.find(d => d === pCom[k].psconuid)) {

                let com = await psconmas.findOne({ where: { psconuid: pCom[k].psconuid, psconsts: 'R' }, raw: true })
                if (com) {
                    submission_personal += parseFloat(com.psconamt)
                    done2.push(com.psconuid)
                }
            }
        }
        obj.submission_personal = submission_personal ? submission_personal : "0.00";
        obj.user_tag = await get_member_tag(member)

        obj.personal_total = await psconcom.sum('pscomamt', {
            where: {
                psmbruid: obj.psmbruid, createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                }, pscomtyp: "P",
            }, raw: true
        })

        if (!obj.personal_total) obj.personal_total = "0.00"
        let bank = await psmbrbnk.findOne({ where: { psaplref: member.psaplref }, raw: true })
        if (bank) {
            obj.psbnkacn = bank.psbnkacn
            obj.psbnknme = bank.psbnknme
        }

        const { count, rows: groupCom } = await psconcom.findAndCountAll({
            where: {
                createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                },
                ...option,
                pscomtyp: "O",

            }, raw: true,

        });

        let submission_group = 0

        let done = []
        let group_con_uid = [];
        for (var k = 0; k < groupCom.length; k++) {
            if (!done.find(d => d === groupCom[k].psconuid)) {
                group_con_uid.push(groupCom[k].psconuid);
                let com = await psconmas.findOne({ where: { psconuid: groupCom[k].psconuid }, raw: true })
                if (com) {
                    submission_group += parseFloat(com.psconamt)
                    done.push(com.psconuid)
                }
            }
        }
        // const sum2 = await get_group_sales(obj.psmbruid, new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0), null, false)
        obj.submission_group = submission_group

        // let downlines = await getAllSuccessors(obj.psmbruid, {}, false, req.user.psusrtyp === "ADM")
        let group_sub_option = {
            psconsts: 'R'
        };
        if (obj.psmbruid != 1) {
            let downlines = await find_downline(obj.psmbruid);
            if (downlines && downlines.length > 0) {
                let contract_uids = [];
                for (var k = 0; k < downlines.length; k++) {
                    let obj = downlines[k]
                    let contract = await psconmas.findOne({
                        where: {
                            psmbruid: obj,
                            psconsts: 'R'
                        }, raw: true, attributes: ['psconuid']
                    });
                    if (contract) contract_uids.push(contract.psconuid);
                }
                group_sub_option.psconuid = contract_uids;
                // group_sub_option.psmbruid = downlines;
            }
        }

        group_submission = await psconmas.sum('psconamt', {
            where: {
                ...group_sub_option,
                ...option
            }, raw: true
        })
        group_submission = group_submission && !_.isNaN('' + parseFloat(group_submission)) ? parseFloat(group_submission) : "0.00";
        obj.submission_group = group_submission;

        obj.override_total = await psconcom.sum('pscomamt', { where: { psmbruid: obj.psmbruid, pscomtyp: "O" }, raw: true })

        if (!obj.override_total) obj.override_total = "0.00"
        obj.netcom = parseFloat(obj.personal_total) + parseFloat(obj.override_total)
        // let contracts = await psconmas.findAll({
        //     where: {
        //         psmbruid: downlines.map(d => d.psmbruid),
        //     }, raw: true
        // })
        // let commissions = await psconcom.findAll({
        //     where: {
        //         psconuid: contracts.map(c => c.psconuid), createdAt: {
        //             [Sequelize.Op.between]: [
        //                 getStartAndEndDate(obj.year, obj.month).startDate,
        //                 getStartAndEndDate(obj.year, obj.month).endDate,
        //             ],
        //         },
        //     }, raw: true
        // })
        // obj.comm_hold = await psconcmb.sum('pscomamt', { where: { pscomref: commissions.map(c => c.pscomref), pscomsts: 'P' }, raw: true })
        obj.comm_hold = await psconcmb.sum('pscomamt', {
            where: {
                psmbruid: obj.psmbruid,
                pscomsts: 'P'
            }, raw: true
        });
        obj.comm_hold = !_.isNaN(parseFloat(obj.comm_hold)) ? parseFloat(obj.comm_hold) : 0

        if (obj.comm_hold == null) obj.comm_hold = 0
        obj.comm_pay = obj.netcom - obj.comm_hold
        obj.month = common.getMonthShortForm(obj.month)
        obj.year = String(obj.year)
        newRows.push(obj);
    }
    // Loop through the row of objects
    // Use a for...of loop to handle async properly
    for (let row of newRows) {
        for (let key of Object.keys(row)) {
            const value = row[key];
            // Check if the value is a number or a string that can be converted to a number
            if (!isNaN(value) && typeof value !== 'string' && value) {
                row[key] = await common.formatDecimal(parseFloat(value)); // Apply parseFloat and formatDecimal
            }
        }
    }


    if (newRows.length > 0) return returnSuccess(200, { total: newRows.length, data: newRows, extra: { file: 'pscncpar', key: ['pscnccde'] } }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
}
exports.list_group_com = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};

    option.psmbruid = req.query.psmbruid

    if (req.query.pscomern) {
        option.pscomern = req.query.pscomern
    }
    option.pscomtyp = "O"
    // if (!_.isEmpty(req.query.search)) {
    //     option = {
    //         [Op.or]: [
    //             { pscnccde: { [Op.like]: '%' + req.query.search + '%' } },
    //             { pscnccde: req.query.search },
    //             { pscncnme: { [Op.like]: '%' + req.query.search + '%' } },
    //             { pscncnme: req.query.search }
    //         ]
    //     }
    // }


    let year = req.query.year
    let month = common.getMonthNumber(req.query.month)
    if (!year || !month || !req.query.psmbruid) return returnError(req, 500, 'RECORDIDISREQUIRED', res)
    const { count, rows } = await psconcom.findAndCountAll({
        where: {
            createdAt: {
                [Sequelize.Op.between]: [
                    getStartAndEndDate(year, month).startDate,
                    getStartAndEndDate(year, month).endDate,
                ],
            },
            ...option,

        }, raw: true,
        limit: parseInt(limit),
        offset: from,
    });

    // console.log("HAHAHAHAH", rows)


    // if (!_.isEmpty(req.query.search)) {
    //     option = {
    //         [Op.or]: [
    //             { pscnccde: { [Op.like]: '%' + req.query.search + '%' } },
    //             { pscnccde: req.query.search },
    //             { pscncnme: { [Op.like]: '%' + req.query.search + '%' } },
    //             { pscncnme: req.query.search }
    //         ]
    //     }
    // }




    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        obj.user_tag = await get_member_tag(obj.psmbruid)

        let contract = await psconmas.findOne({ where: { psconuid: rows[i].psconuid }, raw: true })
        let member = await psmbrprf.findOne({ where: { psmbruid: contract.psmbruid }, raw: true })
        obj.psmbrnme = member.psmbrnme
        obj.submission = contract.psconamt
        obj.commission_percentage = obj.pscompec
        let hold = await psconcmb.findOne({ where: { pscomref: obj.pscomref, pscomsts: "P" }, raw: true })
        if (hold) {
            obj.comm_hold = parseFloat(hold.pscomamt)
        } else {
            obj.comm_hold = 0
        }
        obj.comm_pay = parseFloat(obj.pscomamt) - parseFloat(obj.comm_hold)
        obj.month = common.getMonthShortForm(obj.month)
        obj.year = String(obj.year)
        newRows.push(obj);
    }
    for (let row of newRows) {
        for (let key of Object.keys(row)) {
            const value = row[key];

            // Check if the value is a number or a string that can be converted to a number
            if (!isNaN(parseFloat(value))) {
                row[key] = await common.formatDecimal(parseFloat(value)); // Apply parseFloat and formatDecimal
            }
        }
    }
    if (newRows.length > 0) return returnSuccess(200, { total: newRows.length, data: newRows, extra: { file: 'psconcom', key: ['pscomref'] } }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
}
const getStartAndEndDate = (year, month) => {
    const startDate = new Date(year, month - 1, 1); // Start of the month
    const endDate = new Date(year, month, 0); // End of the month
    endDate.setHours(23, 59, 59, 999); // Set time to end of the day
    return { startDate, endDate };
};

function validateDateInputs(fromYear, fromMonth, toYear, toMonth) {
    const errors = {};

    // Check if fromYear or toYear is invalid
    if (fromYear && (!Number.isInteger(+fromYear) || new Date(fromYear, 0, 1).getFullYear() !== +fromYear)) {
        errors.fromYear = "INVALIDDATAVALUE";
    }
    if (toYear && (!Number.isInteger(+toYear) || new Date(toYear, 0, 1).getFullYear() !== +toYear)) {
        errors.toYear = "INVALIDDATAVALUE";
    }

    // Check if fromMonth is provided but fromYear is empty
    if (fromMonth && !fromYear) {
        errors.fromYear = "FIELDISREQUIRED";
    }

    // Check if toMonth is provided but toYear is empty
    if (toMonth && !toYear) {
        errors.toYear = "FIELDISREQUIRED";
    }

    // Check if fromMonth is missing when fromYear is provided
    if (!fromMonth && fromYear) {
        errors.fromMonth = "FIELDISREQUIRED";
    }

    // Check if toMonth is missing when toYear is provided
    if (!toMonth && toYear) {
        errors.toMonth = "FIELDISREQUIRED";
    }

    // Check if fromYear/fromMonth is greater than toYear/toMonth
    if (
        fromYear &&
        fromMonth &&
        toYear &&
        toMonth &&
        new Date(fromYear, fromMonth - 1, 1) > new Date(toYear, toMonth - 1, 1)
    ) {
        errors.fromYear = "INVALIDDATERANGE"
    }
    return errors;
}
