const Validator = require("validator");
const isEmpty = require("./is-empty");
const _ = require("lodash");

module.exports = function validatePsagtinc(data, type) {
    let errors = {};
    data.psmbruid = !isEmpty(data.psmbruid) ? data.psmbruid : "";
    data.psincdsc = !isEmpty(data.psincdsc) ? data.psincdsc : "";
    data.psinctyp = !isEmpty(data.psinctyp) ? data.psinctyp : "";
    data.psincdat = !isEmpty(data.psincdat) ? data.psincdat : "";
    data.psincamt = !isEmpty(data.psincamt) ? data.psincamt : 0;
    data.psincsts = !isEmpty(data.psincsts) ? data.psincsts : 'N';
    data.psincref = !isEmpty(data.psincref) ? data.psincref : "";
    data.psincrmk = !isEmpty(data.psincrmk) ? data.psincrmk : "";


    if (Validator.isEmpty(data.psmbruid)) {
        errors.psmbruid = "FIELDISREQUIRED";
    } else {
        if (data.psmbruid.length > 255) errors.psmbruid = "INVALIDVALUELENGTH&255";
    }
    if (Validator.isEmpty(data.psincdsc)) {
        errors.psincdsc = "FIELDISREQUIRED";
    } else {
        if (data.psincdsc.length > 255) errors.psincdsc = "INVALIDVALUELENGTH&255";
    }

    if (Validator.isEmpty(data.psinctyp)) {
        errors.psinctyp = "FIELDISREQUIRED";
    } else {
        if (data.psinctyp.length > 10) errors.psinctyp = "INVALIDVALUELENGTH&10";
    }

    if (!Validator.isEmpty('' + data.psincdat)) {
        // Validate it is a valid date
        let newDate = new Date(data.psincdat);
        if (!(newDate instanceof Date) || isNaN(newDate)) {
            errors.psincdat = 'INVALIDDATAVALUE';
        }
    } else {
        errors.psincdat = "FIELDISREQUIRED";
    }

    if (Validator.isEmpty('' + data.psincamt)) {
        errors.psincamt = "FIELDISREQUIRED";
    }
    else if (parseFloat(data.psincamt) < 0) errors.psincamt = 'INVALIDDATAVALUE';

    if (Validator.isEmpty(data.psincsts)) {
        errors.psincsts = "FIELDISREQUIRED";
    } else {
        if (data.psincsts.length > 10) errors.psincsts = "INVALIDVALUELENGTH&10";
    }




    return {
        errors,
        isValid: isEmpty(errors),
    };
};
