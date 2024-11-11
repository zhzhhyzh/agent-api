const Validator = require('validator');
const isEmpty = require('./is-empty');

module.exports = function validateCifmasInput(data, type) {
  let errors = {};
  data.pscifnme = !isEmpty(data.pscifnme) ? data.pscifnme : '';
  data.pscifidn = !isEmpty(data.pscifidn) ? data.pscifidn : '';
  data.pscifidt = !isEmpty(data.pscifidt) ? data.pscifidt : '';
  data.pscifphn = !isEmpty(data.pscifphn) ? data.pscifphn : '';
  data.pscifeml = !isEmpty(data.pscifeml) ? data.pscifeml : '';
  data.psciftyp = !isEmpty(data.psciftyp) ? data.psciftyp : '';

  if (Validator.isEmpty(data.pscifnme)) {
    errors.pscifnme = "FIELDISREQUIRED";
  } else {
    if (data.pscifnme.length > 255) errors.pscifnme = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.pscifidn)&&!data.newCifInd) {
    errors.pscifidn = "FIELDISREQUIRED";
  } else {
    if (data.pscifidn.length > 255) errors.pscifidn = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.pscifidt)) {
    errors.pscifidt = "FIELDISREQUIRED";
  } else {
    if (data.pscifidt.length > 255) errors.pscifidt = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.pscifphn)) {
    errors.pscifphn = "FIELDISREQUIRED";
  } else {
    if (data.pscifphn.length > 255) errors.pscifphn = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.pscifeml)) {
    errors.pscifeml = "FIELDISREQUIRED";
  } else {
    if (!Validator.isEmail(data.pscifeml)) errors.pscifeml = 'INVALIDEMAILFORMAT';
    if (data.pscifeml.length > 255) errors.pscifeml = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psciftyp)) {
    errors.psciftyp = "FIELDISREQUIRED";
  } else {
    if (data.psciftyp.length > 10) errors.psciftyp = 'INVALIDVALUELENGTH&10';
  }

  return {
    errors,
    isValid: isEmpty(errors)
  };
};
