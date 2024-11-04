const Validator = require("validator");
const isEmpty = require("./is-empty");
const _ = require("lodash");

module.exports = function validatePsdsgpar(data, type) {
    let errors = {};
    data.psdsgcde = !isEmpty(data.psdsgcde) ? data.psdsgcde : "";
    data.psdsgsqn = !isEmpty(data.psdsgsqn) ? data.psdsgsqn : 1;
    data.psdsgdsc = !isEmpty(data.psdsgdsc) ? data.psdsgdsc : "";
    data.psdsglds = !isEmpty(data.psdsglds) ? data.psdsglds : "";
    data.psdsgsts = !isEmpty(data.psdsgsts) ? data.psdsgsts : "Y";
    // data.psdsgstd = !isEmpty(data.psdsgstd) ? data.psdsgstd : new Date();
    data.psdsgvfq = !isEmpty(data.psdsgvfq) ? data.psdsgvfq : "";
    data.psdsgvfv = !isEmpty(data.psdsgvfv) ? data.psdsgvfv : "";
    data.psdsgagf = !isEmpty(data.psdsgagf) ? data.psdsgagf : 0;
    data.psdsgaft = !isEmpty(data.psdsgaft) ? data.psdsgaft : "";
    data.psdsgmts = !isEmpty(data.psdsgmts) ? data.psdsgmts : 0;
    data.psdsgugs = !isEmpty(data.psdsgugs) ? data.psdsgugs : 0;
    data.psdsgups = !isEmpty(data.psdsgups) ? data.psdsgups : 0;
    data.psdsgusd = !isEmpty(data.psdsgusd) ? data.psdsgusd : 0;
    data.psdsgust = !isEmpty(data.psdsgust) ? data.psdsgust : "";
    data.psdsgunr = !isEmpty(data.psdsgunr) ? data.psdsgunr : 0;
    data.psdsguss = !isEmpty(data.psdsguss) ? data.psdsguss : 0;
    data.psdsgudr = !isEmpty(data.psdsgudr) ? data.psdsgudr : 0;
    data.psdsgust = !isEmpty(data.psdsgust) ? data.psdsgust : "";
    data.psdsgudt = !isEmpty(data.psdsgudt) ? data.psdsgudt : "";
    data.psdsgupn = !isEmpty(data.psdsgupn) ? data.psdsgupn : 0;
    data.psdsgupr = !isEmpty(data.psdsgupr) ? data.psdsgupr : "";
    data.psdsgupd = !isEmpty(data.psdsgupd) ? data.psdsgupd : 0;
    data.psdsgupt = !isEmpty(data.psdsgupt) ? data.psdsgupt : "";

    if (Validator.isEmpty(data.psdsgcde) && type == 'A') {
        errors.psdsgcde = "FIELDISREQUIRED";
    } else {
        if (data.psdsgcde.length > 10) errors.psdsgcde = "INVALIDVALUELENGTH&10";
    }

    if (!Validator.isEmpty("" + data.psdsgsqn) && isNaN(parseInt(data.psdsgsqn)))
        errors.psdsgsqn = "INVALIDDATAVALUE";
    else if (data.psdsgsqn < 1) errors.psdsgsqn = "Sequence Must Greater than 0"


    if (Validator.isEmpty(data.psdsgdsc)) {
        errors.psdsgdsc = "FIELDISREQUIRED";
    } else {
        if (data.psdsgdsc.length > 255) errors.psdsgdsc = "INVALIDVALUELENGTH&255";
    }

    if (data.psdsglds.length > 255) errors.psdsglds = "INVALIDVALUELENGTH&255";


    if (Validator.isEmpty(data.psdsgsts)) {
        errors.psdsgsts = "FIELDISREQUIRED";
    } else {
        if (data.psdsgsts.length > 10) errors.psdsgsts = "INVALIDVALUELENGTH&10";
    }

    // if (!Validator.isEmpty('' + data.psdsgstd)) {
    //     // Validate it is a valid date
    //     let newDate = new Date(data.psdsgstd);
    //     if (!(newDate instanceof Date) || isNaN(newDate)) {
    //         errors.psdsgstd = 'INVALIDDATAVALUE';
    //     }

    //     // else {
    //     //     // Validate it is not a future date
    //     //     let currentDate = new Date();
    //     //     if (newDate > currentDate) {
    //     //       errors.psdsgstd = 'FUTUREDATE';
    //     //     }
    //     //   }
    // } else {
    //     if (type == 'C') errors.psdsgstd = "FIELDISREQUIRED";
    // }

    if (Validator.isEmpty(data.psdsgvfq)) {
        errors.psdsgvfq = "FIELDISREQUIRED";
    } else {
        if (data.psdsgvfq.length > 10) errors.psdsgvfq = "INVALIDVALUELENGTH&10";
    }
    if (Validator.isEmpty(data.psdsgvfv)) {
        errors.psdsgvfv = "FIELDISREQUIRED";
    } else {
        if (data.psdsgvfv.length > 10) errors.psdsgvfv = "INVALIDVALUELENGTH&10";
    }

    if (!Validator.isEmpty("" + data.psdsgagf) && isNaN(parseInt(data.psdsgagf)))
        errors.psdsgagf = "INVALIDDATAVALUE";

    if (Validator.isEmpty(data.psdsgaft)) {
        errors.psdsgaft = "FIELDISREQUIRED";
    } else {
        if (data.psdsgaft.length > 10) errors.psdsgaft = "INVALIDVALUELENGTH&10";
    }

    if (!Validator.isEmpty("" + data.psdsgmts) && isNaN(parseInt(data.psdsgmts)))
        errors.psdsgmts = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psdsgugs) && isNaN(parseInt(data.psdsgugs)))
        errors.psdsgugs = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psdsgups) && isNaN(parseInt(data.psdsgups)))
        errors.psdsgups = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psdsgusd) && isNaN(parseInt(data.psdsgusd)))
        errors.psdsgusd = "INVALIDDATAVALUE";

    if (data.psdsgust.length > 10) errors.psdsgust = "INVALIDVALUELENGTH&10";

    if (!Validator.isEmpty("" + data.psdsgunr) && isNaN(parseInt(data.psdsgunr)))
        errors.psdsgunr = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psdsguss) && isNaN(parseInt(data.psdsguss)))
        errors.psdsguss = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psdsgudr) && isNaN(parseInt(data.psdsgudr)))
        errors.psdsgudr = "INVALIDDATAVALUE";

    if (data.psdsgudt.length > 10) errors.psdsgudt = "INVALIDVALUELENGTH&10";


    if (!Validator.isEmpty("" + data.psdsgupn) && isNaN(parseInt(data.psdsgupn)))
        errors.psdsgupn = "INVALIDDATAVALUE";

    if (data.psdsgupr.length > 10) errors.psdsgupr = "INVALIDVALUELENGTH&10";

    if (!Validator.isEmpty("" + data.psdsgupd) && isNaN(parseInt(data.psdsgupd)))
        errors.psdsgupd = "INVALIDDATAVALUE";

    if (data.psdsgupt.length > 10) errors.psdsgupt = "INVALIDVALUELENGTH&10";


    return {
        errors,
        isValid: isEmpty(errors),
    };
};
