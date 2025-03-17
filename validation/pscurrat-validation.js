const Validator = require('validator');
const isEmpty = require('./is-empty');

module.exports = function validatePscurratInput(data, type) {
  let errors = {};
  data.pscurcde = !isEmpty(data.pscurcde) ? data.pscurcde : '';
  data.pscurrat = !isEmpty(data.pscurrat) ? data.pscurrat : 0;
  data.pscursts = !isEmpty(data.pscursts) ? data.pscursts : '';
 


  if (Validator.isEmpty(data.pscurcde)) {
    errors.pscurcde = "FIELDISREQUIRED";
  } else {
    if (data.pscurcde.length > 10) errors.pscurcde = 'INVALIDVALUELENGTH&10';
  }

   if (Validator.isEmpty(''+data.pscurrat)) {
      errors.pscurrat = "FIELDISREQUIRED";
    } else if (!Validator.isDecimal(data.pscurrat.toString(), { decimal_digits: '0,5' })) {
      errors.pscurrat = 'INVALIDDECIMALFORMAT';
    }

  if (Validator.isEmpty(data.pscursts)) {
    data.pscursts = 'Y';
  } else {
    if (data.pscursts.length > 10) errors.pscursts = 'INVALIDVALUELENGTH&10';
  }

  


  return {
    errors,
    isValid: isEmpty(errors)
  }
};
