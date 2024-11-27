// Import
const db = require("../models");
const _ = require("lodash");

// Table File
const psprdcom = db.psprdcom;
const psdsgpar = db.psdsgpar;

// Common Function
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');

// Input Validation
const validatePsprdCom = require('../validation/psprdcom-validation');
const { pscomdsg } = require("../constant/fieldNames");

exports.list = async (req, res) => {
    try {
        let limit = 10;
        if (req.query.limit) limit = req.query.limit;

        let from = 0;
        if (!req.query.page) from = 0;
        else from = parseInt(req.query.page) * parseInt(limit);

        if (!req.query.search) return returnError(req, 500, { search: "FIELDISREQUIRED" }, res);
        let option = {};
        if (req.query.search && !_.isEmpty(req.query.search)) {
            option = {
                [Op.or]: [
                    { psprdcde: { [Op.eq]: req.query.search } },
                    // { psprdcde: { [Op.like]: '%' + req.query.search + '%' } },

                ]
            }
        }



        const { count, rows } = await psprdcom.findAndCountAll({
            limit: parseInt(limit),
            offset: from,
            where: option,
            order: [['pscomdsg', 'ASC'], ['pscomstp', 'ASC']],
            raw: true,
            attributes: ['id', 'psprdcde', 'pscomdsg', 'pscomstp', 'pscomfyr', 'pscomsyr', 'pscomtyr', 'pscomofy','pscomosy','pscomoty', 'pscomefd', 'pscomsts', 'pscomstd']
        });

        let newRows = [];
        for (var i = 0; i < rows.length; i++) {
            let obj = rows[i];


            if (!_.isEmpty(obj.pscomstp)) {
                let gencode = await common.retrieveSpecificGenCodes(req, 'SALETYPE', obj.pscomstp);
                obj.pscomstpdsc = gencode.prgedesc ? gencode.prgedesc : '';
            }

            if (!_.isEmpty(obj.pscomdsg)) {
                let gencode = await psdsgpar.findOne({ where: { psdsgcde: obj.pscomdsg }, raw: true });
                obj.pscomdsgdsc = gencode.psdsgdsc ? gencode.psdsgdsc : '';
            }

            if (!_.isEmpty(obj.pscomsts)) {
                let gencode = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.pscomsts);
                obj.pscomstsdsc = gencode.prgedesc ? gencode.prgedesc : '';
            }



            if (!_.isEmpty('' + obj.pscomstd)) {
                obj.pscomstd = await common.formatDate(obj.pscomstd, "/");
            }

            if (!_.isEmpty('' + obj.pscomefd)) {
                obj.pscomefd = await common.formatDate(obj.pscomefd, "/");
            }

            if (!_.isEmpty('' + obj.pscomfyr)) {
                obj.pscomfyr = await format_number(obj.pscomfyr, false);
            }

            if (!_.isEmpty('' + obj.pscomsyr)) {
                obj.pscomsyr = await format_number(obj.pscomsyr, false);
            }

            if (!_.isEmpty('' + obj.pscomtyr)) {
                obj.pscomtyr = await format_number(obj.pscomtyr, false);
            }

            if (!_.isEmpty('' + obj.pscomofy)) {
                obj.pscomofy = await format_number(obj.pscomofy, false);
            }

            if (!_.isEmpty('' + obj.pscomosy)) {
                obj.pscomosy = await format_number(obj.pscomosy, false);
            }

            if (!_.isEmpty('' + obj.pscomoty)) {
                obj.pscomoty = await format_number(obj.pscomoty, false);
            }


            newRows.push(obj);
        }

        if (count > 0) return returnSuccess(200, { total: count, data: newRows, extra: { file: 'psprdcom', key: ['id'] } }, res);
        else return returnSuccess(200, { total: 0, data: [] }, res);


    } catch (err) {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    }

}

exports.findOne = async (req, res) => {
    if (!req.query.id) return returnError(req, 500, "RECORDIDISREQUIRED", res);
    else {
        psprdcom.findOne({
            where: {
                id: req.query.id
            }
            , raw: true
        }).then(async obj => {
            if (obj) {


                if (!_.isEmpty(obj.pscomstp)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'SALETYPE', obj.pscomstp);
                    obj.pscomstpdsc = gencode.prgedesc ? gencode.prgedesc : '';
                }

                if (!_.isEmpty(obj.pscomdsg)) {
                    let gencode = await psdsgpar.findOne({ where: { psdsgcde: obj.pscomdsg }, raw: true });
                    obj.pscomdsgdsc = gencode.psdsgdsc ? gencode.psdsgdsc : '';
                }

                if (!_.isEmpty(obj.pscomsts)) {
                    let gencode = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.pscomsts);
                    obj.pscomstsdsc = gencode.prgedesc ? gencode.prgedesc : '';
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
        const { errors, isValid } = validatePsprdCom(req.body, 'A');
        if (!isValid) return returnError(req, 400, errors, res);
        if (!_.isEmpty(req.body.pscomstp)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.pscomstp
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { pscomstp: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.pscomdsg)) {
            const description = await psdsgpar.findOne({
                where: {
                    psdsgcde: req.body.pscomdsg
                },
                raw: true
            });

            if (!description || _.isEmpty(description.psdsgdsc)) {
                return returnError(req, 400, { pscomdsg: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.pscomsts)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "YESORNO",
                req.body.pscomsts
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { pscomsts: "INVALIDDATAVALUE" }, res);
            }
        }

        await psprdcom.findOne({
            where: {
                psprdcde: req.body.psprdcde,
                pscomstp: req.body.pscomstp,
                pscomdsg: req.body.pscomdsg,
            }, raw: true
        }).then(async data => {
            if (data) return returnError(req, 400,[{psprdcde:  "RECORDEXISTS"}, {pscomstp:  "RECORDEXISTS"},{pscomdsg: "RECORDEXISTS"}], res);

            const new_prd = {
                psprdcde: req.body.psprdcde,
                pscomstp: req.body.pscomstp || "N",
                pscomdsg: req.body.pscomdsg,
                pscomfyr: req.body.pscomfyr,
                pscomsyr: req.body.pscomsyr,
                pscomtyr: req.body.pscomtyr,
                pscomofy: req.body.pscomofy,
                pscomosy: req.body.pscomosy,
                pscomoty: req.body.pscomoty,
                pscomefd: req.body.pscomefd || new Date(),
                pscomsts: req.body.pscomsts || "Y",
                pscomstd: new Date(),
                crtuser: req.user.psusrunm,
                mntuser: req.user.psusrunm,
            }

            psprdcom.create(new_prd).then(data => {
                let created = data.get({ plain: true });
                common.writeMntLog('psprdcom', null, null, `${created.psprdcde}`, 'A', req.user.psusrunm, "Product Commission Parameter", `${created.psprdcde}`);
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
        const { errors, isValid } = validatePsprdCom(req.body, 'C');
        if (!isValid) return returnError(req, 400, errors, res);
        if (!_.isEmpty(req.body.pscomstp)) {

            let description = await common.retrieveSpecificGenCodes(
                req,
                "SALETYPE",
                req.body.pscomstp
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { pscomstp: "INVALIDDATAVALUE" }, res);
            }
        }


        if (!_.isEmpty(req.body.pscomdsg)) {
            let description = await psdsgpar.findOne({
                where: {
                    psdsgcde: req.body.pscomdsg
                }, raw: true
            })

            if (!description || _.isEmpty(description.psdsgdsc)) {
                return returnError(req, 400, { pscomdsg: "INVALIDDATAVALUE" }, res);
            }
        }
        if (!_.isEmpty(req.body.pscomsts)) {
            let description = await common.retrieveSpecificGenCodes(
                req,
                "YESORNO",
                req.body.pscomsts
            );

            if (!description || _.isEmpty(description.prgedesc)) {
                return returnError(req, 400, { pscomsts: "INVALIDDATAVALUE" }, res);
            }
        }



        await psprdcom.findOne({
            where: {
                id: req.body.id
            }
            , raw: true, attributes: { exclude: ['mntuser', 'createdAt'] }
        }).then(async found => {
            if (found) {
                if (isNaN(new Date(req.body.updatedAt)) || (new Date(found.updatedAt).getTime() !== new Date(req.body.updatedAt).getTime())) return returnError(req, 500, "RECORDOUTOFSYNC", res)

                const new_prd = {
                    // psprdcde: req.body.psprdcde,
                    // pscomstp: req.body.pscomstp,
                    // pscomdsg: req.body.pscomdsg,
                    pscomfyr: req.body.pscomfyr,
                    pscomsyr: req.body.pscomsyr,
                    pscomtyr: req.body.pscomtyr,
                    pscomofy: req.body.pscomofy,
                    pscomosy: req.body.pscomosy,
                    pscomoty: req.body.pscomoty,
                    pscomefd: req.body.pscomefd,
                    pscomsts: req.body.pscomsts,
                    pscomstd: new Date(),
                    mntuser: req.user.psusrunm,
                }

                psprdcom.update(new_prd,
                    {
                        where: {
                            id: found.id
                        }, returning: true, plain: true
                    }).then(async () => {
                        common.writeMntLog('psprdcom', found, await psprdcom.findByPk(found.id, { raw: true }), `${found.psprdcde}`, 'C', req.user.psusrunm, "Product Commission Parameter", `${found.psprdcde}`);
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

        psprdcom.findOne({
            where: {
                id: req.body.id
            }
            , raw: true
        }).then(found => {
            if (found) {
                psprdcom.destroy({
                    where: { id: found.id }
                }).then(() => {
                    common.writeMntLog('psprdcom', null, null, `${found.psprdcde}`, 'D', req.user.psusrunm, 'Product Commission Parameter', `${found.psprdcde}`);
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



async function format_number(num, noDecimal = false) {
    return new Promise((resolve, reject) => {
        try {
            if (noDecimal) {
                num = parseFloat(num);
            } else {
                num = parseFloat(num).toFixed(5);
            }

            var parts = num.toString().split(".");
            const numberPart = parts[0];
            const decimalPart = parts[1];
            const thousands = /\B(?=(\d{3})+(?!\d))/g;
            return resolve(
                numberPart.replace(thousands, ",") +
                (decimalPart ? "." + decimalPart : "")
            );
        } catch (err) {
            console.log("Format Number Error", err);
            return resolve("");
        }
    });
}