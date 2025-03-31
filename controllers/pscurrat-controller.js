// Import
const db = require("../models");
const _ = require("lodash");
const fs = require("fs");

// Table File
const pscurrat = db.pscurrat;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');
const connection = require("../common/db");

// Constant
const genConfig = require("../constant/generalConfig");

// Input Validation
const validatePscurratInput = require('../validation/pscurrat-validation');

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
                { pscurcde: { [Op.eq]: req.query.search } },
                { pscurcde: { [Op.like]: '%' + req.query.search + '%' } }
            ]
        }
    }


    if (!_.isEmpty(req.query.pscursts)) {
        option.pscursts = req.query.pscursts;
    }



    const { count, rows } = await pscurrat.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        order: [['pscurcde', 'ASC']],
        raw: true,
        attributes: ['id', 'pscurcde', 'pscurrat', 'pscursts']
    });

    if (count > 0) {

        let newRows = [];
        for (var i = 0; i < rows.length; i++) {
            let obj = rows[i]

            let Ststype = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.pscursts);
            obj.pscurstsdsc = Ststype.prgedesc ? Ststype.prgedesc : '';

            let cde = await common.retrieveSpecificGenCodes(req, 'CURRCY', obj.pscurcde);
            obj.pscurcdedsc = cde.prgedesc ? cde.prgedesc : '';

            newRows.push(obj)
        }
        return returnSuccess(200, { total: count, data: newRows, extra: { file: 'pscurrat', key: ['id'] } }, res);
    }
    else return returnSuccess(200, { total: 0, data: [] }, res);

}

exports.findOne = async (req, res) => {
    const id = req.query.id;
    if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        pscurrat.findOne({
            where: {
                id: id
            }
            , raw: true
        }).then(async data => {
            if (data) {
                if (!_.isEmpty(data.pscursts)) {
                    let Ststype = await common.retrieveSpecificGenCodes(req, 'YESORNO', data.pscursts);
                    data.pscurstsdsc = Ststype.prgedesc ? Ststype.prgedesc : '';
                }
                if (!_.isEmpty(data.pscurcde)) {
                    let Ststype = await common.retrieveSpecificGenCodes(req, 'CURRCY', data.pscurcde);
                    data.pscurcdedsc = Ststype.prgedesc ? Ststype.prgedesc : '';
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
    const { errors, isValid } = validatePscurratInput(req.body, 'A');
    if (!isValid) return returnError(req, 400, errors, res);

    if (!_.isEmpty(req.body.pscursts)) {
        let description = await common.retrieveSpecificGenCodes(req, "YESORNO", req.body.pscursts);
        if (!description || _.isEmpty(description.prgedesc)) {
            return returnError(req, 400, { pscursts: "INVALIDDATAVALUE" }, res);
        }
    }

    if (!_.isEmpty(req.body.pscurcde)) {
        let description = await common.retrieveSpecificGenCodes(req, "CURRCY", req.body.pscurcde);
        if (!description || _.isEmpty(description.prgedesc)) {
            return returnError(req, 400, { pscurcde: "INVALIDDATAVALUE" }, res);
        }
    }

    await pscurrat.findOne({ where: { pscurcde: req.body.pscurcde }, raw: true }).then(async (item) => {
        if (item) {
            return returnError(req, 500, "RECORDISCREATED", res);
        } else {
            const new_bnrimg = {
                pscurcde: req.body.pscurcde,
                pscursts: "Y",
                pscurrat: req.body.pscurrat,

                crtuser: req.user.psusrunm,
                mntuser: req.user.psusrunm,
            }

            const t = await connection.sequelize.transaction();
            pscurrat.create(new_bnrimg, { transaction: t }).then(async data => {
                let created = data.get({ plain: true });




                await t.commit();
                common.writeMntLog('pscurrat', null, null, req.body.pscurrat, 'A', req.user.psusrunm, "Currency Parameter", req.body.pscurrat);
                return returnSuccessMessage(req, 200, "RECORDCREATED", res);
            }).catch(async err => {
                console.log("Create pscurrat Error: ", err);
                await t.rollback();
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            });

        }
    })


}

exports.update = async (req, res) => {
    const { errors, isValid } = validatePscurratInput(req.body, 'C');
    if (!isValid) return returnError(req, 400, errors, res);

    if (!_.isEmpty(req.body.pscursts)) {
        let description = await common.retrieveSpecificGenCodes(req, "YESORNO", req.body.pscursts);
        if (!description || _.isEmpty(description.prgedesc)) {
            return returnError(req, 400, { pscursts: "INVALIDDATAVALUE" }, res);
        }
    }

    if (!_.isEmpty(req.body.pscurcde)) {
        let description = await common.retrieveSpecificGenCodes(req, "CURRCY", req.body.pscurcde);
        if (!description || _.isEmpty(description.prgedesc)) {
            return returnError(req, 400, { pscurcde: "INVALIDDATAVALUE" }, res);
        }
    }

    await pscurrat.findOne({
        where: {
            pscurcde: req.body.pscurcde
        }, raw: true, attributes: { exclude: ['createdAt', 'updatedAt', 'crtuser', 'mntuser'] }
    }).then(async item => {
        if (item) {
            

            const t = await connection.sequelize.transaction();


            const new_bnrimg = {
                pscurrat: req.body.pscurrat,
                pscursts: req.body.pscursts?req.body.pscursts:"Y",
                mntuser: req.user.psusrunm,
            }


            pscurrat.update(new_bnrimg,
                {
                    where: {
                        id: item.id
                    }, returning: true, plain: true, transaction: t
                }).then(async () => {
                   
                    await t.commit();

                    common.writeMntLog('pscurrat', item, await pscurrat.findByPk(item.id, { raw: true }), req.body.pscurrat, 'C', req.user.psusrunm, "Currency Parameter",req.body.pscurrat);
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

    pscurrat.findOne({
        where: { id: id }, raw: true
    }).then(async item => {
        if (item) {
            const t = await connection.sequelize.transaction();
            await pscurrat.destroy({
                where: { id: item.id }, transaction: t
            }).catch(async err => {
                console.log("Delete Currency Parameter Error :", err);
                await t.rollback();
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            });

            
          

            await t.commit();
            common.writeMntLog('pscurrat', null, null, item.pscurrat, 'D', req.user.psusrunm, "Currency Parameter", item.pscurrat);
            return returnSuccessMessage(req, 200, 'RECORDDELETED', res);
        } else return returnError(req, 500, "NORECORDFOUND", res);
    }).catch(err => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    });
}

