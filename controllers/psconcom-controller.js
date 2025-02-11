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

// Common Function
const Op = db.Sequelize.Op;
const Sequelize = db.Sequelize
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');
const { get_personal_sales, get_group_sales, getAllSuccessors } = require("../common/member_common");
const { psdsgcde } = require("../constant/fieldNames");
const { where } = require("sequelize");

// // Input Validation
// const validateCncparInput = require('../validation/pscncpar-validation');

// used by admin
exports.list = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};

    if (req.user.psusrtyp !== "ADM") {
        return returnError(req,500,"INVALIDAUTHORITY",res)
    } 

    if (req.query.psmbruid) option.psmbruid = req.query.psmbruid


    const errors = validateDateInputs(req.query.fromYear, req.query.fromMonth, req.query.toYear, req.query.toMonth);
    if (Object.keys(errors).length > 0) return returnError(req, 400, errors, res)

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
            "pscompec"
        ],
        group: [Sequelize.fn("YEAR", Sequelize.col("createdAt")), Sequelize.fn("MONTH", Sequelize.col("createdAt")), "psmbruid", "pscompec"

        ],
        order: [
            [Sequelize.fn("YEAR", Sequelize.col("createdAt")), "ASC"],
            [Sequelize.fn("MONTH", Sequelize.col("createdAt")), "ASC"],
        ],
        where: { ...option,  },
        raw: true
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        let member = await psmbrprf.findOne({ where: { psmbruid: rows[i].psmbruid }, raw: true })
        obj.psmbrnme = member.psmbrnme
        let appl = await psagtapl.findOne({ where: { psaplref: member.psaplref }, raw: true })
        obj.psaplidn = appl.psaplidn
        let designation = await psdsgpar.findOne({ where: { psdsgcde: member.psmbrtyp }, raw: true })
        const sum = await get_personal_sales(obj.psmbruid, new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0), null)
        obj.submission_personal = sum

        obj.personal_total = await psconcom.sum('pscomamt', {
            where: {
                psmbruid: obj.psmbruid, createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                },
            }, raw: true
        })

        let bank = await psmbrbnk.findOne({ where: { psaplref: member.psaplref }, raw: true })
        obj.psbnkacn = bank.psbnkacn
        obj.psbnknme = bank.psbnknme

        const sum2 = await get_group_sales(obj.psmbruid, new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0), null)
        obj.submission_group = sum2 - sum

        let downlines = await getAllSuccessors(obj.psmbruid, {}, false, req.user.psusrtyp === "ADM")
        obj.override_total = await psconcom.sum('pscomamt', { where: { psmbruid: downlines.map(d => d.psmbruid) }, raw: true })

        obj.netcom = obj.personal_total + obj.override_total
        let contracts = await psconmas.findAll({
            where: {
                psmbruid: downlines.map(d => d.psmbruid),
            }, raw: true
        })
        let commissions = await psconcom.findAll({
            where: {
                psconuid: contracts.map(c => c.psconuid), createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                },
            }, raw: true
        })
        obj.comm_hold = await psconcmb.sum('pscomamt', { where: { pscomref: commissions.map(c => c.pscomref), pscomsts: 'P' }, raw: true })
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
            if (!isNaN(value) && typeof value !== 'string') {
                row[key] = await common.formatDecimal(parseFloat(value)); // Apply parseFloat and formatDecimal
            }
        }
    }


    if (newRows.length > 0) return returnSuccess(200, { total: newRows.length, data: newRows, extra: { file: 'pscncpar', key: ['pscnccde'] } }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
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
            "pscompec"
        ],
        group: [Sequelize.fn("YEAR", Sequelize.col("createdAt")), Sequelize.fn("MONTH", Sequelize.col("createdAt")), "psmbruid", "pscompec"

        ],
        order: [
            [Sequelize.fn("YEAR", Sequelize.col("createdAt")), "ASC"],
            [Sequelize.fn("MONTH", Sequelize.col("createdAt")), "ASC"],
        ],
        where: { ...option, pscomtyp: "P" },
        raw: true
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        let member = await psmbrprf.findOne({ where: { psmbruid: rows[i].psmbruid }, raw: true })
        obj.psmbrnme = member.psmbrnme
        let appl = await psagtapl.findOne({ where: { psaplref: member.psaplref }, raw: true })
        obj.psaplidn = appl.psaplidn
        let designation = await psdsgpar.findOne({ where: { psdsgcde: member.psmbrtyp }, raw: true })
        const sum = await get_personal_sales(obj.psmbruid, new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0), null)
        obj.submission_personal = sum

        obj.personal_total = await psconcom.sum('pscomamt', {
            where: {
                psmbruid: obj.psmbruid, createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                },
            }, raw: true
        })

        let bank = await psmbrbnk.findOne({ where: { psaplref: member.psaplref }, raw: true })
        obj.psbnkacn = bank.psbnkacn
        obj.psbnknme = bank.psbnknme

        const sum2 = await get_group_sales(obj.psmbruid, new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0), null)
        obj.submission_group = sum2 - sum

        let downlines = await getAllSuccessors(obj.psmbruid, {}, false, req.user.psusrtyp === "ADM")
        obj.override_total = await psconcom.sum('pscomamt', { where: { psmbruid: downlines.map(d => d.psmbruid) }, raw: true })

        obj.netcom = obj.personal_total + obj.override_total
        let contracts = await psconmas.findAll({
            where: {
                psmbruid: downlines.map(d => d.psmbruid),
            }, raw: true
        })
        let commissions = await psconcom.findAll({
            where: {
                psconuid: contracts.map(c => c.psconuid), createdAt: {
                    [Sequelize.Op.between]: [
                        getStartAndEndDate(obj.year, obj.month).startDate,
                        getStartAndEndDate(obj.year, obj.month).endDate,
                    ],
                },
            }, raw: true
        })
        obj.comm_hold = await psconcmb.sum('pscomamt', { where: { pscomref: commissions.map(c => c.pscomref), pscomsts: 'P' }, raw: true })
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
            if (!isNaN(value) && typeof value !== 'string') {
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
        }, raw: true
    });

    console.log("HEREE",  getStartAndEndDate(year, month).startDate)
    console.log("HEREE2",  getStartAndEndDate(year, month).endDate)
    console.log("HEREE3",  option)
    console.log("HEREE3",  rows)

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
        let contract = await psconmas.findOne({ where: { psconuid: rows[i].psconuid }, raw: true })
        let member = await psmbrprf.findOne({ where: { psmbruid: contract.psmbruid }, raw: true })
        obj.psmbrnme = member.psmbrnme
        obj.submission = contract.psconamt
        obj.commission_percentage = obj.pscompec
        obj.comm_hold = await psconcmb.sum('pscomamt', { where: { pscomref: obj.pscomref, pscomsts: 'P' }, raw: true })
        obj.comm_pay = obj.pscomamt - obj.comm_hold
        obj.month = common.getMonthShortForm(obj.month)
        obj.year = String(obj.year)
        newRows.push(obj);
    }
    for (let row of newRows) {
        for (let key of Object.keys(row)) {
            const value = row[key];

            // Check if the value is a number or a string that can be converted to a number
            if (!isNaN(value) && typeof value !== 'string') {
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
