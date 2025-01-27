const cron = require("node-cron");
const exec = require('child_process').exec;
const _ = require("lodash");
const moment = require("moment");
const { v4: uuidv4 } = require('uuid');

const db = require("../models");
const Op = db.Sequelize.Op;
const psmbrprf = db.psmbrprf;
const pssysjob = db.pssysjob;
const psconmas = db.psconmas;
const psconcmb = db.psconcmb;

// Common
const common = require("../common/common");
const general = require("../common/general");
const contract_common = require("../common/contract_common");

async function issue_full_commission() {
    cron.schedule('0 1 1 * *', async function () {
        console.log("Issue Full Commission -- Start");
        let reference = uuidv4();
        pssysjob.create({
            psjobref: reference,
            psjobcde: "ISSFCOMM",
            psjobsts: "PEN",
            psjobmsg: "",
            psjobstd: start,
            psjobend: new Date()
        });

        try {
            let processing_date = new Date();
            processing_date.setDate(processing_date.getDate() - 1);
            processing_date.setHours(23, 59, 59, 999);

            let processing_start_date = new Date(processing_date);
            processing_start_date.setDate(1);
            processing_start_date.setHours(0, 0, 0, 0);

            // Check Contract to Issue NEW commission (As in first payment or one off payment)
            let contracts = await psconmas.findAll({
                where: {
                    pscomtrn: {
                        [Op.and]: [
                            { [Op.gte]: processing_start_date },
                            { [Op.lte]: processing_date }
                        ]
                    },
                    psconsts: 'R'
                }, raw: true
            });

            for (var i = 0; i < contracts.length; i++) {
                await contract_common.calculate_commission(contracts[i], 1, processing_date);
            }

            console.log("Issue Full Commission -- End");

            await pssysjob.update({
                psjobsts: "CMP",
                psjobend: new Date()
            }, {
                where: {
                    psjobref: reference
                }
            });
        } catch (err) {
            console.log("Issue Full Commission Error ", err);
            await pssysjob.update({
                psjobsts: "ERR",
                psjobend: new Date(),
                psjobmsg: err && err.message ? JSON.stringify(err.message) : JSON.stringify(err)
            }, {
                where: {
                    psjobref: reference
                }
            });
        }
    });
}

async function issue_half_commission() {
    cron.schedule('0 0 1 * *', async function () {
        console.log("Issue Half Commission -- Start");
        let reference = uuidv4();
        pssysjob.create({
            psjobref: reference,
            psjobcde: "ISSHCOMM",
            psjobsts: "PEN",
            psjobmsg: "",
            psjobstd: start,
            psjobend: new Date()
        });

        try {
            let processing_date = new Date();
            processing_date.setDate(processing_date.getDate() - 1);
            processing_date.setHours(23, 59, 59, 999);

            let processing_start_date = new Date(processing_date);
            processing_start_date.setDate(1);
            processing_start_date.setHours(0, 0, 0, 0);

            // Check Contract to Issue NEW commission (As in first payment or one off payment)
            let commissions = await psconcmb.findAll({
                where: {
                    pscomsts: 'P'
                }, raw: true
            });

            for (var i = 0; i < commissions.length; i++) {
                await contract_common.write_half_comm_issued(commissions[i]);
            }

            console.log("Issue Half Commission -- End");

            await pssysjob.update({
                psjobsts: "CMP",
                psjobend: new Date()
            }, {
                where: {
                    psjobref: reference
                }
            });
        } catch (err) {
            console.log("Issue Half Commission Error ", err);
            await pssysjob.update({
                psjobsts: "ERR",
                psjobend: new Date(),
                psjobmsg: err && err.message ? JSON.stringify(err.message) : JSON.stringify(err)
            }, {
                where: {
                    psjobref: reference
                }
            });
        }
    });
}

module.exports = {
    issue_full_commission,
    issue_half_commission
}