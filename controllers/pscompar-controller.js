// Import
const db = require("../models");
const _ = require("lodash");
const fs = require("fs");

// Table File
const pscompar = db.pscompar;
const psmbrprf = db.psmbrprf;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');
const mcommon = require('../common/member_common');
const connection = require("../common/db");
const { v4: uuidv4 } = require("uuid");

// Constant
const genConfig = require("../constant/generalConfig");

// Input Validation
const validatePscomparInput = require('../validation/pscompar-validation');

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
                { pscomcde: { [Op.eq]: req.query.search } },
                { pscomcde: { [Op.like]: '%' + req.query.search + '%' } },
                { pscomnme: { [Op.eq]: req.query.search } },
                { pscomnme: { [Op.like]: '%' + req.query.search + '%' } }
            ]
        }
    }


    if (!_.isEmpty(req.query.pscomsts)) {
        option.pscomsts = req.query.pscomsts;
    }



    const { count, rows } = await pscompar.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        order: [['pscomcde', 'ASC']],
        raw: true,
        attributes: ['id', 'pscomuid', 'pscomcde', 'pscompre', 'pscomnme', 'pscomspv', 'pscomsts']
    });

    if (count > 0) {

        let newRows = [];
        for (var i = 0; i < rows.length; i++) {
            let obj = rows[i]

            let Ststype = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.pscomsts);
            obj.pscomstsdsc = Ststype.prgedesc ? Ststype.prgedesc : '';

            let spv = await psmbrprf.findOne({ where: { psmbruid: obj.pscomspv }, raw: true, attributes: ["psmbruid", "psmbrcom", "psmbrtyp"] })
            obj.pscomspvdsc = await mcommon.get_member_tag(spv)
            let name = await mcommon.get_display_name(obj.pscomspv)
            obj.pscomspvdsc = obj.pscomspvdsc + " " + name

            newRows.push(obj)

        }
        return returnSuccess(200, { total: count, data: newRows, extra: { file: 'pscompar', key: ['id'] } }, res);
    }
    else return returnSuccess(200, { total: 0, data: [] }, res);

}

exports.findOne = async (req, res) => {
    const id = req.query.id;
    if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        pscompar.findOne({
            where: {
                id: id
            }
            , raw: true
        }).then(async data => {
            if (data) {
                if (!_.isEmpty(data.pscomsts)) {
                    let Ststype = await common.retrieveSpecificGenCodes(req, 'YESORNO', data.pscomsts);
                    data.pscomstsdsc = Ststype.prgedesc ? Ststype.prgedesc : '';
                }
                if (!_.isEmpty(data.pscomspv)) {
                    let spv = await psmbrprf.findOne({ where: { psmbruid: data.pscomspv }, raw: true, attributes: ["psmbruid", "psmbrcom", "psmbrtyp"] })
                    data.pscomspvdsc = await mcommon.get_member_tag(spv)

                }
                return returnSuccess(200, data, res);
            } else return returnError(req, 500, "NORECORDFOUND", res);
        }).catch(err => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
        });
    }

}

exports.create = async (req, res) => {
    const { errors, isValid } = validatePscomparInput(req.body, 'A');
    if (!isValid) return returnError(req, 400, errors, res);

    if (!_.isEmpty(req.body.pscomsts)) {
        let description = await common.retrieveSpecificGenCodes(req, "YESORNO", req.body.pscomsts);
        if (!description || _.isEmpty(description.prgedesc)) {
            return returnError(req, 400, { pscomsts: "INVALIDDATAVALUE" }, res);
        }
    }

    if (!_.isEmpty(req.body.pscomspv)) {
        let dsc = await psmbrprf.findOne({ where: { psmbruid: req.body.pscomspv }, raw: true })

        if (!dsc || _.isEmpty(dsc.psmbrnme)) {
            return returnError(req, 400, { pscomspv: "INVALIDDATAVALUE" }, res);
        }
    }





    await pscompar.findOne({ where: { pscomcde: req.body.pscomcde }, raw: true }).then(async (item) => {
        if (item) {
            return returnError(req, 500, "RECORDISCREATED", res);
        } else {
            const new_bnrimg = {
                pscomuid: uuidv4(),
                pscomsts: "Y",
                pscomcde: req.body.pscomcde,
                pscomnme: req.body.pscomnme,
                pscomspv: req.body.pscomspv,
                pscompre: req.body.pscompre,

                crtuser: req.user.psusrunm,
                mntuser: req.user.psusrunm,
            }

            const t = await connection.sequelize.transaction();
            pscompar.create(new_bnrimg, { transaction: t }).then(async data => {
                let created = data.get({ plain: true });




                await t.commit();
                common.writeMntLog('pscompar', null, null, req.body.pscomcde, 'A', req.user.psusrunm, "Company Parameter", req.body.pscomcde);
                return returnSuccessMessage(req, 200, "RECORDCREATED", res);
            }).catch(async err => {
                console.log("Create pscompar Error: ", err);
                await t.rollback();
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            });

        }
    })


}

exports.update = async (req, res) => {
    const { errors, isValid } = validatePscomparInput(req.body, 'C');
    if (!isValid) return returnError(req, 400, errors, res);

    if (!_.isEmpty(req.body.pscomsts)) {
        let description = await common.retrieveSpecificGenCodes(req, "YESORNO", req.body.pscomsts);
        if (!description || _.isEmpty(description.prgedesc)) {
            return returnError(req, 400, { pscomsts: "INVALIDDATAVALUE" }, res);
        }
    }

    if (!_.isEmpty(req.body.pscomspv)) {
        let dsc = await psmbrprf.findOne({ where: { psmbruid: req.body.pscomspv }, raw: true })

        if (!dsc || _.isEmpty(dsc.psmbrnme)) {
            return returnError(req, 400, { pscomspv: "INVALIDDATAVALUE" }, res);
        }
    }

    await pscompar.findOne({
        where: {
            pscomuid: req.body.id
        }, raw: true, attributes: { exclude: ['createdAt', 'updatedAt', 'crtuser', 'mntuser'] }
    }).then(async item => {
        if (item) {


            const t = await connection.sequelize.transaction();


            const new_bnrimg = {
                pscomsts: req.body.pscomsts ? req.body.pscomsts : "Y",
                // pscomcde: req.body.pscomcde,
                pscomnme: req.body.pscomnme,
                pscomspv: req.body.pscomspv,
                pscompre: req.body.pscompre,
                mntuser: req.user.psusrunm,
            }


            pscompar.update(new_bnrimg,
                {
                    where: {
                        id: item.id
                    }, returning: true, plain: true, transaction: t
                }).then(async () => {

                    await t.commit();

                    common.writeMntLog('pscompar', item, await pscompar.findByPk(item.id, { raw: true }), req.body.pscomcde, 'C', req.user.psusrunm, "Company Parameter", req.body.pscomcde);
                    return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
                })
        } else return returnError(req, 500, "NORECORDFOUND", res);
    }).catch(err => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    });

}

exports.delete = (req, res) => {
    if (!req.body.id) return returnError(req, 400, { id: "RECORDIDISREQUIRED" }, res);

    const id = req.body.id;

    pscompar.findOne({
        where: { id: id }, raw: true
    }).then(async item => {
        if (item) {
            const t = await connection.sequelize.transaction();
            await pscompar.destroy({
                where: { id: item.id }, transaction: t
            }).catch(async err => {
                console.log("Delete Company Parameter Error :", err);
                await t.rollback();
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            });




            await t.commit();
            common.writeMntLog('pscompar', null, null, item.pscomcde, 'D', req.user.psusrunm, "Company Parameter", item.pscomcde);
            return returnSuccessMessage(req, 200, 'RECORDDELETED', res);
        } else return returnError(req, 500, "NORECORDFOUND", res);
    }).catch(err => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
}

