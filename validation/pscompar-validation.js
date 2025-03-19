const Validator = require('validator');
const isEmpty = require('./is-empty');

module.exports = function validatePscomparInput(data, type) {
  let errors = {};
  // data.pscomuid = !isEmpty(data.pscomuid) ? data.pscomuid : '';
  data.pscomcde = !isEmpty(data.pscomcde) ? data.pscomcde : '';
  data.pscomnme = !isEmpty(data.pscomnme) ? data.pscomnme : '';
  data.pscomsts = !isEmpty(data.pscomsts) ? data.pscomsts : '';
  data.pscomspv = !isEmpty(data.pscomspv) ? data.pscomspv : '';
  data.pscompre = !isEmpty(data.pscompre) ? data.pscompre : '';
 


  // if (Validator.isEmpty(data.pscomuid)) {
  //   errors.pscomuid = "FIELDISREQUIRED";
  // } else {
  //   if (data.pscomuid.length > 255) errors.pscomuid = 'INVALIDVALUELENGTH&255';
  // }


  if (Validator.isEmpty(data.pscomcde)) {
    errors.pscomcde = "FIELDISREQUIRED";
  } else {
    if (data.pscomcde.length > 25) errors.pscomcde = 'INVALIDVALUELENGTH&25';
  }
  if (Validator.isEmpty(data.pscomnme)) {
    errors.pscomnme = "FIELDISREQUIRED";
  } else {
    if (data.pscomnme.length > 255) errors.pscomnme = 'INVALIDVALUELENGTH&255';
  }

 
  if (Validator.isEmpty(data.pscomsts)) {
    data.pscomsts = 'Y';
  } else {
    if (data.pscomsts.length > 1) errors.pscomsts = 'INVALIDVALUELENGTH&1';
  }

  if (Validator.isEmpty(data.pscomspv)) {
    errors.pscomspv = "FIELDISREQUIRED";
  } else {
    if (data.pscomspv.length > 255) errors.pscomspv = 'INVALIDVALUELENGTH&255';
  }
  if (Validator.isEmpty(data.pscompre)) {
    errors.pscompre = "FIELDISREQUIRED";
  } else {
    if (data.pscompre.length > 10) errors.pscompre = 'INVALIDVALUELENGTH&10';
  }
  


  return {
    errors,
    isValid: isEmpty(errors)
  }
};
