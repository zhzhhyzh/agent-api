// Import
const db = require("../models");
const _ = require("lodash");

// Table File
const psprdpar = db.psprdpar;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');

// Input Validation
const validatePsprdpar = require('../validation/psprdpar-validation');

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
                { psprdcde: { [Op.eq]: req.query.search } },
                { psprdcde: { [Op.like]: '%' + req.query.search + '%' } },
                { psprddsc: { [Op.eq]: req.query.search } },
                { psprddsc: { [Op.like]: '%' + req.query.search + '%' } }
            ]
        }
    }



    const { count, rows } = await psprdpar.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        order: [['id', 'ASC']],
        raw: true,
        attributes: [['psprdcde', 'id'], 'psprdcde', 'psprddsc', 'psprdccr', 'psprdiss', 'psprddmg', 'psprdmin', 'psprdmul', 'psprdten', 'psprdpmd', 'psprdfsz', 'psprdoa1', 'psprdopc', 'psprdoct', 'psprdost', 'psprdocn', 'psprdotl', 'psprdoex', 'psprdoem', 'psprdows']
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];


        if (!_.isEmpty(obj.psprdccr)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'CURRCD', obj.psprdccr);
            obj.psprdccrdsc = gencode.prgedesc ? gencode.prgedesc : '';
        }

        if (!_.isEmpty(obj.psprdpmd)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'DEVTERM', obj.psprdpmd);
            obj.psprdpmddsc = gencode.prgedesc ? gencode.prgedesc : '';
        }

        if (!_.isEmpty(obj.psprdost)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'STATE', obj.psprdost);
            obj.psprdostdsc = gencode.prgedesc ? gencode.prgedesc : '';
        }

        if (!_.isEmpty(obj.psprdocn)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'COUNTRY', obj.psprdocn);
            obj.psprdocndsc = gencode.prgedesc ? gencode.prgedesc : '';
        }



        if (!_.isEmpty('' + obj.psprdmin)) {
            obj.psprdmin = await common.format_number(obj.psprdmin, false);
        }


        newRows.push(obj);
    }

    if (count > 0) return returnSuccess(200, { total: count, data: newRows, extra: { file: 'psprdpar', key: ['psprdcde'] } }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
}

exports.findOne = async (req, res) => {
    if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        psprdpar.findOne({
            where: {
                psprdcde: req.query.id
            }
            , raw: true
        }).then(async obj => {
            if (obj) {
                obj.id = obj.psprdcde;

                if (!_.isEmpty(obj.psprdccr)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'CURRCD', obj.psprdccr);
                    obj.psprdccrdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psprdpmd)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'DEVTERM', obj.psprdpmd);
                    obj.psprdpmddsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psprdost)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'STATE', obj.psprdost);
                    obj.psprdostdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psprdocn)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'COUNTRY', obj.psprdocn);
                    obj.psprdocndsc = gencode.prgedesc ? gencode.prgedesc : '';
                }


                if (!_.isEmpty(obj.psprddac)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'DAYCLOSE', obj.psprddac);
                    obj.psprddacdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psprdda2)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'DAYCLOSE', obj.psprdda2);
                    obj.psprdda2dsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                return returnSuccess(200, obj, res);
            } else return returnError(req, 500, "NORECORDFOUND", res);
        }).catch(err => {
            console.log(err);
            return returnError(req, 500, "UNEXPECTEDERROR", res);
        });
    }
}

exports.create = async (req, res) => {



    try {
        // //Validation
        const { errors, isValid } = validatePsprdpar(req.body, 'A');
        if (!isValid) return returnError(req, 400, errors, res);
        if (!_.isEmpty(req.body.psprdccr)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "CURRCD",
                req.body.psprdccr
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdccr: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psprdpmd)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "DEVTERM",
                req.body.psprdpmd
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdpmd: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.psprdost)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "STATE",
                req.body.psprdost
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdost: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psprdocn)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "COUNTRY",
                req.body.psprdocn
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdocn: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprddac)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "DAYCLOSE",
                req.body.psprddac
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprddac: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprdda2)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "DAYCLOSE",
                req.body.psprdda2
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdda2: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprddtp)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "CLDTYPE",
                req.body.psprddtp
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprddtp: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprdsdd)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "SUBMITDD",
                req.body.psprdsdd
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdsdd: "INVALIDDATAVALUE" }, res);
            }
        }

        psprdpar.findOne({
            where: {
                psprdcde: req.body.psprdcde
            }, raw: true
        }).then(async data => {
            if (data) return returnError(req, 400, {psprdcde:"RECORDEXISTS"}, res);

            const new_prd = {
                psprdcde: req.body.psprdcde,
                psprddsc: req.body.psprddsc,
                psprdccr: req.body.psprdccr,
                psprdiss: req.body.psprdiss,
                psprddmg: req.body.psprddmg,
                psprdmin: req.body.psprdmin,
                psprdmul: req.body.psprdmul || 0,
                psprdten: req.body.psprdten || 0,
                psprdpmd: req.body.psprdpmd,
                psprdfsz: req.body.psprdfsz || 0,
                psprdoa1: req.body.psprdoa1,
                psprdoa2: req.body.psprdoa2,
                psprdoa3: req.body.psprdoa3,
                psprdoa4: req.body.psprdoa4,
                psprdopc: req.body.psprdopc,
                psprdoct: req.body.psprdoct,
                psprdost: req.body.psprdost,
                psprdocn: req.body.psprdocn,
                psprdotl: req.body.psprdotl,
                psprdoex: req.body.psprdoex,
                psprdoem: req.body.psprdoem,
                psprdows: req.body.psprdows,
                psprdefd: new Date(),
                psprddac: req.body.psprddac,
                psprdda2: req.body.psprdda2,
                psprdsdd: req.body.psprdsdd,
                psprddtp: req.body.psprddtp,
                crtuser: req.user.psusrunm,
                mntuser: req.user.psusrunm,
            }

            psprdpar.create(new_prd).then(data => {
                let created = data.get({ plain: true });
                common.writeMntLog('psprdpar', null, null, created.psprdcde, 'A', req.user.psusrunm, "Product Parameter", created.psprdcde);
                return returnSuccessMessage(req, 200, "RECORDCREATED", res);
            })
        })
    } catch (err) {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    }
}

exports.update = async (req, res) => {

    try {
        if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

        // //Validation
        const { errors, isValid } = validatePsprdpar(req.body, 'C');
        if (!isValid) return returnError(req, 400, errors, res);
        if (!_.isEmpty(req.body.psprdccr)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "CURRCD",
                req.body.psprdccr
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdccr: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psprdpmd)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "DEVTERM",
                req.body.psprdpmd
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdpmd: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.psprdost)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "STATE",
                req.body.psprdost
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdost: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psprdocn)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "COUNTRY",
                req.body.psprdocn
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdocn: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprddac)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "DAYCLOSE",
                req.body.psprddac
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprddac: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprdda2)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "DAYCLOSE",
                req.body.psprdda2
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdda2: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprddtp)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "CLDTYPE",
                req.body.psprddtp
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprddtp: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psprdsdd)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "SUBMITDD",
                req.body.psprdsdd
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psprdsdd: "INVALIDDATAVALUE" }, res);
            }
        }
        await psprdpar.findOne({
            where: {
                psprdcde: req.body.id
            }
            , raw: true, attributes: { exclude: ['mntuser', 'createdAt'] }
        }).then(async found => {
            if (found) {
                if (isNaN(new Date(req.body.updatedAt)) || (new Date(found.updatedAt).getTime() !== new Date(req.body.updatedAt).getTime())) return returnError(req, 500, "RECORDOUTOFSYNC", res)

                const new_prd = {
                    // psprdcde: req.body.psprdcde,
                    psprddsc: req.body.psprddsc,
                    psprdccr: req.body.psprdccr,
                    psprdiss: req.body.psprdiss,
                    psprddmg: req.body.psprddmg,
                    psprdmin: req.body.psprdmin,
                    psprdmul: req.body.psprdmul,
                    psprdten: req.body.psprdten,
                    psprdpmd: req.body.psprdpmd,
                    psprdfsz: req.body.psprdfsz,
                    psprdoa1: req.body.psprdoa1,
                    psprdoa2: req.body.psprdoa2,
                    psprdoa3: req.body.psprdoa3,
                    psprdoa4: req.body.psprdoa4,
                    psprdopc: req.body.psprdopc,
                    psprdoct: req.body.psprdoct,
                    psprdost: req.body.psprdost,
                    psprdocn: req.body.psprdocn,
                    psprdotl: req.body.psprdotl,
                    psprdoex: req.body.psprdoex,
                    psprdoem: req.body.psprdoem,
                    psprdows: req.body.psprdows,
                    psprddac: req.body.psprddac,
                    psprdda2: req.body.psprdda2,
                    psprdsdd: req.body.psprdsdd,
                    psprddtp: req.body.psprddtp,
                    mntuser: req.user.psusrunm
                }

                psprdpar.update(new_prd,
                    {
                        where: {
                            id: found.id
                        }, returning: true, plain: true
                    }).then(async () => {
                        common.writeMntLog('psprdpar', found, await psprdpar.findByPk(found.id, { raw: true }), found.psprdcde, 'C', req.user.psusrunm, "Product Parameter", found.psprdcde);
                        return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
                    })
            } else return returnError(req, 500, "NORECORDFOUND", res);
        });
    } catch (err) {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    }
}

exports.delete = (req, res) => {

    try {
        if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

        psprdpar.findOne({
            where: {
                psprdcde: req.body.id
            }
            , raw: true
        }).then(found => {
            if (found) {
                psprdpar.destroy({
                    where: { id: found.id }
                }).then(() => {
                    common.writeMntLog('psprdpar', null, null, found.psprdcde, 'D', req.user.psusrunm, 'Product Parameter', found.psprdcdes);
                    return returnSuccessMessage(req, 200, "RECORDDELETED", res);
                }).catch(err => {
                    console.log(err);
                    return returnError(req, 500, "UNEXPECTEDERROR", res);
                });
            } else return returnError(req, 500, "NORECORDFOUND", res);
        });
    } catch (err) {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    }
}