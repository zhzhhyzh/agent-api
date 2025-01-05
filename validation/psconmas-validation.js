const Validator = require('validator');
const isEmpty = require('./is-empty');

module.exports = function validatePsconmasInput(data, type) {
  let errors = {};

  data.psconuid = !isEmpty(data.psconuid) ? data.psconuid : '';
  data.psconsts = !isEmpty(data.psconsts) ? data.psconsts : 'N';
  data.pscontyp = !isEmpty(data.pscontyp) ? data.pscontyp : 'N';
  data.psconesd = !isEmpty(data.psconesd) ? data.psconesd : '';
  data.psconexd = !isEmpty(data.psconexd) ? data.psconexd : '';
  // data.psagtuid = !isEmpty(data.psagtuid) ? data.psagtuid : '';
  data.pscifuid = !isEmpty(data.pscifuid) ? data.pscifuid : '';
  data.psmbruid = !isEmpty(data.psmbruid) ? data.psmbruid : '';
  data.psconamt = !isEmpty(data.psconamt) ? data.psconamt : '';
  data.psprdcde = !isEmpty(data.psprdcde) ? data.psprdcde : '';
  data.psconsbd = !isEmpty(data.psconsbd) ? data.psconsbd : '';
  data.psconlcd = !isEmpty(data.psconlcd) ? data.psconlcd : '';
  data.pscomstp = !isEmpty(data.pscomstp) ? data.pscomstp : '';
  data.pscomtna = !isEmpty(data.pscomtna) ? data.pscomtna : '';
  data.pscomtrc = !isEmpty(data.pscomtrc) ? data.pscomtrc : null;
  data.pscomtrn= !isEmpty(data.pscomtrn) ? data.pscomtrn : null;

  // // Validate psconuid
  // if (Validator.isEmpty(data.psconuid)) {
  //   errors.psconuid = "FIELDISREQUIRED";
  // } else if (data.psconuid.length > 255) {
  //   errors.psconuid = 'INVALIDVALUELENGTH&255';
  // }

  if (Validator.isEmpty(data.pscomtna)) {
    // errors.pscomtna = "FIELDISREQUIRED";
  } else if (data.pscomtna.length > 255) {
    errors.pscomtna = 'INVALIDVALUELENGTH&255';
  }

  if (data.pscomtrc&&!Validator.isISO8601(data.pscomtrc)) {
    errors.pscomtrc = "INVALIDDATAVALUE";
  } 
  if (data.pscomtrn&&!Validator.isISO8601(data.pscomtrn)) {
    errors.pscomtrn = "INVALIDDATAVALUE";
  } 

 

  // Validate psconsts
  if (Validator.isEmpty(data.psconsts)) {
    errors.psconsts = "FIELDISREQUIRED";
  } else if (data.psconsts.length > 10) {
    errors.psconsts = 'INVALIDVALUELENGTH&10';
  }

  // Validate pscontyp
  if (!Validator.isEmpty(data.pscontyp) && data.pscontyp.length > 10) {
    errors.pscontyp = 'INVALIDVALUELENGTH&10';
  }

  // Validate psconesd
  if (Validator.isEmpty(data.psconesd)) {
    // errors.psconesd = "FIELDISREQUIRED";
  } else if (!Validator.isISO8601(data.psconesd)) {
    errors.psconesd = "INVALIDDATAVALUE";
  }

  // Validate psconexd
  if (Validator.isEmpty(data.psconexd)) {
    // errors.psconexd = "FIELDISREQUIRED";
  } else if (!Validator.isISO8601(data.psconexd)) {
    errors.psconexd = "INVALIDDATAVALUE";
  }

  // // Validate psagtuid
  // if (Validator.isEmpty(data.psagtuid)) {
  //   errors.psagtuid = "FIELDISREQUIRED";
  // } else if (data.psagtuid.length > 255) {
  //   errors.psagtuid = 'INVALIDVALUELENGTH&255';
  // }
  // Validate psagtuid
  if (Validator.isEmpty(data.psmbruid)) {
    errors.psmbruid = "FIELDISREQUIRED";
  } else if (data.psmbruid.length > 255) {
    errors.psmbruid = 'INVALIDVALUELENGTH&255';
  }
  // // Validate psagtuid
  // if (Validator.isEmpty(data.psagtuid)) {
  //   errors.psagtuid = "FIELDISREQUIRED";
  // } else if (data.psagtuid.length > 255) {
  //   errors.psagtuid = 'INVALIDVALUELENGTH&255';
  // }

  // Validate pscifuid
  if (Validator.isEmpty(data.pscifuid)&&!data.newCifInd) {
    errors.pscifuid = "FIELDISREQUIRED";
  } else if (data.pscifuid.length > 255) {
    errors.pscifuid = 'INVALIDVALUELENGTH&255';
  }

  // Validate psconamt
  if (Validator.isEmpty(''+data.psconamt)) {
    errors.psconamt = "FIELDISREQUIRED";
  } else if (!Validator.isDecimal(data.psconamt.toString(), { decimal_digits: '1,2' })) {
    errors.psconamt = 'INVALIDDECIMALFORMAT';
  }

  // Validate psprdcde
  if (Validator.isEmpty(data.psprdcde)) {
    errors.psprdcde = "FIELDISREQUIRED";
  } else if (data.psprdcde.length > 10) {
    errors.psprdcde = 'INVALIDVALUELENGTH&10';
  }
 
  if (Validator.isEmpty(data.pscomstp)) {
    errors.pscomstp = "FIELDISREQUIRED";
  } else if (data.pscomstp.length > 10) {
    errors.pscomstp = 'INVALIDVALUELENGTH&10';
  }

  // Validate psconsbd
  if (Validator.isEmpty(data.psconsbd)) {
    errors.psconsbd = "FIELDISREQUIRED";
  } else if (!Validator.isISO8601(data.psconsbd)) {
    errors.psconsbd = "INVALIDDATAVALUE";
  }

  // Validate psconlcd
  // if (Validator.isEmpty(data.psconlcd)) {
  //   errors.psconlcd = "FIELDISREQUIRED";
  // } else if (!Validator.isISO8601(data.psconlcd)) {
  //   errors.psconlcd = "INVALIDDATAVALUE";
  // }

  return {
    errors,
    isValid: isEmpty(errors)
  };
};
