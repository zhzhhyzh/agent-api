// Import
const db = require("../models");
const _ = require("lodash");

// Table File
const psdsgpar = db.psdsgpar;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');

// Input Validation
const validatePsdsgpar = require('../validation/psdsgpar-validation');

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
                { psdsgcde: { [Op.eq]: req.query.search } },
                { psdsgcde: { [Op.like]: '%' + req.query.search + '%' } },
                { psdsgdsc: { [Op.eq]: req.query.search } },
                { psdsgdsc: { [Op.like]: '%' + req.query.search + '%' } }
            ]
        }
    }



    const { count, rows } = await psdsgpar.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        order: [['id', 'ASC']],
        raw: true,
        attributes: [['psdsgcde', 'id'], 'psdsgcde', 'psdsgdsc', 'psdsgsqn', 'psdsgsts', 'psdsgstd','psdsgtue', 'psdsgvfq', 'psdsgvfv', 'psdsgagf']
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];


        if (!_.isEmpty(obj.psdsgsts)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.psdsgsts);
            obj.psdsgstsdsc = gencode.prgedesc ? gencode.prgedesc : '';
        }
        if (!_.isEmpty(obj.psdsgvfv)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'TERMS', obj.psdsgvfv);
            obj.psdsgvfvdsc = gencode.prgedesc ? gencode.prgedesc : '';
        }
        if (!_.isEmpty(obj.psdsgtue)) {
            let gencode = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.psdsgtue);
            obj.psdsgtuedsc = gencode.prgedesc ? gencode.prgedesc : '';
        }


        if (!_.isEmpty(obj.psdsgupr)) {

            let gencode = await psdsgpar.findOne({
                where: {
                    psdsgcde: obj.psdsgupr
                }, raw: true
            })
            obj.psdsguprdsc = gencode.psdsgdsc ? gencode.psdsgdsc : '';
        }

        if (!_.isEmpty(obj.psdsgmpr)) {
            let gencode = await psdsgpar.findOne({
                where: {
                    psdsgcde: obj.psdsgmpr
                }, raw: true
            })
            obj.psdsgmprdsc = gencode.psdsgdsc ? gencode.psdsgdsc : '';
        }



        if (!_.isEmpty('' + obj.psdsgstd)) {
            obj.psdsgstd = await common.formatDate(obj.psdsgstd, "/");
        }

        if (!_.isEmpty('' + obj.psdsgsqn)) {
            obj.psdsgsqn = await common.format_number(obj.psdsgsqn, true);
        }

        if (!_.isEmpty('' + obj.psdsgagf)) {
            obj.psdsgagf = await common.format_number(obj.psdsgagf, false);
        }


        newRows.push(obj);
    }

    if (count > 0) return returnSuccess(200, { total: count, data: newRows, extra: { file: 'psdsgpar', key: ['psdsgcde'] } }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
}

exports.findOne = async (req, res) => {
    if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        psdsgpar.findOne({
            where: {
                psdsgcde: req.query.id
            }
            , raw: true
        }).then(async obj => {
            if (obj) {
                obj.id = obj.psdsgcde;

                if (!_.isEmpty(obj.psdsgsts)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.psdsgsts);
                    obj.psdsgstsdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psdsgaft)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'FEETYPE', obj.psdsgaft);
                    obj.psdsgaftdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psdsgust)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'TERMS', obj.psdsgust);
                    obj.psdsgustdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }


                if (!_.isEmpty(obj.psdsgvfv)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'TERMS', obj.psdsgvfv);
                    obj.psdsgvfvdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psdsgtue)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.psdsgtue);
                    obj.psdsgtuedsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psdsgupr)) {

                    let gencode = await psdsgpar.findOne({
                        where: {
                            psdsgcde: obj.psdsgupr
                        }, raw: true
                    })
                    obj.psdsguprdsc = gencode.psdsgdsc ? gencode.psdsgdsc : '';
                }

                if (!_.isEmpty(obj.psdsgmpr)) {
                    let gencode = await psdsgpar.findOne({
                        where: {
                            psdsgcde: obj.psdsgmpr
                        }, raw: true
                    })
                    obj.psdsgmprdsc = gencode.psdsgdsc ? gencode.psdsgdsc : '';
                }

                if (!_.isEmpty(obj.psdsgudt)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'TERMS', obj.psdsgudt);
                    obj.psdsgudtdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.psdsgupt)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'TERMS', obj.psdsgupt);
                    obj.psdsguptdsc = gencode.prgedesc ? gencode.prgedesc : '';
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
        const { errors, isValid } = validatePsdsgpar(req.body, 'A');
        if (!isValid) return returnError(req, 400, errors, res);
        if (!_.isEmpty(req.body.psdsgsts)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "YESORNO",
                req.body.psdsgsts
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgsts: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgvfv)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgvfv
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgvfv: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgtue)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "YESORNO",
                req.body.psdsgtue
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgtue: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgupr)) {

            let description = await psdsgpar.findOne({
                where: {
                    psdsgcde: req.body.psdsgupr
                }, raw: true
            })
            if (!description || _.isEmpty(description.psdsgdsc)) {
                return returnError(req, 400, { psdsgupr: "INVALIDDATAVALUE" }, res)
            }
        }

        if (!_.isEmpty(req.body.psdsgmpr)) {

            let description = await psdsgpar.findOne({
                where: {
                    psdsgcde: req.body.psdsgmpr
                }, raw: true
            })
            if (!description || _.isEmpty(description.psdsgdsc)) {
                return returnError(req, 400, { psdsgmpr: "INVALIDDATAVALUE" }, res)
            }
        }



        if (!_.isEmpty(req.body.psdsgaft)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "FEETYPE",
                req.body.psdsgaft
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgaft: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.psdsgust)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgust
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgust: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psdsgudt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgudt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgudt: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgupt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgupt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgupt: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgsst)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgsst
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgsst: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psdsgnst)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgnst
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgnst: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgmmt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgmmt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgmmt: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psdsgmnt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgmnt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgmnt: "INVALIDDATAVALUE" }, res);
            }
        }



        // if (!isEmpty("" + req.body.psdsgsqn)) {
        //     let max = await psdsgpar.findOne({
        //         order: [['psdsgsqn', 'DESC']]
        //     })

        //     if (req.body.psdsgsqn > max + 1) {
        //         return returnError(req, 400, { psdsgsqn: "Error Out Of Bound" }, res)
        //     }
        // }




        psdsgpar.findOne({
            where: {
                psdsgcde: req.body.psdsgcde
            }, raw: true
        }).then(async data => {
            if (data) return returnError(req, 400, {psdsgcde: "RECORDEXISTS"}, res);
            let sequenceFind = await psdsgpar.findAll({
                where: {
                    psdsgsqn: {
                        [Op.gte]: req.body.psdsgsqn
                    }
                }, raw: true, order: [['psdsgsqn', 'ASC']]
            });

            const new_prd = {
                psdsgcde: req.body.psdsgcde,
                psdsgsqn: req.body.psdsgsqn || 1,
                psdsgdsc: req.body.psdsgdsc,
                psdsgsts: req.body.psdsgsts,
                psdsgstd: new Date(),
                psdsgvfq: req.body.psdsgvfq,
                psdsgvfv: req.body.psdsgvfv,
                psdsgtue: req.body.psdsgtue,
                psdsglds: req.body.psdsglds,
                psdsgagf: req.body.psdsgagf,
                psdsgaft: req.body.psdsgaft,
                psdsgmts: req.body.psdsgmts,

                //Uplevel
                psdsgugs: req.body.psdsgugs,
                psdsgups: req.body.psdsgups,
                psdsgusd: req.body.psdsgusd,
                psdsgust: req.body.psdsgust,
                psdsgunr: req.body.psdsgunr,
                psdsguss: req.body.psdsguss,
                psdsgudr: req.body.psdsgudr,
                psdsgudt: req.body.psdsgudt,
                psdsgupn: req.body.psdsgupn,
                psdsgupr: req.body.psdsgupr,
                psdsgupd: req.body.psdsgupd,
                psdsgupt: req.body.psdsgupt,
                psdsgsst: req.body.psdsgsst,
                psdsgnst: req.body.psdsgnst,

                //Maintain
                psdsgmgs: req.body.psdsgmgs,
                psdsgmps: req.body.psdsgmps,
                psdsgmsd: req.body.psdsgmsd,
                psdsgmst: req.body.psdsgmst,
                psdsgmnr: req.body.psdsgmnr,
                psdsgmss: req.body.psdsgmss,
                psdsgmdr: req.body.psdsgmdr,
                psdsgmdt: req.body.psdsgmdt,
                psdsgmpn: req.body.psdsgmpn,
                psdsgmpr: req.body.psdsgmpr,
                psdsgmpd: req.body.psdsgmpd,
                psdsgmpt: req.body.psdsgmpt,
                psdsgmmt: req.body.psdsgmmt,
                psdsgmnt: req.body.psdsgmnt,

                crtuser: req.user.psusrunm,
                mntuser: req.user.psusrunm,
            }

            psdsgpar.create(new_prd).then(async data => {
                let created = data.get({ plain: true });
                let count = req.body.psdsgsqn;
                if (sequenceFind && !_.isEmpty(sequenceFind)) {
                    for (let i = 0; i < sequenceFind.length; i++) {
                        count += 1;
                        const updsqn = {
                            psdsgsqn: count
                        }
                        await psdsgpar.update(updsqn,
                            {
                                where: {
                                    id: sequenceFind[i].id
                                }, returning: true, plain: true
                            })
                    }
                }

                common.writeMntLog('psdsgpar', null, null, created.psdsgcde, 'A', req.user.psusrunm, "Designation Agent Parameters", created.psdsgcde);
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
        const { errors, isValid } = validatePsdsgpar(req.body, 'C');
        if (!isValid) return returnError(req, 400, errors, res);
        if (!_.isEmpty(req.body.psdsgsts)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "YESORNO",
                req.body.psdsgsts
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgsts: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.psdsgtue)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "YESORNO",
                req.body.psdsgtue
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgtue: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psdsgaft)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "FEETYPE",
                req.body.psdsgaft
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgaft: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.psdsgust)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgust
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgust: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgvfv)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgvfv
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgvfv: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgupr)) {

            let description = await psdsgpar.findOne({
                where: {
                    psdsgcde: req.body.psdsgupr
                }, raw: true
            })
            if (!description || _.isEmpty(description.psdsgdsc)) {
                return returnError(req, 400, { psdsgupr: "INVALIDDATAVALUE" }, res)
            }
        }

        if (!_.isEmpty(req.body.psdsgmpr)) {

            let description = await psdsgpar.findOne({
                where: {
                    psdsgcde: req.body.psdsgmpr
                }, raw: true
            })
            if (!description || _.isEmpty(description.psdsgdsc)) {
                return returnError(req, 400, { psdsgmpr: "INVALIDDATAVALUE" }, res)
            }
        }


        if (!_.isEmpty(req.body.psdsgudt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgudt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgudt: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgupt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "TERMS",
                req.body.psdsgupt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgupt: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgsst)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgsst
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgsst: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psdsgnst)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgnst
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgnst: "INVALIDDATAVALUE" }, res);
            }
        }

        if (!_.isEmpty(req.body.psdsgmmt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgmmt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgmmt: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.psdsgmnt)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.psdsgmnt
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { psdsgmnt: "INVALIDDATAVALUE" }, res);
            }
        }
        await psdsgpar.findOne({
            where: {
                psdsgcde: req.body.id
            }
            , raw: true, attributes: { exclude: ['mntuser', 'createdAt'] }
        }).then(async found => {
            if (found) {
                if (isNaN(new Date(req.body.updatedAt)) || (new Date(found.updatedAt).getTime() !== new Date(req.body.updatedAt).getTime())) return returnError(req, 500, "RECORDOUTOFSYNC", res)

                const new_prd = {
                    psdsgsqn: req.body.psdsgsqn,
                    psdsgdsc: req.body.psdsgdsc,
                    psdsglds: req.body.psdsglds,
                    psdsgsts: req.body.psdsgsts,
                    psdsgstd: new Date(),
                    psdsgvfq: req.body.psdsgvfq,
                    psdsgvfv: req.body.psdsgvfv,
                    psdsgagf: req.body.psdsgagf,
                    psdsgaft: req.body.psdsgaft,
                    psdsgmts: req.body.psdsgmts,
psdsgtue: req.body.psdsgtue,
                    //Uplevels
                    psdsgugs: req.body.psdsgugs,
                    psdsgups: req.body.psdsgups,
                    psdsgusd: req.body.psdsgusd,
                    psdsgust: req.body.psdsgust,
                    psdsgunr: req.body.psdsgunr,
                    psdsguss: req.body.psdsguss,
                    psdsgudr: req.body.psdsgudr,
                    psdsgudt: req.body.psdsgudt,
                    psdsgupn: req.body.psdsgupn,
                    psdsgupr: req.body.psdsgupr,
                    psdsgupd: req.body.psdsgupd,
                    psdsgupt: req.body.psdsgupt,
                    psdsgsst: req.body.psdsgsst,
                    psdsgnst: req.body.psdsgnst,

                    //Maintain
                    psdsgmgs: req.body.psdsgmgs,
                    psdsgmps: req.body.psdsgmps,
                    psdsgmsd: req.body.psdsgmsd,
                    psdsgmst: req.body.psdsgmst,
                    psdsgmnr: req.body.psdsgmnr,
                    psdsgmss: req.body.psdsgmss,
                    psdsgmdr: req.body.psdsgmdr,
                    psdsgmdt: req.body.psdsgmdt,
                    psdsgmpn: req.body.psdsgmpn,
                    psdsgmpr: req.body.psdsgmpr,
                    psdsgmpd: req.body.psdsgmpd,
                    psdsgmpt: req.body.psdsgmpt,
                    psdsgmmt: req.body.psdsgmmt,
                    psdsgmnt: req.body.psdsgmnt,
                    mntuser: req.user.psusrunm,
                }
                //Fill Up
                if (req.body.psdsgsqn != found.psdsgsqn) {
                    let sequenceFind = await psdsgpar.findAll({
                        where: {
                            psdsgsqn: {
                                [Op.gt]: found.psdsgsqn
                            }
                        }, raw: true, order: [['psdsgsqn', 'ASC']]
                    });
                    let count = found.psdsgsqn;
                    if (sequenceFind && !_.isEmpty(sequenceFind)) {
                        for (let i = 0; i < sequenceFind.length; i++) {
                            const updsqn = {
                                psdsgsqn: count
                            }
                            count += 1;

                            await psdsgpar.update(updsqn,
                                {
                                    where: {
                                        id: sequenceFind[i].id
                                    }, returning: true, plain: true
                                })
                        }
                    }

                    //MakeRoom

                    let sequenceFind2 = await psdsgpar.findAll({
                        where: {
                            psdsgsqn: {
                                [Op.gte]: req.body.psdsgsqn
                            }
                        }, raw: true, order: [['psdsgsqn', 'ASC']]
                    });
                    let count2 = req.body.psdsgsqn;
                    if (sequenceFind2 && !_.isEmpty(sequenceFind2)) {
                        for (let i = 0; i < sequenceFind2.length; i++) {
                            count2 += 1;
                            const updsqn = {
                                psdsgsqn: count2
                            }
                            await psdsgpar.update(updsqn,
                                {
                                    where: {
                                        id: sequenceFind2[i].id
                                    }, returning: true, plain: true
                                })
                        }
                    }
                }
                psdsgpar.update(new_prd,
                    {
                        where: {
                            id: found.id
                        }, returning: true, plain: true
                    }).then(async () => {

                        common.writeMntLog('psdsgpar', found, await psdsgpar.findByPk(found.id, { raw: true }), found.psdsgcde, 'C', req.user.psusrunm, "Designation Agent Parameters", found.psdsgcde);
                        return returnSuccessMessage(req, 200, "RECORDUPDATED", res);
                    })
            } else return returnError(req, 500, "NORECORDFOUND", res);
        });
    } catch (err) {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    }
}

exports.delete = async (req, res) => {

    try {
        if (!req.body.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);

        await psdsgpar.findOne({
            where: {
                psdsgcde: req.body.id
            }
            , raw: true
        }).then(found => {
            if (found) {
                psdsgpar.destroy({
                    where: { id: found.id }
                }).then(async () => {
                    let sequenceFind = await psdsgpar.findAll({
                        where: {
                            psdsgsqn: {
                                [Op.gt]: found.psdsgsqn
                            }
                        }, raw: true, order: [['psdsgsqn', 'ASC']]
                    });
                    let count = found.psdsgsqn;
                    if (sequenceFind && !_.isEmpty(sequenceFind)) {
                        for (let i = 0; i < sequenceFind.length; i++) {
                            const updsqn = {
                                psdsgsqn: count
                            }
                            count += 1;

                            await psdsgpar.update(updsqn,
                                {
                                    where: {
                                        id: sequenceFind[i].id
                                    }, returning: true, plain: true
                                })
                        }
                    }
                    common.writeMntLog('psdsgpar', null, null, found.psdsgcde, 'D', req.user.psusrunm, 'Designation Agent Parameters', found.psdsgcdes);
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