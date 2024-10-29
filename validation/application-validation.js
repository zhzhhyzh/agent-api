const Validator = require('validator');
const isEmpty = require('./is-empty');

module.exports = function validateApplicationInput(data, type) {
  let errors = {};
  
  // Initialize data fields
  data.pscifuid = !isEmpty(data.pscifuid) ? data.pscifuid : '';
  data.psbnkref = !isEmpty(data.psbnkref) ? data.psbnkref : '';
  data.psbnknme = !isEmpty(data.psbnknme) ? data.psbnknme : '';
  data.psbnkacn = !isEmpty(data.psbnkacn) ? data.psbnkacn : '';
  data.psbnkhol = !isEmpty(data.psbnkhol) ? data.psbnkhol : '';
  data.psbnkrgn = !isEmpty(data.psbnkrgn) ? data.psbnkrgn : '';
  data.psbnkdft = !isEmpty(data.psbnkdft) ? data.psbnkdft : '';
  data.psspophn = !isEmpty(data.psspophn) ? data.psspophn : '';
  data.psaplref = !isEmpty(data.psaplref) ? data.psaplref : '';
  data.psaplnme = !isEmpty(data.psaplnme) ? data.psaplnme : '';
  data.psaplidn = !isEmpty(data.psaplidn) ? data.psaplidn : '';
  data.psaplidt = !isEmpty(data.psaplidt) ? data.psaplidt : '';
  data.psapldat = !isEmpty(data.psapldat) ? data.psapldat : '';
  data.psapltyp = !isEmpty(data.psapltyp) ? data.psapltyp : '';
  data.psaplsts = !isEmpty(data.psaplsts) ? data.psaplsts : '';
  data.psaplstd = !isEmpty(data.psaplstd) ? data.psaplstd : '';
  data.psaplapv = !isEmpty(data.psaplapv) ? data.psaplapv : '';
  data.psaplrmk = !isEmpty(data.psaplrmk) ? data.psaplrmk : '';
  data.psaplnnm = !isEmpty(data.psaplnnm) ? data.psaplnnm : '';
  data.psaplrcb = !isEmpty(data.psaplrcb) ? data.psaplrcb : '';
  data.psapldob = !isEmpty(data.psapldob) ? data.psapldob : '';
  data.psaplacd = !isEmpty(data.psaplacd) ? data.psaplacd : '';
  data.psaplcop = !isEmpty(data.psaplcop) ? data.psaplcop : '';
  data.psaplicn = !isEmpty(data.psaplicn) ? data.psaplicn : '';
  data.psapleml = !isEmpty(data.psapleml) ? data.psapleml : '';
  data.psaplphn = !isEmpty(data.psaplphn) ? data.psaplphn : '';
  data.psmbruid = !isEmpty(data.psmbruid) ? data.psmbruid : '';
  // data.psadrtyp = !isEmpty(data.psadrtyp) ? data.psadrtyp : '';
  data.psadrad1 = !isEmpty(data.psadrad1) ? data.psadrad1 : '';
  data.psadrad2 = !isEmpty(data.psadrad2) ? data.psadrad2 : '';
  data.psadrad3 = !isEmpty(data.psadrad3) ? data.psadrad3 : '';
  data.psadrad4 = !isEmpty(data.psadrad4) ? data.psadrad4 : '';
  data.psadradp = !isEmpty(data.psadradp) ? data.psadradp : '';
  data.psadradc = !isEmpty(data.psadradc) ? data.psadradc : '';
  data.psadrads = !isEmpty(data.psadrads) ? data.psadrads : '';
  data.psadrad1h = !isEmpty(data.psadrad1h) ? data.psadrad1h : '';
  data.psadrad2h = !isEmpty(data.psadrad2h) ? data.psadrad2h : '';
  data.psadrad3h = !isEmpty(data.psadrad3h) ? data.psadrad3h : '';
  data.psadrad4h = !isEmpty(data.psadrad4h) ? data.psadrad4h : '';
  data.psadradph = !isEmpty(data.psadradph) ? data.psadradph : '';
  data.psadradch = !isEmpty(data.psadradch) ? data.psadradch : '';
  data.psadradsh = !isEmpty(data.psadradsh) ? data.psadradsh : '';

  // Validation logic
  // if (Validator.isEmpty(data.psaplref)) {
  //   errors.psaplref = "FIELDISREQUIRED";
  // } else if (data.psaplref.length > 255) {
  //   errors.psaplref = 'INVALIDVALUELENGTH&255';
  // }

  if (type==="C"&&Validator.isEmpty(data.id)) {
    errors.id = "FIELDISREQUIRED";
  }
  if (Validator.isEmpty(data.psaplnme)) {
    errors.psaplnme = "FIELDISREQUIRED";
  } else if (data.psaplnme.length > 255) {
    errors.psaplnme = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psaplidn)) {
    errors.psaplidn = "FIELDISREQUIRED";
  } else if (data.psaplidn.length > 50) {
    errors.psaplidn = 'INVALIDVALUELENGTH&50';
  }

  if (Validator.isEmpty(data.psaplidt)) {
    errors.psaplidt = "FIELDISREQUIRED";
  } else if (data.psaplidt.length > 10) {
    errors.psaplidt = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psapldat)) {
    errors.psapldat = "FIELDISREQUIRED";
  }

  if (Validator.isEmpty(data.psapltyp)) {
    errors.psapltyp = "FIELDISREQUIRED";
  } else if (data.psapltyp.length > 10) {
    errors.psapltyp = 'INVALIDVALUELENGTH&10';
  }

  // if (Validator.isEmpty(data.psaplsts)) {
  //   errors.psaplsts = "FIELDISREQUIRED";
  // } else if (data.psaplsts.length > 10) {
  //   errors.psaplsts = 'INVALIDVALUELENGTH&10';
  // }

  if (Validator.isEmpty(data.psapldob)) {
    errors.psapldob = "FIELDISREQUIRED";
  }

  if (Validator.isEmpty(data.psaplacd)) {
    errors.psaplacd = "FIELDISREQUIRED";
  } else if (data.psaplacd.length > 10) {
    errors.psaplacd = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psaplicn)) {
    errors.psaplicn = "FIELDISREQUIRED";
  } else if (data.psaplicn.length > 255) {
    errors.psaplicn = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psapleml)) {
    errors.psapleml = "FIELDISREQUIRED";
  } else if (!Validator.isEmail(data.psapleml)) {
    errors.psapleml = "INVALIDEMAILFORMAT";
  } else if (data.psapleml.length > 255) {
    errors.psapleml = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psaplphn)) {
    errors.psaplphn = "FIELDISREQUIRED";
  } else if (data.psaplphn.length > 255) {
    errors.psaplphn = 'INVALIDVALUELENGTH&255';
  }

  // Validate banking information
  // if (Validator.isEmpty(data.psbnkref)) {
  //   errors.psbnkref = "FIELDISREQUIRED";
  // } else if (data.psbnkref.length > 255) {
  //   errors.psbnkref = 'INVALIDVALUELENGTH&255';
  // }

  if (Validator.isEmpty(data.psbnknme)) {
    errors.psbnknme = "FIELDISREQUIRED";
  } else if (data.psbnknme.length > 10) {
    errors.psbnknme = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psbnkacn)) {
    errors.psbnkacn = "FIELDISREQUIRED";
  } else if (data.psbnkacn.length > 255) {
    errors.psbnkacn = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psbnkhol)) {
    errors.psbnkhol = "FIELDISREQUIRED";
  } else if (data.psbnkhol.length > 255) {
    errors.psbnkhol = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psbnkrgn)) {
    errors.psbnkrgn = "FIELDISREQUIRED";
  } else if (data.psbnkrgn.length > 255) {
    errors.psbnkrgn = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psbnkdft)) {
    errors.psbnkdft = "FIELDISREQUIRED";
  } else if (data.psbnkdft.length > 10) {
    errors.psbnkdft = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psspophn)) {
    errors.psspophn = "FIELDISREQUIRED";
  } else if (data.psspophn.length > 255) {
    errors.psspophn = 'INVALIDVALUELENGTH&255';
  }

  // Validate address fields
  // if (Validator.isEmpty(data.psadrtyp)) {
  //   errors.psadrtyp = "FIELDISREQUIRED";
  // } else if (data.psadrtyp.length > 10) {
  //   errors.psadrtyp = 'INVALIDVALUELENGTH&10';
  // }

  if (Validator.isEmpty(data.psadrad1)) {
    errors.psadrad1 = "FIELDISREQUIRED";
  } else if (data.psadrad1.length > 255) {
    errors.psadrad1 = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadrad2)) {
    errors.psadrad2 = "FIELDISREQUIRED";
  } else if (data.psadrad2.length > 255) {
    errors.psadrad2 = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadrad3)) {
    errors.psadrad3 = "FIELDISREQUIRED";
  } else if (data.psadrad3.length > 255) {
    errors.psadrad3 = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadrad4)) {
    errors.psadrad4 = "FIELDISREQUIRED";
  } else if (data.psadrad4.length > 255) {
    errors.psadrad4 = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadradp)) {
    errors.psadradp = "FIELDISREQUIRED";
  } else if (data.psadradp.length > 10) {
    errors.psadradp = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psadradc)) {
    errors.psadradc = "FIELDISREQUIRED";
  } else if (data.psadradc.length > 10) {
    errors.psadradc = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psadrads)) {
    errors.psadrads = "FIELDISREQUIRED";
  } else if (data.psadrads.length > 10) {
    errors.psadrads = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psadrad1h)) {
    errors.psadrad1h = "FIELDISREQUIRED";
  } else if (data.psadrad1h.length > 255) {
    errors.psadrad1h = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadrad2h)) {
    errors.psadrad2h = "FIELDISREQUIRED";
  } else if (data.psadrad2h.length > 255) {
    errors.psadrad2h = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadrad3h)) {
    errors.psadrad3h = "FIELDISREQUIRED";
  } else if (data.psadrad3h.length > 255) {
    errors.psadrad3h = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadrad4h)) {
    errors.psadrad4h = "FIELDISREQUIRED";
  } else if (data.psadrad4h.length > 255) {
    errors.psadrad4h = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psadradph)) {
    errors.psadradph = "FIELDISREQUIRED";
  } else if (data.psadradph.length > 10) {
    errors.psadradph = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psadradch)) {
    errors.psadradch = "FIELDISREQUIRED";
  } else if (data.psadradch.length > 10) {
    errors.psadradch = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psadradsh)) {
    errors.psadradsh = "FIELDISREQUIRED";
  } else if (data.psadradsh.length > 10) {
    errors.psadradsh = 'INVALIDVALUELENGTH&10';
  }

  return {
    errors,
    isValid: isEmpty(errors)
  };
};
