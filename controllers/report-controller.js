const db = require("../models");
const Op = db.Sequelize.Op;
const returnError = require('../common/error');
const returnSuccess = require('../common/success');
const returnSuccessMessage = require('../common/successMessage');
const common = require('../common/common');
const Sequelize = db.Sequelize
const archiver = require("archiver");

const config = require('../constant/generalConfig');
const short = require('short-uuid');
const _ = require('lodash');
const fs = require('fs');
const db_query = require('../common/db').sequelize;
const sequelize = require("sequelize");
const { getAllSuccessors, get_group_sales, get_personal_sales } = require("../common/member_common");

// Model
const psmbrprf = db.psmbrprf;
const psmbrtrx = db.psmbrtrx;
const prrpthis = db.prrpthis;
const psusrprf = db.psusrprf;
const pstrnscd = db.pstrnscd;
const pstiepar = db.pstiepar;
const psmbrodr = db.psmbrodr;
const psmbrbnk = db.psmbrbnk;
const psmbradr = db.psmbradr;
const psagtapl = db.psagtapl
const psdsgpar = db.psdsgpar
const psprdpar = db.psprdpar
const psconpsn = db.psconpsn
const psconcom = db.psconcom
const psconcmb = db.psconcmb
const psconmas = db.psconmas
const pscifmas = db.pscifmas
const pscompar = db.pscompar
const psagtinc = db.psagtinc

// Path Variable
const RPTPath = config.reportPath;

const { PDFDocument, PDFName } = require('pdf-lib');

async function fillPdfForm(filename, req, agentId, year, type) {


    // Load the existing PDF
    const pdfBytes = fs.readFileSync(config.samplesPath + 'cp58.pdf');
    const pdfDoc = await PDFDocument.load(pdfBytes);

    // Get the form fields
    const form = pdfDoc.getForm();


    const yearField = form.getTextField("year");
    yearField.setText(year);

    // PART A
    let c_name = await common.retrieveSpecificGenCodes(req, 'COMPANY', "NAME") || {};
    let c_address = await common.retrieveSpecificGenCodes(req, 'COMPANY', "ADDRESS") || {};
    let c_refNo = await common.retrieveSpecificGenCodes(req, 'COMPANY', "REFNO") || {};
    let c_incomeTaxNo = await common.retrieveSpecificGenCodes(req, 'COMPANY', "ITAXNO") || {};

    const c_nameField = form.getTextField('payer_name');
    c_nameField.setText(c_name.prgedesc || '');
    const c_addressField = form.getTextField('payer_address');
    c_addressField.setText(c_address.prgedesc || '');
    const c_refNoField = form.getTextField('payer_ref_no');
    c_refNoField.setText(c_refNo.prgedesc || '');
    const c_incomeTaxNoField = form.getTextField('payer_income_tax_no');
    c_incomeTaxNoField.setText(c_incomeTaxNo.prgedesc || '');

    // PART B
    let agent = await psmbrprf.findOne({ where: { psmbruid: agentId }, raw: true }) || {};
    let recipient_name = agent.psmbrnme || '';
    let address = await psmbradr.findOne({ where: { psmbruid: agentId, psadrtyp: "REG" }, raw: true }) || {};
    let agentAppl = await psagtapl.findOne({ where: { psaplref: agent.psaplref }, raw: true }) || {};
    let recipient_ic_no = agentAppl.psaplicn || '';

    const recipient_name_field = form.getTextField('recipient_name');
    recipient_name_field.setText(recipient_name);
    const recipient_address_field = form.getTextField('recipient_address');
    recipient_address_field.setText(`${address.psadrad1 || ''}, ${address.psadrad2 || ''} ${address.psadradp || ''} ${address.psadradc || ''}, ${address.psadrads || ''}`);
    const recipient_ic_no_field = form.getTextField('recipient_ic_no');
    recipient_ic_no_field.setText(agentAppl.psaplidn || '');
    const recipient_income_tax_no_1_field = form.getTextField('recipient_income_tax_no_1');
    recipient_income_tax_no_1_field.setText("SG");
    const recipient_income_tax_no_2_field = form.getTextField('recipient_income_tax_no_2');
    recipient_income_tax_no_2_field.setText(recipient_ic_no);

    const recipient_residence_field = form.getTextField('recipient_residence');
    recipient_residence_field.setText("1");

    // PART C
    const startDate = new Date(year, 0, 1); // January 1st of the given year
    const endDate = new Date(year, 11, 31, 23, 59, 59); // December 31st of the given year

    const totalCommission = await psconcom.sum("pscomamt", {
        where: {
            psmbruid: agentId,
            createdAt: {
                [Op.between]: [startDate, endDate], // Filter within the year
            },
        },
    }) || 0;

    const value_1_field = form.getTextField('value_1');
    value_1_field.setText(await common.formatDecimal(parseFloat(totalCommission) || "0.00"));

    // Set text alignment to right (Justification: Q = 2)
    value_1_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));
    const others_1_field = form.getTextField('others_1');
    others_1_field.setText("INCENTIVE");

    const totalIncentive = await psagtinc.sum("psincamt", {
        where: {
            psinctyp: { [Op.notIn]: ["VEHICLE", "HOUSE", "TOUR", "OTHERS"] },
            psmbruid: agentId,
            createdAt: {
                [Op.between]: [startDate, endDate], // Filter within the year
            },
        },
    }) || 0;

    const value_2_field = form.getTextField('value_2');
    value_2_field.setText(await common.formatDecimal(parseFloat(totalIncentive) || "0.00"));

    // Set text alignment to right (Justification: Q = 2)
    value_2_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));

    const totalIncentive3 = await psagtinc.sum("psincamt", {
        where: {
            psinctyp: "VEHICLE",
            psmbruid: agentId,
            createdAt: {
                [Op.between]: [startDate, endDate], // Filter within the year
            },
        },
    }) || 0;



    const total_a_field = form.getTextField('total_a');
    total_a_field.setText(await common.formatDecimal(parseFloat(totalCommission + totalIncentive) || "0.00"));
    total_a_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));

    const value_3_field = form.getTextField('value_3');
    value_3_field.setText(await common.formatDecimal(parseFloat(totalIncentive3) || "0.00"));
    value_3_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));

    const totalIncentive4 = await psagtinc.sum("psincamt", {
        where: {
            psinctyp: "HOUSE",
            psmbruid: agentId,
            createdAt: {
                [Op.between]: [startDate, endDate], // Filter within the year
            },
        },
    }) || 0;
    const value_4_field = form.getTextField('value_4');
    value_4_field.setText(await common.formatDecimal(parseFloat(totalIncentive4) || 0));
    value_4_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));


    const totalIncentive5 = await psagtinc.sum("psincamt", {
        where: {
            psinctyp: "OTHERS",
            psmbruid: agentId,
            createdAt: {
                [Op.between]: [startDate, endDate], // Filter within the year
            },
        },
    }) || 0;
    const value_5_field = form.getTextField('value_5');
    value_5_field.setText(await common.formatDecimal(parseFloat(totalIncentive5) || 0));
    value_5_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));


    const total_b_field = form.getTextField('total_b');
    total_b_field.setText(await common.formatDecimal(parseFloat(totalIncentive3 + totalIncentive4 + totalIncentive5) || "0.00"));
    total_b_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));

    const tax_deduction_field = form.getTextField('tax_deduction');
    tax_deduction_field.setText(await common.formatDecimal(parseFloat((totalIncentive + totalCommission) * 0.02).toFixed(2) || "0.00"));
    tax_deduction_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));

    const total_field = form.getTextField('total');
    total_field.setText(await common.formatDecimal(parseFloat(totalIncentive) + parseFloat(totalIncentive3) + parseFloat(totalIncentive4) + parseFloat(totalIncentive5) || 0));
    total_field.acroField.dict.set(PDFName.of('Q'), pdfDoc.context.obj(2));

    // PART D
    let d_name = await common.retrieveSpecificGenCodes(req, 'DLCR', "NAME") || {};
    let d_reg_no = await common.retrieveSpecificGenCodes(req, 'DLCR', "ICNO") || {};
    let d_designation = await common.retrieveSpecificGenCodes(req, 'DLCR', "DSG") || {};

    const d_name_field = form.getTextField('d_name');
    d_name_field.setText(d_name.prgedesc || '');

    const d_reg_no_field = form.getTextField('d_reg_no');
    d_reg_no_field.setText(d_reg_no.prgedesc || '');

    const designation_field = form.getTextField('designation');
    designation_field.setText(d_designation.prgedesc || '');
    const date_field = form.getTextField('date');
    date_field.setText(await common.formatDate(new Date(), ""));

    // Flatten the form (optional: makes the text permanent)
    form.flatten();

    // Save the modified PDF
    const modifiedPdfBytes = await pdfDoc.save();
    if (type == "PDF") fs.writeFileSync(config.reportPath + filename, modifiedPdfBytes);
    // Update to Report Table

    console.log('PDF form filled successfully!');

    return modifiedPdfBytes
}


exports.generate = async (req, res) => {



    let filters = {}
    if (req.body.prrpttyp === "CP58") {
        try {
            if (!req.body.year) return returnError(req, 400, { year: "FIELDISREQUIRED" }, res)


            let rpt_type = req.body.prrpttyp;
            let rpthis = '';
            let running_number = 1;
            // let report_type = await common.retrieveSpecificGenCodes(req, "RPTTYPE", rpt_type);
            let report_type = await common.retrieveSpecificGenCodes(req, 'RPTTYPE', rpt_type);


            let ext = req.body.psmbruid ? ".pdf" : ".zip"

            let filename = "";//rpt_type + "_" + short.uuid() + ".csv";
            filename = "" + report_type.prgedesc;
            let dup_check = await prrpthis.findOne({
                where: {
                    prrptnme: filename + "-" + running_number + ext
                }, raw: true
            });
            while (dup_check) {
                running_number++;
                dup_check = await prrpthis.findOne({
                    where: {
                        prrptnme: filename + "-" + running_number + ext
                    }, raw: true
                });
            }
            filename = filename + "-" + running_number + ext
            // // Write to Report Table
            await prrpthis.create({
                prrptnme: filename,
                prrpttyp: req.body.prrpttyp,
                prrptgdt: new Date(),
                prrptsts: 'P',
                prrptusr: req.user.psusrunm
            }).then(async data => {
                rpthis = data.get({ plain: true });
                if (!req.body.psmbruid) {
                    let members = await psmbrprf.findAll({ raw: true })
                    let pdfFiles = []

                    // Create a writable stream for the ZIP file
                    const output = fs.createWriteStream(config.reportPath + filename);
                    const archive = archiver("zip", { zlib: { level: 9 } });
                    archive.pipe(output);

                    for (let i = 0; i < members.length; i++) {
                        let mbr = members[i]


                        let pdf = await fillPdfForm(filename, req, mbr.psmbruid, req.body.year, "ZIP").catch(async err => {
                            // Update to Report Table
                            await prrpthis.update(
                                { prrptsts: "E" },
                                { where: { id: rpthis.id } }
                            );
                            console.log(err)
                        })
                        pdfFiles.push({ name: mbr.psmbrnme + ".pdf", content: pdf },
                        )

                    }
                    // Add PDFs to the ZIP archive (Convert Uint8Array to Buffer)
                    pdfFiles.forEach(({ name, content }) => {
                        console.log(typeof content, content instanceof Buffer, content instanceof Uint8Array);

                        archive.append(Buffer.from(content), { name });
                    });

                    // Finalize the ZIP archive
                    await archive.finalize();

                } else
                    fillPdfForm(filename, req, req.body.psmbruid, req.body.year, "PDF").catch(async err => {
                        // Update to Report Table
                        await prrpthis.update(
                            { prrptsts: "E" },
                            { where: { id: rpthis.id } }
                        );
                        console.log(err)
                    })

                await prrpthis.update(
                    { prrptsts: "C" },
                    { where: { id: rpthis.id } }
                );
            });
        } catch (err) {
            // // Update to Report Table
            // await prrpthis.update(
            //     { prrptsts: "E" },
            //     { where: { id: id } }
            // );

            return returnError(req, 500, "UNEXPECTEDERROR", res)
        }
        return returnSuccessMessage(req, 200, "REQUESTSUBMITTED", res);

    }

    let type = req.body.type ? req.body.type : "L";
    let rpt_type = req.body.prrpttyp ? req.body.prrpttyp : "";
    if (!rpt_type || _.isEmpty(rpt_type)) return returnError(req, 500, "REPORTTYPEISREQUIRED", res);

    let from = req.body.from;
    let to = req.body.to;
    let year = req.body.year ? req.body.year : new Date().getFullYear();
    let month = req.body.month;

    if (_.isEmpty(type)) return returnError(req, 500, "REPORTTYPEISREQUIRED", res);

    let rows = [];
    let rows2 = []
    let start_date = new Date();
    let end_date = new Date();
    if (type == "M") {
        if (!month || month <= 0 || isNaN(month)) return returnError(req, 500, "INVALIDMONTH", res);
        if (!year || year < 1900 || isNaN(year)) return returnError(req, 500, "INVALIDYEAR", res);

        start_date.setDate(1);
        start_date.setHours(0, 0, 0, 0);
        start_date.setMonth(month - 1);
        start_date.setFullYear(year);

        end_date.setFullYear(year);
        end_date.setMonth(month);
        end_date.setDate(0);
    } else if (type == "Y") {
        if (!year || year < 1900 || isNaN(year)) return returnError(req, 500, "INVALIDYEAR", res);

        start_date.setDate(1);
        start_date.setMonth(0);
        start_date.setFullYear(year);
        start_date.setHours(0, 0, 0, 0);

        end_date.setDate(0);
        end_date.setMonth(0);
        end_date.setFullYear(year + 1);
        end_date.setHours(23, 59, 59, 999);
    } else if (type == "R") {
        if (from && !_.isEmpty('' + from)) {
            start_date = new Date(from);
            start_date.setHours(0, 0, 0, 0);

            if (to && !_.isEmpty('' + to)) {
                let end_date = new Date(to);
                end_date.setHours(23, 59, 59, 999);
            } else end_date = false;
        } else {
            if (to && !_.isEmpty('' + to)) {
                start_date = false;
                end_date = new Date(to);
                end_date.setHours(23, 59, 59, 999);
            } else {
                // return returnError(req, 500, "DATERANGEISREQUIRED", res);
            }
        }
    } else if (type == "L") {
        start_date = false;
        end_date = new Date()
        end_date.setHours(23, 59, 59, 999);
    }


    if (rpt_type == "AGT") {
        let option = {}
        let andCon = [];

        // let errors = {}
        // if(!from ) errors.from = "FIELDISREQUIRED"
        // if(!to) errors.to = "FIELDISREQUIRED"
        // if(Object.keys(errors).length>0) return returnError(req,400,errors,res)
        if (from) andCon.push({ createdAt: { [Op.gte]: start_date } });
        if (to) andCon.push({ createdAt: { [Op.lte]: end_date } });
        if (andCon.length > 0) { option[Op.and] = andCon; }

        if (from && to) {
            filters["Agent Start Date"] = await common.formatDate(from, "-") + ' - ' + await common.formatDate(to, "-")
        } else if (from) {
            filters["Agent Start Date"] = 'From ' + await common.formatDate(from, "-")
        } else if (to) {
            filters["Agent Start Date"] = 'To ' + await common.formatDate(from, "-")
        }


        if (req.body.psaplrcb) {
            option.psaplrcb = req.body.psaplrcb;

            let recruiter = await psmbrprf.findOne({ where: { psmbruid: req.body.psaplrcb }, raw: true })
            filters["Recruited By"] = recruiter.psmbrnme


        }
        if (req.body.psmbrtyp) {
            let designation = await psdsgpar.findOne({ where: { psdsgcde: req.body.psmbrtyp }, raw: true })
            filters["Designation"] = designation.psdsgdsc

            members.filter(m => m.psmbrtyp === req.body.psmbrtyp)
        }
        if (req.body.psmbrcom) {
            let company = await pscompar.findOne({ where: { pscomuid: req.body.psmbrcom }, raw: true })
            filters["Company"] = company.pscomnme

            members.filter(m => m.psmbrcom === req.body.psmbrcom)
        }
        rows = await getAllSuccessors(req.user.psmbruid, { ...option }, true, req.user.psusrtyp === "ADM")
    } else if (rpt_type == "COM") {

        let option = {}
        option[Op.and] = [];
        let { startDate: s, endDate: e } = getStartAndEndDate(parseInt(req.body.year), parseInt(req.body.month))
        start_date = s
        end_date = e
        if (req.body.year && req.body.month) {

            option[Op.and].push({ createdAt: { [Op.lte]: end_date } })
            option[Op.and].push({ createdAt: { [Op.gte]: start_date } })
            if (req.body.year) {
                filters["Year"] = req.body.year
            }
            if (req.body.month) {
                filters["Month"] = formatMonth(req.body.month, "F")
            }
        }
        let members = []
        if (req.user.psusrtyp === "ADM") {
            members = await psmbrprf.findAll({ raw: true })
        } else {

            if (req.body.sales_type === "P") {
                members.push(await psmbrprf.findOne({ where: { psmbruid: req.user.psmbruid }, raw: true }))
                filters["Type"] = "Personal"

                // option.psmbruid = req.user.psmbruid
            } else {
                members = await getAllSuccessors(req.user.psmbruid, {}, true, req.user.psusrtyp === "ADM")
                filters["Type"] = "Group"

                // option.psmbruid = await getAllSuccessors(req.user.psmbruid, {}, true, req.user.psusrtyp === "ADM").map(m=>m.psmbruid)
            }
        }


        if (req.body.psaplrcb) {
            members.filter(m => m.psaplrcb === req.body.psaplrcb)

            let recruiter = await psmbrprf.findOne({ where: { psmbruid: req.body.psaplrcb }, raw: true })
            filters["Recruited By"] = recruiter.psmbrnme


        }
        if (req.body.psmbrtyp) {
            let designation = await psdsgpar.findOne({ where: { psdsgcde: req.body.psmbrtyp }, raw: true })
            filters["Designation"] = designation.psdsgdsc

            members.filter(m => m.psmbrtyp === req.body.psmbrtyp)
        }
        if (req.body.psmbrcom) {
            let company = await pscompar.findOne({ where: { pscomuid: req.body.psmbrcom }, raw: true })
            filters["Company"] = company.pscomnme

            members.filter(m => m.psmbrcom === req.body.psmbrcom)
        }

        option.psmbruid = members.map(mbr => mbr.psmbruid)


        rows = await psconcom.findAll({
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
            // limit: parseInt(limit),
            // offset: from,
        });

        console.log("HIHIHAHA", rows)

    } else if (rpt_type == "SUB") {
        let members = await getAllSuccessors(req.user.psmbruid, {}, true, req.user.psusrtyp === "ADM")
        let option = {}
        andCon = [];
        if (from) andCon.push({ psconsbd: { [Op.gte]: start_date } });
        if (to) andCon.push({ psconsbd: { [Op.lte]: end_date } });


        // DEAL DATE FILTER
        let from2 = req.body.from2;
        let to2 = req.body.to2;
        let start_date2 = new Date();
        let end_date2 = new Date();
        if (from2 && !_.isEmpty('' + from2)) {
            start_date2 = new Date(from2);
            start_date2.setHours(0, 0, 0, 0);

            if (to2 && !_.isEmpty('' + to2)) {
                end_date2 = new Date(to2);
                end_date2.setHours(23, 59, 59, 999);
            } else end_date2 = false;
        } else {
            if (to2 && !_.isEmpty('' + to2)) {
                start_date2 = false;
                end_date2 = new Date(to2);
                end_date2.setHours(23, 59, 59, 999);
            } else {
                // return returnError(req, 500, "DATERANGEISREQUIRED", res);
            }
        }

        if (from2) andCon.push({ psconesd: { [Op.gte]: start_date2 } });
        if (to2) andCon.push({ psconesd: { [Op.lte]: end_date2 } });
        if (req.body.psmbruid) option.psmbruid = req.body.psmbruid
        if (req.body.psprdcde) option.psprdcde = req.body.psprdcde
        if (andCon.length > 0) option[Op.and] = andCon;


        rows = await psconmas.findAll({ where: { psmbruid: members.map(mbr => mbr.psmbruid), ...option }, order: [['psprdcde', 'ASC'], ['psconesd', 'ASC'], ['psconsbd', 'ASC'], ['psmbruid', 'ASC']], raw: true })
    } else if (rpt_type === "CLIENT") {
        let option = {}
        if (req.query.pscifuid) option.pscifuid = req.query.pscifuid
        if (req.user.psusrtyp === "AGT") option.psmbruid = req.user.psmbruid
        option[Op.and] = [];
        if (req.body.from) option[Op.and].push({ psconsbd: { [Op.gte]: start_date } });
        if (req.body.to) option[Op.and].push({ psconsbd: { [Op.lte]: end_date } });

        let from = req.body.from
        let to = req.body.to
        if (from && to) {
            filters["Submission Date"] = await common.formatDate(from, "-") + ' - ' + await common.formatDate(to, "-")
        } else if (from) {
            filters["Submission Date"] = 'From ' + await common.formatDate(from, "-")
        } else if (to) {
            filters["Submission Date"] = 'To ' + await common.formatDate(from, "-")
        }

        // DEAL DATE FILTER
        let from2 = req.body.from2;
        let to2 = req.body.to2;
        let start_date2 = new Date();
        let end_date2 = new Date();
        if (from2 && !_.isEmpty('' + from2)) {
            start_date2 = new Date(from2);
            start_date2.setHours(0, 0, 0, 0);

            if (to2 && !_.isEmpty('' + to2)) {
                end_date2 = new Date(to2);
                end_date2.setHours(23, 59, 59, 999);
            } else end_date2 = false;
        } else {
            if (to2 && !_.isEmpty('' + to2)) {
                start_date2 = false;
                end_date2 = new Date(to2);
                end_date2.setHours(23, 59, 59, 999);
            } else {
                // return returnError(req, 500, "DATERANGEISREQUIRED", res);
            }
        }


        if (from2 && to2) {
            filters["Submission Date"] = await common.formatDate(from2, "-") + ' - ' + await common.formatDate(to2, "-")
        } else if (from2) {
            filters["Submission Date"] = 'From ' + await common.formatDate(from2, "-")
        } else if (to2) {
            filters["Submission Date"] = 'To ' + await common.formatDate(from2, "-")
        }
        if (from2) option[Op.and].push({ psconesd: { [Op.gte]: start_date2 } });
        if (to2) option[Op.and].push({ psconesd: { [Op.lte]: end_date2 } });

        rows = await psconmas.findAll({ where: option, raw: true })
    } else if (rpt_type === "VHCH") {
        let option = {}
        option[Op.and] = [];
        if (req.body.from) option[Op.and].push({ psconsbd: { [Op.gte]: new Date(start_date) } });
        if (req.body.to) option[Op.and].push({ psconsbd: { [Op.lte]: new Date(end_date) } });
        if (req.body.from2) option[Op.and].push({ psconesd: { [Op.gte]: new Date(start_date) } });
        if (req.body.to2) option[Op.and].push({ psconesd: { [Op.lte]: new Date(end_date) } });

        let from = req.body.from
        let to = req.body.to
        if (from && to) {
            filters["Submission Date"] = await common.formatDate(from, "-") + ' - ' + await common.formatDate(to, "-")
        } else if (from) {
            filters["Submission Date"] = 'From ' + await common.formatDate(from, "-")
        } else if (to) {
            filters["Submission Date"] = 'To ' + await common.formatDate(from, "-")
        }

        let from2 = req.body.from2
        let to2 = req.body.to2
        if (from2 && to2) {
            filters["Deal Date"] = await common.formatDate(from, "-") + ' - ' + await common.formatDate(to, "-")
        } else if (from2) {
            filters["Deal Date"] = 'From ' + await common.formatDate(from, "-")
        } else if (to2) {
            filters["Deal Date"] = 'To ' + await common.formatDate(from, "-")
        }

        if (req.user.psusrtyp === "AGT") {
            option.psmbruid = req.user.psmbruid
        }
        rows = await psconcom.findAll({ where: { ...option, pscomtyp: "P" }, raw: true })
        rows2 = await psconcom.findAll({ where: { ...option, pscomtyp: "O" }, raw: true })


    } else if (rpt_type === "SALES") {
        let option = {}
        option[Op.and] = [];
        let { startDate: s, endDate: e } = getStartAndEndDate(parseInt(req.body.year), parseInt(req.body.month))

        if (req.body.year) {
            filters["Year"] = req.body.year
        }
        if (req.body.month) {
            filters["Month"] = formatMonth(req.body.month, "F")
        }
        console.log("SSSSssssS")
        start_date = s
        end_date = e
        if (req.body.year && req.body.month) {
            option[Op.and].push({ psconsbd: { [Op.lte]: end_date } })
            option[Op.and].push({ psconsbd: { [Op.gte]: start_date } })
        }



        rows = await psconmas.sum('psconamt', {}, { where: { ...option, pscomtyp: "P" }, raw: true })
    }
    console.log("ROWSSS", rows)

    let newRows = [];
    let newRows2 = []
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];
        if (rpt_type === "AGT") {
            // let option = {};
            // let mbrOption = {}
            // if (req.body.psmbrtyp) mbrOption.psmbrtyp = req.body.psmbrtyp;
            // if (req.body.psaplrcb) option.psaplrcb = req.body.psaplrcb;
            // mbrOption[Op.and] = [];
            // if (start_date) mbrOption[Op.and].push({ psmbrtad: { [Op.gte]: start_date } });
            // if (end_date) mbrOption[Op.and].push({ psmbrtad: { [Op.lte]: end_date } });

            try {
                // const mbr = await psmbrprf.findOne({
                //     where: { psmbruid: obj.psmbruid,},
                //     raw: true,
                // });

                // if (!mbr) {
                //     console.log(`No member found for UID: ${obj.psmbruid}`);
                //     continue; // Safe to use here since it's still in the same loop scope
                // }

                // mbr.id = mbr.psmbruid;
                // let id = mbr.psaplref;

                const application = await psagtapl.findOne({
                    where: { psaplref: obj.psaplref },
                    raw: true,
                });

                if (!application) {
                    console.log(`No application found for REF: ${obj.psaplref}`);
                    continue; // Safe here as well
                }

                const psmbrbnkobj = await psmbrbnk.findOne({
                    where: { psaplref: obj.psaplref },
                    raw: true,
                });

                const psmbradrobj = await psmbradr.findOne({
                    where: { psaplref: obj.psaplref, psadrtyp: "REG" },
                    raw: true,
                });

                const psmbradrh = await psmbradr.findOne({
                    where: { psaplref: obj.psaplref, psadrtyp: "HOME" },
                    raw: true,
                });


                // Assign values or empty strings for the "HOME" address fields
                if (psmbradrh) {
                    obj.psadrad1h = psmbradrh.psadrad1 || "";
                    obj.psadrad2h = psmbradrh.psadrad2 || "";
                    obj.psadrad3h = psmbradrh.psadrad3 || "";
                    obj.psadrad4h = psmbradrh.psadrad4 || "";
                    obj.psadradph = psmbradrh.psadradp || "";
                    obj.psadradch = psmbradrh.psadradc || "";
                    obj.psadradsh = psmbradrh.psadrads || "";
                } else {
                    obj.psadrad1h = "";
                    obj.psadrad2h = "";
                    obj.psadrad3h = "";
                    obj.psadrad4h = "";
                    obj.psadradph = "";
                    obj.psadradch = "";
                    obj.psadradsh = "";
                }

                // Format dates
                obj.psmbrtad = await common.formatDate(obj.psmbrtad, "-");
                application.psaplstd = await common.formatDate(application.psaplstd, "-");

                let recruited_by = application.psaplrcb;
                const recruited_by_application = await psagtapl.findOne({
                    where: { psaplidn: application.psaplrcb },
                    raw: true,
                });

                if (recruited_by_application) {
                    const member = await psmbrprf.findOne({
                        where: { psaplref: recruited_by_application.psaplref },
                        raw: true,
                    });

                    if (member) {
                        let dsg = await psdsgpar.findOne({
                            where: { psdsgcde: member.psmbrtyp },
                            raw: true,
                        });

                        recruited_by = `${member.psmbruid} (${member.psmbrnme}) ${dsg ? dsg.psdsgdsc : member.psmbrtyp}`;
                    }
                }

                // Additional user status logic
                if (obj.psmbrtyp) {
                    const mbrtyp = await psdsgpar.findOne({
                        where: { psdsgcde: obj.psmbrtyp },
                        raw: true,
                    });
                    obj.psmbrtypdsc = mbrtyp ? mbrtyp.psdsgdsc : mbr.psmbrtyp;
                }

                obj = Object.assign({}, application, psmbrbnkobj, psmbradrobj, obj);


                obj.psmbrtad = await common.formatDate(obj.psmbrtad, "-")
                if (!_.isEmpty(obj.psaplacd)) {
                    let gencode = await common.retrieveSpecificGenCodes(
                        req,
                        "ACADEMIC",
                        obj.psaplacd
                    );
                    obj.psaplacddsc = gencode.prgedesc ? gencode.prgedesc : "";
                }
                if (!_.isEmpty(obj.psadrads)) {
                    let gencode = await common.retrieveSpecificGenCodes(
                        req,
                        "STATE",
                        obj.psadrads
                    );
                    obj.psadradsdsc = gencode.prgedesc ? gencode.prgedesc : "";
                }
                if (!_.isEmpty(obj.psbnknme)) {
                    let gencode = await common.retrieveSpecificGenCodes(
                        req,
                        "BANK",
                        obj.psbnknme
                    );
                    obj.psbnknmedsc = gencode.prgedesc ? gencode.prgedesc : "";
                }
                // returnSuccess(
                //     200,
                //     {
                //         recruited_by,
                //         ...mbr,
                //         ...obj,
                //         ...application,
                //         ...psmbrbnkobj,
                //         ...psmbradrobj,
                //     },
                //     res
                // );
            } catch (err) {
                console.log(err);
                return returnError(req, 500, "UNEXPECTEDERROR", res);
            }
        } else if (rpt_type === "SUB") {
            obj.no = i + 1
            obj.agent = (await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true }))?.psmbrnme
            let client = await pscifmas.findOne({ where: { pscifuid: obj.pscifuid }, raw: true })
            if (obj.pscomtrc) obj.pscomtrc = await common.formatDate(obj.pscomtrc, "-")
            if (obj.pscomtrn) obj.pscomtrn = await common.formatDate(obj.pscomtrn, "-")
            if (obj.psconsbd) obj.psconsbd = await common.formatDate(obj.psconsbd, "-")
            if (obj.psconesd) obj.psconesd = await common.formatDate(obj.psconesd, "-")

            if (client) obj.pscifnme = client.pscifnme

        } else if (rpt_type === "COM") {

            //////
            obj.no = i + 1

            let com = await psconcom.findOne({
                where: {
                    psmbruid: obj.psmbruid, pscomtyp: "P", createdAt:
                    {
                        [Sequelize.Op.between]: [
                            new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0)
                        ],
                    }
                }, raw: true
            })
            if (com) obj.pscompec = await common.formatDecimal(parseFloat(com.pscompec))
            else obj.pscompec = "-"

            const { count: pCount, rows: pCom } = await psconcom.findAndCountAll({
                where: {
                    createdAt: {
                        [Sequelize.Op.between]: [
                            getStartAndEndDate(obj.year, obj.month).startDate,
                            getStartAndEndDate(obj.year, obj.month).endDate,
                        ],
                    },
                    // ...option,
                    psmbruid: obj.psmbruid,
                    pscomtyp: "P",

                }, raw: true,

            });

            let submission_personal = 0

            let done2 = []
            for (var k = 0; k < pCom.length; k++) {
                if (!done2.find(d => d === pCom[k].psconuid)) {

                    let com = await psconmas.findOne({ where: { psconuid: pCom[k].psconuid }, raw: true })
                    if (com) {
                        submission_personal += parseFloat(com.psconamt)
                        done2.push(com.psconuid)
                    }
                }
            }
            obj.submission_personal = submission_personal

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

            let member = await psmbrprf.findOne({ where: { psmbruid: rows[i].psmbruid }, raw: true })
            obj.psmbrnme = member.psmbrnme
            let appl = await psagtapl.findOne({ where: { psaplref: member.psaplref }, raw: true })
            obj.psaplidn = appl.psaplidn

            obj.personal = `${obj.psmbrnme}, I/C ${obj.psaplidn} (${obj.psbnknme} A/C No : ${obj.psbnkacn})`

            ///////
            let bank = await psmbrbnk.findOne({ where: { psaplref: member.psaplref }, raw: true })
            obj.psbnkacn = bank.psbnkacn
            obj.psbnknme = bank.psbnknme

            const { count, rows: groupCom } = await psconcom.findAndCountAll({
                where: {
                    createdAt: {
                        [Sequelize.Op.between]: [
                            getStartAndEndDate(obj.year, obj.month).startDate,
                            getStartAndEndDate(obj.year, obj.month).endDate,
                        ],
                    },
                    // ...option,
                    pscomtyp: "O",

                }, raw: true,

            });

            let submission_group = 0

            let done = []
            for (var k = 0; k < groupCom.length; k++) {
                if (!done.find(d => d === groupCom[k].psconuid)) {

                    let com = await psconmas.findOne({ where: { psconuid: groupCom[k].psconuid }, raw: true })
                    if (com) {
                        submission_group += parseFloat(com.psconamt)
                        done.push(com.psconuid)
                    }
                }
            }

            // const sum2 = await get_group_sales(obj.psmbruid, new Date(obj.year, obj.month - 1, 1), new Date(obj.year, obj.month, 0), null, false)
            obj.submission_group = submission_group

            let downlines = await getAllSuccessors(obj.psmbruid, {}, false, req.user.psusrtyp === "ADM")
            obj.override_total = await psconcom.sum('pscomamt', { where: { psmbruid: obj.psmbruid, pscomtyp: "O" }, raw: true })

            if (!obj.override_total) obj.override_total = "0.00"
            obj.overriding = obj.override_total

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
            obj.or_percentage = groupCom[0].pscompec

            obj.comm_hold = await psconcmb.sum('pscomamt', { group: ["psmbruid"], where: { pscomref: commissions.map(c => c.pscomref), pscomsts: 'P' }, raw: true })
            if (obj.comm_hold == null) obj.comm_hold = 0
            obj.comm_pay = obj.netcom - obj.comm_hold
            obj.month = common.getMonthShortForm(obj.month)
            obj.year = String(obj.year)


        } else if (rpt_type === "CLIENT") {
            let member = await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true })
            obj.agent = member.psmbrnme
            obj.createdAt = await common.formatDate(obj.createdAt, "-")
            obj.psconesd = await common.formatDate(obj.psconesd, "-")
            obj.psconexd = await common.formatDate(obj.psconexd, "-")
            let customer = await pscifmas.findOne({ where: { pscifuid: obj.pscifuid }, raw: true })
            obj.pscifidt = customer.pscifidt
            obj.pscifidn = customer.pscifidn
            obj.pscifphn = customer.pscifphn
            obj.psciftyp = customer.psciftyp
            obj.pscifuid = customer.pscifuid
            obj.pscifeml = customer.pscifeml
            obj.pscifnme = customer.pscifnme
            let sales_type = await common.retrieveSpecificGenCodes(req, 'CONSTS', obj.pscontyp);
            obj.pscontypdsc = sales_type && sales_type.prgedesc ? sales_type.prgedesc : '';
            let status = await common.retrieveSpecificGenCodes(req, 'CTXSTS', obj.psconsts);
            obj.psconstsdsc = status && status.prgedesc ? status.prgedesc : '';
            let product = await psprdpar.findOne({ where: { psprdcde: obj.psprdcde }, raw: true })
            obj.psprddsc = product && product.psprddsc ? product.psprddsc : '';

        } else if (rpt_type === "VHCH") {
            let contract = await psconmas.findOne({ where: { psconuid: obj.psconuid }, raw: true })
            obj.psconesd = await common.formatDate(contract.psconesd, "-")
            // if (obj.pscomtyp === "P") {

            let member = await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true })
            obj.title = member.psmbrtyp
            let client = await pscifmas.findOne({ where: { pscifuid: obj.pscifuid }, raw: true })
            obj.client = client.pscifnme
            // } else if (obj.pscomtyp === "O") {
            //     obj.title = "OR"
            //     let salesPerson = await psmbrprf.findOne({ where: { psmbruid: contract.psmbruid }, raw: true })
            //     obj.salesPerson = salesPerson.psmbrnme
            // }
            obj.salesAmount = contract.psconamt
            let balance = await psconcmb.findOne({ where: { psconuid: obj.psconuid, }, raw: true })
            if (balance) {
                obj.onHoldFreq = parseFloat(balance.pscompec)
                obj.totalOnHold = parseFloat(balance.pscomamt)
                obj.payAmount = commission.pscomamt - balance.pscomamt
                obj.paid = commission.pscomamt - balance.pscomamt
            }

            obj.psprdcde = contract.psprdcde
        } else if (rpt_type === "SALES") {
            obj.no = i + 1
            let member = await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true })
            obj.psmbrnme = member.psmbrnme
            if (!obj.pscomamt) obj.pscomamt = "0.00"
            else obj.pscomamt = await common.formatDecimal(parseFloat(obj.pscomamt))
            let products = await psprdpar.findAll({ raw: true })
            for (var j = 0; j < products.length; j++) {
                obj[products[j].psprdcde] = await psconmas.count('psconamt', { where: { psmbruid: obj.psmbruid, psprdcde: products[j].psprdcde, pscomtyp: "P", ...option }, raw: true })
            }
        }


        newRows.push(obj);




    }

    if (rpt_type === "VHCH") {
        for (var i = 0; i < rows2.length; i++) {

            let obj = {}
            let contract = await psconmas.findOne({ where: { psconuid: obj.psconuid }, raw: true })
            obj.psconesd = await common.formatDate(contract.psconesd, "-")
            // if (obj.pscomtyp === "P") {

            let member = await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true })
            obj.title = member.psmbrtyp

            let salesMember = await psmbrprf.findOne({ where: { psmbruid: obj.psmbruid }, raw: true })

            if (salesMember) obj.salesPerson = salesMember.psmbrnme

            obj.pscompec = common.formatDecimal(parseFloat(obj.pscompec))
            obj.pscomamt = common.formatDecimal(parseFloat(obj.pscomamt))
            obj.psprdcde = contract.psprdcde

            // } else if (obj.pscomtyp === "O") {
            //     obj.title = "OR"
            //     let salesPerson = await psmbrprf.findOne({ where: { psmbruid: contract.psmbruid }, raw: true })
            //     obj.salesPerson = salesPerson.psmbrnme
            // }
            obj.salesAmount = contract.psconamt
            let balance = await psconcmb.findOne({ where: { psconuid: obj.psconuid, }, raw: true })
            if (balance) {
                obj.onHoldFreq = parseFloat(balance.pscompec)
                obj.totalOnHold = parseFloat(balance.pscomamt)
                obj.payAmount = commission.pscomamt - balance.pscomamt
                obj.paid = commission.pscomamt - balance.pscomamt
            }

            newRows2.push(obj)
        }
    }
    // Write to Excel
    let header = [
    ];

    let header2 = []

    if (rpt_type == "AGT") {
        header = [
            { id: 'psmbruid', title: 'Agent ID' },
            { id: 'psmbrtypdsc', title: 'Designation' },
            { id: 'psmbrtad', title: 'Agent Start Date' },
            { id: 'psaplrcb', title: 'Recruited By' },
            { id: 'psaplnme', title: 'Full Name' },
            { id: 'psaplnnm', title: 'Nick Name' },
            { id: 'psaplidt', title: 'ID Type' },
            { id: 'psaplidn', title: 'ID Number' },
            { id: 'psmbrtypdsc', title: 'Agent Class' },
            { id: 'psapldob', title: 'DOB / Incorporation' },
            { id: 'psaplacddsc', title: 'Academic Qualification' },
            { id: 'psaplcop', title: 'Current Occupation' },
            { id: 'psaplicn', title: 'Income Tax Number' },
            { id: 'psadrad1', title: 'Registered Address Line 1' },
            { id: 'psadrad2', title: 'Registered Address Line 2' },
            { id: 'psadradp', title: 'Postcode' },
            { id: 'psadradc', title: 'City' },
            { id: 'psadradsdsc', title: 'State' },
            { id: 'psaplphn', title: 'Handphone No' },
            { id: 'psbnknmedsc', title: 'Bank Name' },
            { id: 'psbnkacn', title: 'Bank Account No.' },
            { id: 'psbnkhol', title: 'Bank Account Name' },
        ]
    } else if (rpt_type === "COM") {
        header = [
            { id: 'no', title: '' },
            { id: 'personal', title: 'Personal' },
            { id: 'submission_personal', title: 'Submission' },
            { id: 'pscompec', title: 'Level %' },
            { id: 'personal_total', title: 'Personal (RM)' },
            // { id: 'overriding', title: 'Over-Riding' },
            { id: 'submission_group', title: 'Submission' },
            { id: 'or_percentage', title: 'OR %' },
            { id: 'overriding', title: 'OR (RM)' },
            { id: 'submission_group', title: 'Net Comm.' },
            { id: 'comm_hold', title: 'Comm. Hold' },
            { id: 'comm_pay', title: 'Comm. Pay' },
        ]
    } else if (rpt_type === "SUB") {
        header = [
            { id: 'no', title: 'No.' },
            { id: 'psconsbd', title: 'Submission Date' },
            { id: 'psconesd', title: 'Deal Date' },
            { id: 'agent', title: 'Agent' },
            { id: 'pscifnme', title: 'Clients / Settlor' },
            { id: 'psconamt', title: 'Sales Amount' },
            { id: 'pscomtrc', title: 'Trust Deed (Courier) Received' },
            { id: 'pscomtrn', title: 'Trust Deed (Courier) Returned' },
        ]
    } else if (rpt_type === "CLIENT") {
        header = [
            { id: 'pscifidt', title: 'Customer ID Type' },
            { id: 'pscifidn', title: 'Customer ID Number' },
            { id: 'pscifphn', title: 'Customer Contact Number' },
            { id: 'psciftyp', title: 'Customer Class' },
            { id: 'pscifuid', title: 'Customer No.' },
            { id: 'pscifeml', title: 'Email Address' },
            // { id: 'pscifrmk', title: 'Extra Remarks' },
            { id: 'pscifnme', title: 'Customer Name' },
            { id: 'pscontypdsc', title: 'Sales Type' },
            { id: 'psconstsdsc', title: 'Status' },
            { id: 'psprdcde', title: 'Product Code' },
            { id: 'createdAt', title: 'Submission Date' },
            { id: 'psconesd', title: 'Deal Date' },
            { id: 'pscifnme', title: 'Contract Amount' },
            { id: 'psconexd', title: 'Maturity Date' },
            { id: 'pscomtna', title: 'Trust Deed Agreement No.' },
            { id: 'pscomtrc', title: 'Trust Deed Receive Date' },
            { id: 'pscontrn', title: 'Trust Deed Agreement No.' },
            { id: 'psconrmk', title: 'Remarks' },
            { id: 'psmbruid', title: 'Agent ID' },
        ]
    } else if (rpt_type === "VHCH") {
        header = [
            { id: 'no', title: 'No.' },
            { id: 'psmbrtyp', title: 'Title' },
            { id: 'psconesd', title: 'Deal Date' },
            { id: 'client', title: 'Client' },
            { id: 'salesAmount', title: 'Sales Amount' },
            { id: 'pscompec', title: 'Comm %' },
            { id: 'pscomamt', title: 'Comm Amount' },
            { id: 'psprdcde', title: 'Comm Pay Details' },
            { id: 'onHoldFreq', title: 'Comm On Hold Frequency' },
            { id: 'totalOnHold', title: 'Total On Hold' },
            { id: 'payAmount', title: 'Pay Amount' },
            { id: 'paid', title: 'Paid' },

        ]

        header2 = [
            { id: 'no', title: 'No.' },
            { id: 'pscomtyp', title: 'Type' },
            { id: 'psconesd', title: 'Deal Date' },
            { id: 'salesPerson', title: 'Sales Person' },
            { id: 'salesAmount', title: 'Sales Amount' },
            { id: 'pscompec', title: 'Incentive %' },
            { id: 'pscomamt', title: 'Incentive Amt' },
            { id: 'psprdcde', title: 'Incentive Pay Details' },
            { id: 'onHoldFreq', title: 'Comm On Hold Frequency' },
            { id: 'totalOnHold', title: 'Total On Hold' },
            { id: 'payAmount', title: 'Pay Amount' },
            { id: 'paid', title: 'Paid' },

        ]

    } else if (rpt_type === "SALES") {
        let products = await psprdpar.findAll({ raw: true })
        header = [
            { id: 'no', title: 'No.' },
            { id: 'psmbrnme', title: 'Name' },
            { id: 'psconamt', title: 'Submission' },
        ]

        for (var j = 0; j < products.length; j++) {
            header.push({ id: products[j].psprdcde, title: products[j].psprdcde })
        }

        header.push({ id: 'remarks', title: 'Remarks' })
    }
    // let report_type = await common.retrieveSpecificGenCodes(req, "RPTTYPE", rpt_type);
    let report_type = await common.retrieveSpecificGenCodes(null, 'RPTTYPE', rpt_type);

    if (!start_date || _.isNaN(start_date.getTime())) start_date = new Date();
    if (!end_date || _.isNaN(end_date.getTime())) end_date = new Date();

    let dd_start = start_date.getDate();
    let mm_start = start_date.getMonth() + 1;
    let yy_start = start_date.getFullYear().toString().substring(-2);
    let dd_end = end_date.getDate();
    let mm_end = end_date.getMonth() + 1;
    let yy_end = end_date.getFullYear().toString().substring(-2);
    let month_desc = await formatMonth(parseInt(month) - 1, "S");

    let filename = "";//rpt_type + "_" + short.uuid() + ".csv";

    if (type == "M") filename = "" + report_type.prgedesc + "-" + month_desc;
    else if (type == "Y") filename = "" + report_type.prgedesc + "-" + year;
    else if (type == "R")
        filename = "" + report_type.prgedesc + "-" +
            yy_start + _.padStart(mm_start, '2', '0') + _.padStart(dd_start, '2', '0') + "-" +
            yy_end + _.padStart(mm_end, '2', '0') + _.padStart(dd_end, '2', '0');
    else filename = "" + report_type.prgedesc;

    let running_number = 1;
    let dup_check = await prrpthis.findOne({
        where: {
            prrptnme: filename + "-" + running_number + ".csv"
        }, raw: true
    });
    while (dup_check) {
        running_number++;
        dup_check = await prrpthis.findOne({
            where: {
                prrptnme: filename + "-" + running_number + ".csv"
            }, raw: true
        });
    }
    filename = filename + "-" + running_number + ".csv";

    let rpthis = '';
    // // Write to Report Table
    await prrpthis.create({
        prrptnme: filename,
        prrpttyp: rpt_type,
        prrptgdt: new Date(),
        prrptsts: 'P',
        prrptusr: req.user.psusrunm
    }).then(data => {
        rpthis = data.get({ plain: true });
    });

    let date = ''
    if (type == "M") date = await formatMonth(parseInt(month) - 1, "F");
    else if (type == "Y") date = year;
    else if (type == "R")
        date =
            yy_start + '/' + _.padStart(mm_start, '2', '0') + '/' + _.padStart(dd_start, '2', '0') + " - " +
            yy_end + '/' + _.padStart(mm_end, '2', '0') + '/' + _.padStart(dd_end, '2', '0');

    console.log("FITLERSSSSS\n\n\n\n\n", filters)
    common.writeReport(req, header, newRows, rpthis, filename, type, date, "CSV", null, header2, newRows2, filters).catch(err => {
        console.log(err);
    });


    return returnSuccessMessage(req, 200, "REQUESTSUBMITTED", res);
    // } return returnSuccessMessage(req, 200, "REQUESTSUBMITTED", res);
}

exports.list = async (req, res) => {
    let limit = 10;
    if (req.query.limit) limit = req.query.limit;

    let from = 0;
    if (!req.query.page) from = 0;
    else from = parseInt(req.query.page) * parseInt(limit);

    let option = {};
    if (req.query.prrpttyp && !_.isEmpty(req.query.prrpttyp)) option.prrpttyp = req.query.prrpttyp;
    option.prrptusr = req.user.psusrunm
    const { count, rows } = await prrpthis.findAndCountAll({
        limit: parseInt(limit),
        offset: from,
        where: option,
        raw: true,
        attributes: {
            exclude: ['createdAt', 'updatedAt', 'prcrtusr', 'prmntusr']
        }, order: [['createdAt', 'desc']]
    });

    let newRows = [];
    for (var i = 0; i < rows.length; i++) {
        let obj = rows[i];

        if (!_.isEmpty(obj.prrpttyp)) {
            let rpttyp = await common.retrieveSpecificGenCodes(req, 'RPTTYPE', obj.prrpttyp);
            obj.prrpttypdsc = rpttyp && rpttyp.prgedesc ? rpttyp.prgedesc : '';
        }

        if (!_.isEmpty(obj.prrptsts)) {
            let rptsts = await common.retrieveSpecificGenCodes(req, 'RPTSTS', obj.prrptsts);
            obj.prrptstsdsc = rptsts && rptsts.prgedesc ? rptsts.prgedesc : '';
        }

        if (!_.isEmpty(obj.prrptusr)) {
            let rptusr = await psusrprf.findOne({
                where: {
                    psusrunm: obj.prrptusr
                }, raw: true
            });
            if (rptusr) obj.prrptusrdsc = rptusr.psusrnam;
            else obj.prrptusrdsc = obj.prrptusr;
        }

        obj.prrptgdt = await common.convertDate(obj.prrptgdt);
        let newDate = new Date();
        newDate = await common.convertDate(newDate, 'yyyy-MM-dd');
        let fileName = obj.prrpttyp + '-' + newDate + '.csv';
        obj.prrptnme2 = fileName;
        newRows.push(obj);
    }

    if (count > 0) return returnSuccess(200, { total: count, data: newRows }, res);
    else return returnSuccess(200, { total: 0, data: [] }, res);
}

exports.download = async (req, res) => {
    let filename = req.query.filename ? req.query.filename : '';
    if (!filename || filename == '') return returnError(req, 500, "RECORDIDISREQUIRED", res);

    prrpthis.findOne({
        where: {
            prrptnme: filename
        }, raw: true
    }).then(async rpt => {
        if (rpt) {
            let path = '';
            path = RPTPath;
            let report_type = await common.retrieveSpecificGenCodes(req, "RPTTYPE", rpt.prrpttyp);
            let newDate = new Date();
            newDate = await common.convertDate(newDate, 'yyyy-MM-dd');
            let file = `${path}${filename}`;
            let fileName = report_type && !_.isEmpty(report_type.prgedesc) ? report_type.prgedesc + '-' + newDate + '.csv' : rpt.prrpttyp + '-' + newDate + '.csv';
            res.setHeader('Content-type', 'text/csv');
            res.download(file, fileName);
        } else return returnError(req, 500, "NORECORDFOUND", res);
    }).catch(err => {
        console.log(err);
        return returnError(req, 500, "UNEXPECTEDERROR", res);
    });


}

async function formatMonth(month, type) {
    return new Promise((resolve, reject) => {
        let month_string = "";
        switch (month) {
            case 0:
                if (type == "F")
                    month_string = "January";
                else
                    month_string = "Jan";
                break;
            case 1:
                if (type == "F")
                    month_string = "February";
                else
                    month_string = "Feb";
                break;
            case 2:
                if (type == "F")
                    month_string = "March";
                else
                    month_string = "Mar";
                break;
            case 3:
                if (type == "F")
                    month_string = "April";
                else
                    month_string = "Apr";
                break;
            case 4:
                month_string = "May";
                break;
            case 5:
                if (type == "F") month_string = "June";
                else
                    month_string = "Jun";
                break;
            case 6:
                if (type == "F") month_string = "July";
                else
                    month_string = "Jul";
                break;
            case 7:
                if (type == "F") month_string = "August";
                else
                    month_string = "Aug";
                break;
            case 8:
                if (type == "F") month_string = "September";
                else
                    month_string = "Sep";
                break;
            case 9:
                if (type == "F") month_string = "October";
                else
                    month_string = "Oct";
                break;
            case 10:
                if (type == "F") month_string = "November";
                else
                    month_string = "Nov"
                break;
            case 11:
                if (type == "F") month_string = "December";
                else
                    month_string = "Dec"
                break;
            default:
                month_string = "";
                break;
        }
        return resolve(month_string);
    })
}
const getStartAndEndDate = (year, month) => {
    const startDate = new Date(year, month - 1, 1); // Start of the month
    const endDate = new Date(year, month, 0); // End of the month
    endDate.setHours(23, 59, 59, 999); // Set time to end of the day
    return { startDate, endDate };
};

