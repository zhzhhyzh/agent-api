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
    data.psdsgtue = !isEmpty(data.psdsgtue) ? data.psdsgtue : "Y";
    data.psdsgmid = !isEmpty(data.psdsgmid) ? data.psdsgmid : "Y";
    // data.psdsgstd = !isEmpty(data.psdsgstd) ? data.psdsgstd : new Date();
    data.psdsgvfq = !isEmpty(data.psdsgvfq) ? data.psdsgvfq : "";
    data.psdsgvfv = !isEmpty(data.psdsgvfv) ? data.psdsgvfv : "";
    data.psdsgagf = !isEmpty(data.psdsgagf) ? data.psdsgagf : 0;
    data.psdsgaft = !isEmpty(data.psdsgaft) ? data.psdsgaft : "";
    data.psdsgmts = !isEmpty(data.psdsgmts) ? data.psdsgmts : 0;
    data.psdsgpre = !isEmpty(data.psdsgpre) ? data.psdsgpre : "";

    //Uplevel
    data.psdsgugs = !isEmpty(data.psdsgugs) ? data.psdsgugs : 0;
    data.psdsgups = !isEmpty(data.psdsgups) ? data.psdsgups : 0;
    data.psdsgusd = !isEmpty(data.psdsgusd) ? data.psdsgusd : 0;
    data.psdsgunr = !isEmpty(data.psdsgunr) ? data.psdsgunr : 0;
    data.psdsguss = !isEmpty(data.psdsguss) ? data.psdsguss : 0;
    data.psdsgupn = !isEmpty(data.psdsgupn) ? data.psdsgupn : 0;
    data.psdsgupr = !isEmpty(data.psdsgupr) ? data.psdsgupr : "";
    data.psdsgsst = !isEmpty(data.psdsgsst) ? data.psdsgsst : "";
    data.psdsgnst = !isEmpty(data.psdsgnst) ? data.psdsgnst : "";

    //Maintain
    data.psdsgmgs = !isEmpty(data.psdsgmgs) ? data.psdsgmgs : 0;
    data.psdsgmps = !isEmpty(data.psdsgmps) ? data.psdsgmps : 0;
    data.psdsgmsd = !isEmpty(data.psdsgmsd) ? data.psdsgmsd : 0;
    data.psdsgmnr = !isEmpty(data.psdsgmnr) ? data.psdsgmnr : 0;
    data.psdsgmss = !isEmpty(data.psdsgmss) ? data.psdsgmss : 0;
    data.psdsgmdr = !isEmpty(data.psdsgmdr) ? data.psdsgmdr : 0;
    data.psdsgmpn = !isEmpty(data.psdsgmpn) ? data.psdsgmpn : 0;
    data.psdsgmpr = !isEmpty(data.psdsgmpr) ? data.psdsgmpr : "";
    data.psdsgmpd = !isEmpty(data.psdsgmpd) ? data.psdsgmpd : 0;
    data.psdsgmmt = !isEmpty(data.psdsgmmt) ? data.psdsgmmt : "";
    data.psdsgmnt = !isEmpty(data.psdsgmnt) ? data.psdsgmnt : "";


    if (Validator.isEmpty(data.psdsgcde) && type == 'A') {
        errors.psdsgcde = "FIELDISREQUIRED";
    } else {
        if (data.psdsgcde.length > 10) errors.psdsgcde = "INVALIDVALUELENGTH&10";
    }

    if (data.psdsgpre.length > 10) errors.psdsgpre = "INVALIDVALUELENGTH&10";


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

    if (Validator.isEmpty(data.psdsgtue)) {
        errors.psdsgtue = "FIELDISREQUIRED";
    } else {
        if (data.psdsgtue.length > 10) errors.psdsgtue = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.psdsgmid)) {
        errors.psdsgmid = "FIELDISREQUIRED";
    } else {
        if (data.psdsgmid.length > 10) errors.psdsgmid = "INVALIDVALUELENGTH&10";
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

    //Uplevel
    if (data.psdsgtue === "Y") {
        // Validate psdsgsst
        if (Validator.isEmpty(data.psdsgsst)) {
            errors.psdsgsst = "FIELDISREQUIRED";
        } else if (data.psdsgsst.length > 10) {
            errors.psdsgsst = "INVALIDVALUELENGTH&10";
        }

        // Validate psdsgnst
        if (Validator.isEmpty(data.psdsgnst)) {
            errors.psdsgnst = "FIELDISREQUIRED";
        } else if (data.psdsgnst.length > 10) {
            errors.psdsgnst = "INVALIDVALUELENGTH&10";
        }

        // Validate psdsgugs
        if (Validator.isEmpty("" + data.psdsgugs)) {
            errors.psdsgugs = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgugs))) {
            errors.psdsgugs = "INVALIDDATAVALUE";
        }

        // Validate psdsgups
        if (Validator.isEmpty("" + data.psdsgups)) {
            errors.psdsgups = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgups))) {
            errors.psdsgups = "INVALIDDATAVALUE";
        }

        // Validate psdsgusd
        if (Validator.isEmpty("" + data.psdsgusd)) {
            errors.psdsgusd = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgusd))) {
            errors.psdsgusd = "INVALIDDATAVALUE";
        }



        // Validate psdsgunr
        if (Validator.isEmpty("" + data.psdsgunr)) {
            errors.psdsgunr = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgunr))) {
            errors.psdsgunr = "INVALIDDATAVALUE";
        }

        // Validate psdsguss
        if (Validator.isEmpty("" + data.psdsguss)) {
            errors.psdsguss = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsguss))) {
            errors.psdsguss = "INVALIDDATAVALUE";
        }



        // Validate psdsgupn
        if (Validator.isEmpty("" + data.psdsgupn)) {
            errors.psdsgupn = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgupn))) {
            errors.psdsgupn = "INVALIDDATAVALUE";
        }

        // Validate psdsgupr
        if (Validator.isEmpty(data.psdsgupr)) {
            errors.psdsgupr = "FIELDISREQUIRED";
        } else if (data.psdsgupr.length > 10) {
            errors.psdsgupr = "INVALIDVALUELENGTH&10";
        }




    }


    //Maintain
    if (data.psdsgmid === "Y") {
        // Validate psdsgmmt
        if (Validator.isEmpty(data.psdsgmmt)) {
            errors.psdsgmmt = "FIELDISREQUIRED";
        } else if (data.psdsgmmt.length > 10) {
            errors.psdsgmmt = "INVALIDVALUELENGTH&10";
        }

        // Validate psdsgmnt
        if (Validator.isEmpty(data.psdsgmnt)) {
            errors.psdsgmnt = "FIELDISREQUIRED";
        } else if (data.psdsgmnt.length > 10) {
            errors.psdsgmnt = "INVALIDVALUELENGTH&10";
        }

        // Validate psdsgmgs
        if (Validator.isEmpty("" + data.psdsgmgs)) {
            errors.psdsgmgs = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmgs))) {
            errors.psdsgmgs = "INVALIDDATAVALUE";
        }

        // Validate psdsgmps
        if (Validator.isEmpty("" + data.psdsgmps)) {
            errors.psdsgmps = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmps))) {
            errors.psdsgmps = "INVALIDDATAVALUE";
        }

        // Validate psdsgmsd
        if (Validator.isEmpty("" + data.psdsgmsd)) {
            errors.psdsgmsd = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmsd))) {
            errors.psdsgmsd = "INVALIDDATAVALUE";
        }

        // Validate psdsgmnr
        if (Validator.isEmpty("" + data.psdsgmnr)) {
            errors.psdsgmnr = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmnr))) {
            errors.psdsgmnr = "INVALIDDATAVALUE";
        }

        // Validate psdsgmss
        if (Validator.isEmpty("" + data.psdsgmss)) {
            errors.psdsgmss = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmss))) {
            errors.psdsgmss = "INVALIDDATAVALUE";
        }

        // Validate psdsgmdr
        if (Validator.isEmpty("" + data.psdsgmdr)) {
            errors.psdsgmdr = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmdr))) {
            errors.psdsgmdr = "INVALIDDATAVALUE";
        }

        // Validate psdsgmpn
        if (Validator.isEmpty("" + data.psdsgmpn)) {
            errors.psdsgmpn = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmpn))) {
            errors.psdsgmpn = "INVALIDDATAVALUE";
        }

        // Validate psdsgmpr
        if (Validator.isEmpty(data.psdsgmpr)) {
            errors.psdsgmpr = "FIELDISREQUIRED";
        } else if (data.psdsgmpr.length > 10) {
            errors.psdsgmpr = "INVALIDVALUELENGTH&10";
        }

        // Validate psdsgmpd
        if (Validator.isEmpty("" + data.psdsgmpd)) {
            errors.psdsgmpd = "FIELDISREQUIRED";
        } else if (isNaN(parseInt(data.psdsgmpd))) {
            errors.psdsgmpd = "INVALIDDATAVALUE";
        }


    }


    return {
        errors,
        isValid: isEmpty(errors),
    };
};
