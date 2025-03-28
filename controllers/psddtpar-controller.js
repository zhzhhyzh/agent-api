// Import
const db = require("../models");
const _ = require("lodash");

// Table File
const psddtpar = db.psddtpar;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');

// Input Validation
const validatePsddtpar = require('../validation/psddtpar-validation');

exports.list = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};
    if (req.query.month && !_.isEmpty('' + req.query.month)) option.psddtmnt = req.query.month;
    if (req.query.year && !_.isEmpty('' + req.query.year)) option.psddtyer = req.query.year;

    const { count, rows } = await psddtpar.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        order: [['createdAt', 'desc']],
        raw: true,
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];

        obj.processing_month = _.padStart(obj.psddtmnt, 2, '0') + "/" + obj.psddtyer;
        obj.closing_date1 = await common.formatDate(obj.psddtvl1,'-');
        obj.closing_date2 = await common.formatDate(obj.psddtvl2,'-');

        let today = new Date();
        let this_month = new Date();
        this_month.setMonth(obj.psddtmnt);
        this_month.setFullYear(obj.psddtyer);

        if (this_month < today) obj.past_date = true;
        else obj.past_date = false;

        newRows.push(obj);
    }

    if (count > 0) return returnSuccess(200, { total: count, data: newRows, extra: { file: 'psddtpar', key: ['psddtmnt', 'psddtyer'] } }, res);
    else return returnSuccess(200, { total: 0, data: [], extra: { file: 'psddtpar', key: ['psddtmnt', 'psddtyer'] } }, res);
}

exports.findOne = async (req, res) => {
    if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        psddtpar.findOne({
            where: {
                id: req.query.id
            }, raw: true
        }).then(async obj => {
            if (obj) {
                obj.processing_month = _.padStart(obj.psddtmnt, 2, '0') + "/" + obj.psddtyer;

                return returnSuccess(200, obj, res);
            } else return returnError(req, 500, "NORECORDFOUND", res);
        }).catch(err => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
        });
    }
}

exports.create = async (req, res) => {
    // Validation
    const { errors, isValid } = validatePsddtpar(req.body, 'A');
    if (!isValid) return returnError(req, 400, errors, res);

    psddtpar.findOne({
        where: {
            psddtmnt: req.body.psddtmnt,
            psddtyer: req.body.psddtyer
        }, raw: true
    }).then(async data => {
        if (data) return returnError(req, 400, { psdsgcde: "RECORDEXISTS" }, res);

        let deal_date1 = new Date(req.body.psddtvl1);
        let deal_date2 = new Date(req.body.psddtvl2);
        deal_date1.setHours(0, 0, 0, 0);
        deal_date2.setHours(0, 0, 0, 0);

        psddtpar.create({
            psddtmnt: req.body.psddtmnt,
            psddtyer: req.body.psddtyer,
            psddtvl1: deal_date1,
            psddtvl2: deal_date2,
            crtuser: req.user.psusrunm,
            mntuser: req.user.psusrunm
        }).then(async data => {
            let created = data.get({ plain: true });

            common.writeMntLog('psddtpar', null, null, created.psddtmnt + "-" + created.psddtyer, 'A', req.user.psusrunm, "Deal Date Parameter");
            return returnSuccessMessage(req, 200, "RECORDCREATED", res);
        })
    })
}

exports.update = async (req, res) => {
    let id = req.body.id ? req.body.id : "";
    if (!id || _.isEmpty('' + id)) return returnError(req, 500, "RECORDIDISREQUIRED", res);

    let errors = {};
    let err_ind = false;
    let deal_date1 = req.body.psddtvl1 ? req.body.psddtvl1 : "";
    let deal_date2 = req.body.psddtvl2 ? req.body.psddtvl2 : "";

    if (!deal_date1 || _.isEmpty('' + deal_date1)) {
        errors.psddtvl1 = "FIELDISREQUIRED";
        err_ind = true;
    } else {
        deal_date1 = new Date(deal_date1);
        if (_.isNaN(deal_date1.getTime())) {
            err_ind = true;
            errors.psddtvl1 = "INVALIDDATAVALUE";
        }
    }

    if (!deal_date2 || _.isEmpty('' + deal_date2)) {
        errors.psddtvl2 = "FIELDISREQUIRED";
        err_ind = true;
    } else {
        deal_date2 = new Date(deal_date2);
        if (_.isNaN(deal_date2.getTime())) {
            err_ind = true;
            errors.psddtvl2 = "INVALIDDATAVALUE";
        } else if (deal_date1.getTime() >= deal_date2.getTime()) {
            err_ind = true;
            errors.psddtvl2 = "INVALIDDATAVALUE";
        }
    }

    if (err_ind) return returnError(req, 400, errors, res);

    let deal_date_par = await psddtpar.findOne({
        where: {
            id: id
        }, raw: true
    });
    if (!deal_date_par) return returnError(req, 500, "NORECORDFOUND", res);
    else {
        if (isNaN(new Date(req.body.updatedAt)) || (new Date(deal_date_par.updatedAt).getTime() !== new Date(req.body.updatedAt).getTime())) return returnError(req, 500, "RECORDOUTOFSYNC", res)

        // Remove these so it wont update to mntlog
        delete deal_date_par.updatedAt;
        delete deal_date_par.createdAt;
        delete deal_date_par.crtuser;
        delete deal_date_par.mntuser;

        let option = {};
        if (deal_date_par.psddtvl1 != deal_date1) option.psddtvl1 = deal_date1;
        if (deal_date_par.psddtvl2 != deal_date2) option.psddtvl2 = deal_date2;

        await psddtpar.update(option,{where:{id:id}}).then(async () => {
            common.writeMntLog('psddtpar', deal_date_par, await psddtpar.findByPk(deal_date_par.id, { raw: true }), deal_date_par.psddtmnt + "-" + deal_date_par.psddtyer, 'C', req.user.psusrunm, "Deal Date Parameter");
            return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
        }).catch(err => {
            console.log("Error Updating Deal Date Parameter", err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
        })
    }
}

exports.delete = async (req, res) => {
    if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

    await psddtpar.findOne({
        where: {
            id: req.body.id
        }, raw: true
    }).then(found => {
        if (found) {
            psddtpar.destroy({
                where: { id: found.id }
            }).then(async () => {
                common.writeMntLog('psddtpar', null, null, found.psddtmnt + "-" + found.psddtyer, 'D', req.user.psusrunm, 'Deal Date Parameter');
                return returnSuccessMessage(req, 200, "RECORDDELETED", res);
            }).catch(err => {
                console.log(err);
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            });
        } else return returnError(req, 500, "NORECORDFOUND", res);
    });
}