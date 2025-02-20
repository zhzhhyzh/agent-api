const express = require('express');
const router = express.Router();
const _ = require("lodash");
const db = require("../models");
const PDFParser = require("pdf2json");
const path = require('path');
const constant = require('../constant/generalConfig');

// -- Load Common Authentication -- //
const authenticateRoute = require('../common/authenticate');
// -- Load Controller -- //
const returnSuccess = require("../common/success");
const returnError = require("../common/error");

const psusrprf = db.psusrprf;
const psconmas = db.psconmas;
const psconcmb = db.psconcmb;

const common = require("../common/common");
const notification_common = require("../common/notification_common");
const member_common = require("../common/member_common");
const contract_common = require("../common/contract_common");

// @route   POST api/users/create
// @desc    User Create
// @access  Private
router.get("/test", async (req, res) => {
    const fs = require('fs');
    const DIR = "../mykad_model_high_accuracy/model.json";
    let file = fs.existsSync(DIR);

    if (file) {
        rs = fs.createReadStream(DIR);
        rs.on("error", function (err) {
            if (err) {
                console.log(err);
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            }
        });
        rs.pipe(res);
    } else return returnError(req, 500, "UNEXPECTEDERROR", res);
});

router.post('/test', async (req, res) => {
    let action = req.body.action;
    let customer = req.body.customer;

    let template_name = "APLAPC";
    let notipf = await notification_common.getTemplateInformation(template_name, "PSH");
    if (notipf) {
        let member = await psmbrprf.findOne({
            where: {
                psmbreml: customer
            }, raw: true, attributes: ['psmbreml', 'psmbrfnm', 'psmbrnme']
        });

        let receivers = await notification_common.formatReceiver([member.psmbreml], "PSH");
        let members_with_lang = receivers && receivers.members_lang && receivers.members_lang.length > 0 ? receivers.members_lang : receivers.not_found;

        if (members_with_lang.length > 0) {
            let toSend = await notification_common.formatPushRecvContent(members_with_lang, notipf, {
                psmbrnme: member.psmbrfnm ? member.psmbrfnm : psmbrnme
            }, { id: "SF" });

            await notification_common.expoSendPush(
                toSend, "", template_name, true, "SYS", "", "ACTION", "APL", toSend.pskeybdy, "");
            res.status(200).json("Done");
            // let toSend = await common.formatEmailRecvContent(members_with_lang, notipf, { psmbrnme: member.psmbrfnm ? member.psmbrfnm : member.psmbrnme, psodrnum: order.psodrnum, psodramt: order.psodramt }, "", "", receipt);
            // await notification_common.bulkSendEmail(toSend, "ADH", "SYS", "ALI", notipf.psnotcde).catch(err => {
            //     console.log("Send Email Error", err);
            // });
            // return returnSuccessMessage(req, 200, "EMAILSENT", res);
        }
    }
});

router.post('/test_wallet', async (req, res) => {
    let customer = req.body.customer;
    let amount = req.body.amount ? parseFloat(req.body.amount) : 0;
    let tc = req.body.tc ? req.body.tc : "";

    let member = await psmbrprf.findOne({
        where: {
            psmbreml: customer
        }, raw: true
    });

    if (!member) res.status(204).json("Customer Not Found");
    const pstrnscd = db.pstrnscd;
    let transaction_code = await pstrnscd.findOne({
        where: {
            pstrnscd: tc
        }, raw: true
    })
    if (!transaction_code) res.status(204).json("Transaction Code Not Found");
    let wallet_common = require("../common/wallet_common");

    let wallet = await wallet_common.wallet_balance_by_member(member.psmbruid);
    if (!wallet) res.status(204).json("Wallet Not Found");
    else wallet = wallet[0];

    const { v4: uuidv4 } = require("uuid");
    await wallet_common.wallet_transaction(member.psmbruid, wallet.pswltref, amount, tc, "", "");
    res.status(204).json("Success");
});

router.post('/test_promotion', async (req, res) => {
    let today = new Date();
    today.setHours(23, 59, 59, 999);
    today.setDate(today.getDate() - 1);

    let active_members = await psmbrprf.findOne({
        where: {
            psmbrsts: "A"
        }, raw: true
    });
    res.status(204).json("Success");

    for (var i = 0; i < active_members.length; i++) {
        let member = active_members[i];
        await member_common.check_promotion_eligibility(member).catch(err => {
            console.log("Member Error > " + member.psmbruid, err);
        });
    }
});

router.post('/test_commission', async (req, res) => {
    res.status(204).json("Success");

    let processing_date = new Date(req.body.processing_date);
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
            psconlcd: null,
            psconsts: 'R',
        }, raw: true
    });

    for (var i = 0; i < contracts.length; i++) {
        await contract_common.calculate_commission(contracts[i], 1, processing_date);
    }
    console.log("Commission Processed");
});

router.post('/issue_half_commission', async (req, res) => {
    res.status(204).json("Success");

    let processing_date = new Date(req.body.processing_date);
    processing_date.setDate(processing_date.getDate() - 1);
    processing_date.setHours(23, 59, 59, 999);

    let processing_start_date = new Date(processing_date);
    processing_start_date.setDate(1);
    processing_start_date.setHours(0, 0, 0, 0);

    let commissions = await psconcmb.findAll({
        where: {
            pscomsts: "P"
        }, raw: true
    });

    await contract_common.write_half_comm_issued(commissions);

    console.log("Commission Processed");
});

router.post('/test_commission_sub', async (req, res) => {
    res.status(204).json("Success");

    let processing_date = new Date(req.body.processing_date);
    processing_date.setDate(processing_date.getDate() - 1);
    processing_date.setHours(23, 59, 59, 999);

    let processing_start_date = new Date(processing_date);
    processing_start_date.setDate(1);
    processing_start_date.setHours(0, 0, 0, 0);

    // Check Contract to Issue NEW commission (As in first payment or one off payment)
    let contracts = await psconmas.findAll({
        where: {
            psconsts: 'R',
            psconlcd: { [Op.ne]: null },
            psconcry: { [Op.gt]: 1 },
        }, raw: true
    });

    for (var i = 0; i < contracts.length; i++) {
        await contract_common.calculate_commission(contracts[i], parseInt(contracts[i].psconcry), processing_date);
    }
    console.log("Commission Processed");
});

router.post("/process_pdf", async (req, res) => {
    try {
        const pdfPath = path.join(__dirname, '../', 'sample_pdf.pdf');


        const transactions = await extractTransactions(pdfPath);

        if (transactions.length === 0) {
            return res.json({ message: "No transactions found!" });
        }
        console.log(transactions);
        //await saveToDatabase(transactions);
        res.json({ message: "Transactions saved successfully!", transactions });
    } catch (error) {
        console.error("Error processing PDF:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});


async function extractTransactions(pdfPath) {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser();
        let transactions = [];
        let foundFirstTablePage = false;
        let firstTablePageIndex = null;

        pdfParser.on("pdfParser_dataReady", (pdfData) => {
            // console.log("PDF Data", pdfData);
            pdfData.Pages.forEach((page, pageIndex) => {
                let rows = [];
                page.Texts.forEach(text => {
                    let content = decodeURIComponent(text.R[0].T);
                    rows.push({ text: content, x: text.x, y: text.y });
                });

                let groupedRows = groupBy(rows, "y");
                let filteredRows = [];
                let hasTransactions = false;
                let foundTransactionDate = false;
                let startRow = false;
                let skipNextRow = false;

                for (const y in groupedRows) {
                    let columns = groupedRows[y].sort((a, b) => a.x - b.x).map(col => col.text);

                    // Stop processing if "END OF STATEMENT" is encountered
                    if (columns.some(col => col.includes("END OF STATEMENT"))) {
                        break;
                    }


                    if (columns.includes("Transaction Date") && !foundTransactionDate) {
                        foundTransactionDate = true;  // Mark when we find "Transaction Date"
                        skipNextRow = true;
                        continue;
                    }

                    // Skip the next row if flag is set
                    if (skipNextRow) {
                        skipNextRow = false;
                        continue; // Skip the next row
                    }

                    // Start extracting rows after detecting "Transaction Date"
                    if (foundTransactionDate) {
                        if (columns.length >= 3) {
                            // console.log("Columns", columns);
                            let amount_index = columns.length - 1;

                            // Assuming the first column is the Transaction Date, second is the Description, and third is the Amount
                            let date = columns[0];
                            // let description = columns.slice(1, columns.length - 1).join(" ").replace(/\s+/g, ' ').trim();
                            let amount = columns[columns.length - 1].replace(/,/g, '').trim();  // Clean amount from commas

                            // Check if amount ends with "CR", if not, append "DR"
                            let isCredit = amount.endsWith("CR");
                            if (isCredit) {
                                amount = parseFloat(columns[columns.length - 2].replace(/,/g, '').trim())//parseFloat(amount.replace("CR", "").trim());  // Convert amount to positive
                                amount_index = amount_index--;
                            } else {
                                amount = -parseFloat(amount.replace("DR", "").trim());  // Convert amount to negative
                            }
                            let description = columns.slice(1, amount_index).join(" ").replace(/\s+/g, ' ').trim();


                            // console.log("Columns 1", date);
                            // console.log("Columns 2", description);
                            // console.log("Columns 3", amount);
                            // Validate the Transaction Date format (DD/MM/YYYY)
                            // if (date.match(/\d{2}\/\d{2}\/\d{4}/)) {
                            filteredRows.push({ date, description, amount });
                            // }
                        }
                    }

                }

                if (hasTransactions && !foundFirstTablePage) {
                    foundFirstTablePage = true;
                    firstTablePageIndex = pageIndex;
                }
                // console.log("filteredRows", filteredRows);
                filteredRows.forEach(txn => {
                    if (txn.amount && !_.isNaN(txn.amount)) {
                        transactions.push({
                            date: txn.date,
                            description: txn.description,
                            amount: txn.amount,
                            page: pageIndex + 1,
                        });
                    }

                });
            });
            console.log("Transactions", transactions);
            resolve(transactions);
        });


        pdfParser.loadPDF(pdfPath);
    });
}


// Helper Function to Group Rows by Y-Coordinate
function groupBy(array, key) {
    return array.reduce((result, item) => {
        (result[item[key]] = result[item[key]] || []).push(item);
        return result;
    }, {});
}



module.exports = router;