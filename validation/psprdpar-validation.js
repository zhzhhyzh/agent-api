const Validator = require("validator");
const isEmpty = require("./is-empty");
const _ = require("lodash");

module.exports = function validatePsprdpar(data, type) {
    let errors = {};
    data.psprdcde = !isEmpty(data.psprdcde) ? data.psprdcde : "";
    data.psprddsc = !isEmpty(data.psprddsc) ? data.psprddsc : "";
    data.psprdccr = !isEmpty(data.psprdccr) ? data.psprdccr : "";
    data.psprdiss = !isEmpty(data.psprdiss) ? data.psprdiss : "";
    data.psprddmg = !isEmpty(data.psprddmg) ? data.psprddmg : "";
    data.psprdmin = !isEmpty(data.psprdmin) ? data.psprdmin : 0;
    data.psprdmul = !isEmpty(data.psprdmul) ? data.psprdmul : 0;
    data.psprdfdz = !isEmpty(data.psprdfdz) ? data.psprdfdz : 0;
    data.psprdpmd = !isEmpty(data.psprdpmd) ? data.psprdpmd : "";
    data.psprdten = !isEmpty(data.psprdten) ? data.psprdten : 0;
    data.psprdoa1 = !isEmpty(data.psprdoa1) ? data.psprdoa1 : "";
    data.psprdoa2 = !isEmpty(data.psprdoa2) ? data.psprdoa2 : "";
    data.psprdoa3 = !isEmpty(data.psprdoa3) ? data.psprdoa3 : "";
    data.psprdoa4 = !isEmpty(data.psprdoa4) ? data.psprdoa4 : "";
    data.psprdopc = !isEmpty(data.psprdopc) ? data.psprdopc : "";
    data.psprdoct = !isEmpty(data.psprdoct) ? data.psprdoct : "";
    data.psprdost = !isEmpty(data.psprdost) ? data.psprdost : "";
    data.psprdocn = !isEmpty(data.psprdocn) ? data.psprdocn : "";
    data.psprdotl = !isEmpty(data.psprdotl) ? data.psprdotl : "";
    data.psprdoex = !isEmpty(data.psprdoex) ? data.psprdoex : "";
    data.psprdoem = !isEmpty(data.psprdoem) ? data.psprdoem : "";
    data.psprdows = !isEmpty(data.psprdows) ? data.psprdows : "";
    data.psprddac = !isEmpty(data.psprddac) ? data.psprddac : "";
    data.psprdda2 = !isEmpty(data.psprdda2) ? data.psprdda2 : "";
    data.psprddtp = !isEmpty(data.psprddtp) ? data.psprddtp : "";
    data.psprdsdd = !isEmpty(data.psprdsdd) ? data.psprdsdd : "";
    // data.psprdefd = !isEmpty(data.psprdefd) ? data.psprdefd : new Date();

    if (Validator.isEmpty(data.psprdcde)) {
        errors.psprdcde = "FIELDISREQUIRED";
    } else {
        if (data.psprdcde.length > 10) errors.psprdcde = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.psprddsc)) {
        errors.psprddsc = "FIELDISREQUIRED";
    } else {
        if (data.psprddsc.length > 255) errors.psprddsc = "INVALIDVALUELENGTH&255";
    }

    if (Validator.isEmpty(data.psprdccr)) {
        errors.psprdccr = "FIELDISREQUIRED";
    } else {
        if (data.psprdccr.length > 10) errors.psprdccr = "INVALIDVALUELENGTH&10";
    }

    // if (!Validator.isEmpty('' + data.psprdiss)) {
    //     // Validate it is a valid date
    //     let newDate = new Date(data.psprdiss);
    //     if (!(newDate instanceof Date) || isNaN(newDate)) {
    //         errors.psprdiss = 'INVALIDDATAVALUE';
    //     }

    //     // else {
    //     //     // Validate it is not a future date
    //     //     let currentDate = new Date();
    //     //     if (newDate > currentDate) {
    //     //       errors.psprdiss = 'FUTUREDATE';
    //     //     }
    //     //   }
    // } else {
    //     if (type == 'C') errors.psprdiss = "FIELDISREQUIRED";
    // }

    if (Validator.isEmpty(data.psprdiss)) {
        errors.psprdiss = "FIELDISREQUIRED";
    } else {
        if (data.psprdiss.length > 255) errors.psprdiss = "INVALIDVALUELENGTH&255";
    }

    if (data.psprddmg.length > 255) errors.psprddmg = "INVALIDVALUELENGTH&255";


    if (!Validator.isEmpty("" + data.psprdmin) && isNaN(parseInt(data.psprdmin)))
        errors.psprdmin = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psprdmul) && isNaN(parseInt(data.psprdmul)))
        errors.psprdmul = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psprdten) && isNaN(parseInt(data.psprdten)))
        errors.psprdten = "INVALIDDATAVALUE";

    if (!Validator.isEmpty("" + data.psprdfsz) && isNaN(parseInt(data.psprdfsz)))
        errors.psprdfsz = "INVALIDDATAVALUE";


    if (Validator.isEmpty(data.psprdpmd)) {
        errors.psprdpmd = "FIELDISREQUIRED";
    } else {
        if (data.psprdpmd.length > 10) errors.psprdpmd = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.psprdoa1)) {
        errors.psprdoa1 = "FIELDISREQUIRED";
    } else {
        if (data.psprdoa1.length > 255) errors.psprdoa1 = "INVALIDVALUELENGTH&255";
    }


    if (data.psprdoa2.length > 255) errors.psprdoa2 = "INVALIDVALUELENGTH&255";
    if (data.psprdoa3.length > 255) errors.psprdoa3 = "INVALIDVALUELENGTH&255";
    if (data.psprdoa4.length > 255) errors.psprdoa4 = "INVALIDVALUELENGTH&255";

    if (Validator.isEmpty(data.psprdopc)) {
        errors.psprdopc = "FIELDISREQUIRED";
    } else {
        if (data.psprdopc.length > 255) errors.psprdopc = "INVALIDVALUELENGTH&255";
    }
    if (Validator.isEmpty(data.psprdoct)) {
        errors.psprdoct = "FIELDISREQUIRED";
    } else {
        if (data.psprdoct.length > 255) errors.psprdoct = "INVALIDVALUELENGTH&255";
    }

    if (Validator.isEmpty(data.psprdost)) {
        errors.psprdost = "FIELDISREQUIRED";
    } else {
        if (data.psprdost.length > 10) errors.psprdost = "INVALIDVALUELENGTH&10";
    }
    if (Validator.isEmpty(data.psprdocn)) {
        errors.psprdocn = "FIELDISREQUIRED";
    } else {
        if (data.psprdocn.length > 10) errors.psprdocn = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.psprdotl)) {
        errors.psprdotl = "FIELDISREQUIRED";
    } else {
        if (data.psprdotl.length > 255) errors.psprdotl = "INVALIDVALUELENGTH&255";
    }

    // if (Validator.isEmpty(data.psprdoex)) {
    //     errors.psprdoex = "FIELDISREQUIRED";
    // } else {
        if (data.psprdoex.length > 255) errors.psprdoex = "INVALIDVALUELENGTH&255";
    // }

    if (Validator.isEmpty(data.psprdoem)) {
        errors.psprdoem = "FIELDISREQUIRED";
    } else {
        if (data.psprdoem.length > 255) errors.psprdoem = "INVALIDVALUELENGTH&255";
    }

    if (Validator.isEmpty(data.psprdows)) {
        errors.psprdows = "FIELDISREQUIRED";
    } else {
        if (data.psprdows.length > 255) errors.psprdows = "INVALIDVALUELENGTH&255";
    }


    // if (!Validator.isEmpty('' + data.psprdefd)) {
    //     // Validate it is a valid date
    //     let newDate = new Date(data.psprdefd);
    //     if (!(newDate instanceof Date) || isNaN(newDate)) {
    //         errors.psprdefd = 'INVALIDDATAVALUE';
    //     }

    //     // else {
    //     //     // Validate it is not a future date
    //     //     let currentDate = new Date();
    //     //     if (newDate > currentDate) {
    //     //       errors.psprdefd = 'FUTUREDATE';
    //     //     }
    //     //   }
    // } 
    // // else {
    // //     if (type == 'C') errors.psprdefd = "FIELDISREQUIRED";
    // // }
    if (Validator.isEmpty(data.psprdsdd)) {
        errors.psprdsdd = "FIELDISREQUIRED";
    } else {
        if (data.psprdsdd.length > 10) errors.psprdsdd = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.psprddtp)) {
        errors.psprddtp = "FIELDISREQUIRED";
    } else {
        if (data.psprddtp.length > 10) errors.psprddtp = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.psprddac)) {
        errors.psprddac = "FIELDISREQUIRED";
    } else {
        if (data.psprddac.length > 10) errors.psprddac = "INVALIDVALUELENGTH&10";
    }


    // if (Validator.isEmpty(data.psprdda2)) {
    //     errors.psprdda2 = "FIELDISREQUIRED";
    // } else {
        if (data.psprdda2.length > 10) errors.psprdda2 = "INVALIDVALUELENGTH&10";
    // }




    return {
        errors,
        isValid: isEmpty(errors),
    };
};
