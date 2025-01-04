const Validator = require("validator");
const isEmpty = require("./is-empty");
const _ = require("lodash");

module.exports = function validatePsddtpar(data, type) {
    let errors = {};
    data.psddtmnt = !isEmpty(data.psddtmnt) ? parseInt(data.psddtmnt) : 0;
    data.psddtyer = !isEmpty(data.psddtyer) ? parseInt(data.psddtyer) : 0;
    data.psddtvl1 = !isEmpty(data.psddtvl1) ? data.psddtvl1 : "";
    data.psddtvl2 = !isEmpty(data.psddtvl2) ? data.psddtvl2 : "";

    if (Validator.isEmpty('' + data.psddtmnt) || data.psddtmnt == 0) {
        errors.psddtmnt = "FIELDISREQUIRED";
    } else if (_.isNaN(data.psddtmnt)) {
        errors.psddtmnt = "INVALIDDATAVALUE";
    } else {
        if (data.psddtmnt > 12 || data.psddtmnt < 1) errors.psddtmnt = "INVALIDDATAVALUE";
    }

    if (Validator.isEmpty('' + data.psddtyer) || data.psddtyer == 0) {
        errors.psddtyer = "FIELDISREQUIRED";
    } else if (_.isNaN(data.psddtmnt)) {
        errors.psddtmnt = "INVALIDDATAVALUE";
    } else {
        if (data.psddtyer < 1900 || data.psddtyer > 2100) errors.psddtyer = "INVALIDDATAVALUE";
    }

    if (Validator.isEmpty('' + data.psddtvl1)) {
        errors.psddtvl1 = "FIELDISREQUIRED";
    } else {
        let date = new Date(data.psddtvl1);
        if (_.isNaN(date.getTime())) errors.psddtvl1 = "INVALIDDATAVALUE";
    }

    if (Validator.isEmpty('' + data.psddtvl2)) {
        errors.psddtvl2 = "FIELDISREQUIRED";
    } else {
        let date1 = new Date(data.psddtvl1);
        let date2 = new Date(data.psddtvl2);
        if (_.isNaN(date2.getTime())) errors.psddtvl2 = "INVALIDDATAVALUE";
        else if (date2.getTime() <= date1.getTime()) errors.psddtvl2 = "INVALIDDATAVALUE";
    }

    return {
        errors,
        isValid: isEmpty(errors),
    };
};
