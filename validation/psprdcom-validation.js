const Validator = require("validator");
const isEmpty = require("./is-empty");
const _ = require("lodash");

module.exports = function validatePsprdcom(data, type) {
    let errors = {};
    data.psprdcde = !isEmpty(data.psprdcde) ? data.psprdcde : "";
    data.pscomstp = !isEmpty(data.pscomstp) ? data.pscomstp : "N";
    data.pscomdsg = !isEmpty(data.pscomdsg) ? data.pscomdsg : "";
    data.pscomfyr = !isEmpty(data.pscomfyr) ? data.pscomfyr : 0;
    data.pscomsyr = !isEmpty(data.pscomsyr) ? data.pscomsyr : 0;
    data.pscomtyr = !isEmpty(data.pscomtyr) ? data.pscomtyr : 0;

    data.pscomofy = !isEmpty(data.pscomofy) ? data.pscomofy : 0;
    data.pscomosy = !isEmpty(data.pscomosy) ? data.pscomosy : 0;
    data.pscomoty = !isEmpty(data.pscomoty) ? data.pscomoty : 0;
    data.pscomefd = !isEmpty(data.pscomefd) ? data.pscomefd : new Date();
    data.pscomsts = !isEmpty(data.pscomsts) ? data.pscomsts : "Y";
    data.pscombbn = !isEmpty(data.pscombbn) ? data.pscombbn : "N";
    data.pscomftc = !isEmpty(data.pscomftc) ? data.pscomftc : '';
    data.pscomstc = !isEmpty(data.pscomstc) ? data.pscomstc : '';
    data.pscomttc = !isEmpty(data.pscomttc) ? data.pscomttc : '';
    data.pscomoct = !isEmpty(data.pscomoct) ? data.pscomoct : '';
    data.pscomost = !isEmpty(data.pscomost) ? data.pscomost : '';
    data.pscomott = !isEmpty(data.pscomott) ? data.pscomott : '';
    data.pscombbp = !isEmpty(data.pscombbp) ? data.pscombbp : 0;
    data.pscombbt = !isEmpty(data.pscombbt) ? data.pscombbt : '';



    // data.pscomstd = !isEmpty(data.pscomstd) ? data.pscomstd : new Date();

    if (Validator.isEmpty(data.psprdcde)) {
        errors.psprdcde = "FIELDISREQUIRED";
    } else {
        if (data.psprdcde.length > 10) errors.psprdcde = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.pscomstp)) {
        errors.pscomstp = "FIELDISREQUIRED";
    } else {
        if (data.pscomstp.length > 10) errors.pscomstp = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.pscomdsg)) {
        errors.pscomdsg = "FIELDISREQUIRED";
    } else {
        if (data.pscomdsg.length > 10) errors.pscomdsg = "INVALIDVALUELENGTH&10";
    }

    if (data.pscomsts == "Y") {
        if (!Validator.isEmpty("" + data.pscomfyr) && isNaN(parseInt(data.pscomfyr)))
            errors.pscomfyr = "INVALIDDATAVALUE";
        else if (data.pscomfyr <= 0) errors.pscomfyr = "Amount must be grater than 0";
        if (Validator.isEmpty(data.pscomftc)) {
            errors.pscomftc = "FIELDISREQUIRED";
        } else {
            if (data.pscomftc.length > 25) errors.pscomftc = "INVALIDVALUELENGTH&25";

        }
    } else {
        if (!Validator.isEmpty("" + data.pscomfyr) && isNaN(parseInt(data.pscomfyr))) {
            errors.pscomfyr = "INVALIDDATAVALUE";
            if (Validator.isEmpty(data.pscomftc)) {
                errors.pscomftc = "FIELDISREQUIRED";
            } else {
                if (data.pscomftc.length > 25) errors.pscomftc = "INVALIDVALUELENGTH&25";

            }
        }
    }

    if (!Validator.isEmpty("" + data.pscomsyr) && isNaN(parseInt(data.pscomsyr))) {
        errors.pscomsyr = "INVALIDDATAVALUE";
        if (Validator.isEmpty(data.pscomstc)) {
            errors.pscomstc = "FIELDISREQUIRED";
        } else {
            if (data.pscomstc.length > 25) errors.pscomstc = "INVALIDVALUELENGTH&25";

        }
    }

    if (!Validator.isEmpty("" + data.pscomtyr) && isNaN(parseInt(data.pscomtyr))) {
        errors.pscomtyr = "INVALIDDATAVALUE";

        if (Validator.isEmpty(data.pscomttc)) {
            errors.pscomttc = "FIELDISREQUIRED";
        } else {
            if (data.pscomttc.length > 25) errors.pscomttc = "INVALIDVALUELENGTH&25";

        }

    }
    if (!Validator.isEmpty("" + data.pscomofy) && isNaN(parseInt(data.pscomofy))) {
        errors.pscomofy = "INVALIDDATAVALUE";
        if (Validator.isEmpty(data.pscomoct)) {
            errors.pscomoct = "FIELDISREQUIRED";
        } else {
            if (data.pscomoct.length > 25) errors.pscomoct = "INVALIDVALUELENGTH&25";

        }
    }

    if (!Validator.isEmpty("" + data.pscomosy) && isNaN(parseInt(data.pscomosy))) {
        errors.pscomosy = "INVALIDDATAVALUE";
        if (Validator.isEmpty(data.pscomost)) {
            errors.pscomost = "FIELDISREQUIRED";
        } else {
            if (data.pscomost.length > 25) errors.pscomost = "INVALIDVALUELENGTH&25";

        }
    }

    if (!Validator.isEmpty("" + data.pscomoty) && isNaN(parseInt(data.pscomoty))) {
        errors.pscomoty = "INVALIDDATAVALUE";
        if (Validator.isEmpty(data.pscomott)) {
            errors.pscomott = "FIELDISREQUIRED";
        } else {
            if (data.pscomott.length > 25) errors.pscomott = "INVALIDVALUELENGTH&25";

        }
    }


    if (Validator.isEmpty(data.pscomsts)) {
        errors.pscomsts = "FIELDISREQUIRED";
    } else {
        if (data.pscomsts.length > 10) errors.pscomsts = "INVALIDVALUELENGTH&10";
    }

    if (Validator.isEmpty(data.pscombbn)) {
        errors.pscombbn = "FIELDISREQUIRED";
    } else {
        if (data.pscombbn.length > 10) errors.pscombbn = "INVALIDVALUELENGTH&10";
        if (data.pscombbn == 'Y') {
            if (!Validator.isEmpty("" + data.pscombbp) && isNaN(parseInt(data.pscombbp)))
                errors.pscombbp = "INVALIDDATAVALUE";
            else if (data.pscombbp <= 0) errors.pscombbp = "Amount must be grater than 0";
            if (Validator.isEmpty(data.pscombbt)) {
                errors.pscombbt = "FIELDISREQUIRED";
            } else {
                if (data.pscombbt.length > 25) errors.pscombbt = "INVALIDVALUELENGTH&25";

            }
        }
    }

    if (!Validator.isEmpty('' + data.pscomefd)) {
        // Validate it is a valid date
        let newDate = new Date(data.pscomefd);
        if (!(newDate instanceof Date) || isNaN(newDate)) {
            errors.pscomefd = 'INVALIDDATAVALUE';
        }

        // else {
        //     // Validate it is not a future date
        //     let currentDate = new Date();
        //     if (newDate > currentDate) {
        //       errors.pscomefd = 'FUTUREDATE';
        //     }
        //   }
    } else {
        if (type == 'C') errors.pscomefd = "FIELDISREQUIRED";
    }

    // if (!Validator.isEmpty('' + data.pscomstd)) {
    //     // Validate it is a valid date
    //     let newDate = new Date(data.pscomstd);
    //     if (!(newDate instanceof Date) || isNaN(newDate)) {
    //         errors.pscomstd = 'INVALIDDATAVALUE';
    //     }

    //     // else {
    //     //     // Validate it is not a future date
    //     //     let currentDate = new Date();
    //     //     if (newDate > currentDate) {
    //     //       errors.pscomstd = 'FUTUREDATE';
    //     //     }
    //     //   }
    // } else {
    //     if (type == 'C') errors.pscomstd = "FIELDISREQUIRED";
    // }

    return {
        errors,
        isValid: isEmpty(errors),
    };
};
