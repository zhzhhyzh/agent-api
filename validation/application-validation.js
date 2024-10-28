const Validator = require('validator');
const isEmpty = require('./is-empty');

module.exports = function validateApplicationInput(data, type) {
  let errors = {};
  
  // Initialize data fields
  data.id = !isEmpty(data.id) ? data.id : 0;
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
  data.psmbruid = !isEmpty(data.psmbruid) ? data.psmbruid : '';
  data.psaplsps = !isEmpty(data.psaplsps) ? data.psaplsps : '';
  data.psaplcom = !isEmpty(data.psaplcom) ? data.psaplcom : '';
  data.psaplsal = !isEmpty(data.psaplsal) ? data.psaplsal : '';
  data.psaplpic = !isEmpty(data.psaplpic) ? data.psaplpic : '';
  data.psaplgen = !isEmpty(data.psaplgen) ? data.psaplgen : '';
  data.psapldob = !isEmpty(data.psapldob) ? data.psapldob : '';
  data.psaplnat = !isEmpty(data.psaplnat) ? data.psaplnat : '';
  data.psaplmst = !isEmpty(data.psaplmst) ? data.psaplmst : '';

  // Company information
  data.pscomnme = !isEmpty(data.pscomnme) ? data.pscomnme : '';
  data.pscomad1 = !isEmpty(data.pscomad1) ? data.pscomad1 : '';
  data.pscomad2 = !isEmpty(data.pscomad2) ? data.pscomad2 : '';
  data.pscomad3 = !isEmpty(data.pscomad3) ? data.pscomad3 : '';
  data.pscomad4 = !isEmpty(data.pscomad4) ? data.pscomad4 : '';
  data.pscomadp = !isEmpty(data.pscomadp) ? data.pscomadp : '';
  data.pscomadc = !isEmpty(data.pscomadc) ? data.pscomadc : '';
  data.pscomads = !isEmpty(data.pscomads) ? data.pscomads : '';
  data.pscompos = !isEmpty(data.pscompos) ? data.pscompos : '';
  data.pscomocp = !isEmpty(data.pscomocp) ? data.pscomocp : '';

  // Residential address
  data.psadrtyp = !isEmpty(data.psadrtyp) ? data.psadrtyp : '';
  data.psadrad1 = !isEmpty(data.psadrad1) ? data.psadrad1 : '';
  data.psadrad2 = !isEmpty(data.psadrad2) ? data.psadrad2 : '';
  data.psadrad3 = !isEmpty(data.psadrad3) ? data.psadrad3 : '';
  data.psadrad4 = !isEmpty(data.psadrad4) ? data.psadrad4 : '';
  data.psadradp = !isEmpty(data.psadradp) ? data.psadradp : '';
  data.psadradc = !isEmpty(data.psadradc) ? data.psadradc : '';
  data.psadrads = !isEmpty(data.psadrads) ? data.psadrads : '';

  // Home address
  data.psadrtyph = !isEmpty(data.psadrtyph) ? data.psadrtyph : '';
  data.psadrad1h = !isEmpty(data.psadrad1h) ? data.psadrad1h : '';
  data.psadrad2h = !isEmpty(data.psadrad2h) ? data.psadrad2h : '';
  data.psadrad3h = !isEmpty(data.psadrad3h) ? data.psadrad3h : '';
  data.psadrad4h = !isEmpty(data.psadrad4h) ? data.psadrad4h : '';
  data.psadradph = !isEmpty(data.psadradph) ? data.psadradph : '';
  data.psadradch = !isEmpty(data.psadradch) ? data.psadradch : '';
  data.psadradsh = !isEmpty(data.psadradsh) ? data.psadradsh : '';

  // Spouse information
  data.pssposal = !isEmpty(data.pssposal) ? data.pssposal : '';
  data.pssponme = !isEmpty(data.pssponme) ? data.pssponme : '';
  data.psspoidt = !isEmpty(data.psspoidt) ? data.psspoidt : '';
  data.psspoidn = !isEmpty(data.psspoidn) ? data.psspoidn : '';
  data.psspodob = !isEmpty(data.psspodob) ? data.psspodob : '';
  data.pssponat = !isEmpty(data.pssponat) ? data.pssponat : '';
  data.psspoeml = !isEmpty(data.psspoeml) ? data.psspoeml : '';
  data.psspophn = !isEmpty(data.psspophn) ? data.psspophn : '';
  data.psspogen = !isEmpty(data.psspogen) ? data.psspogen : '';
  data.psspopic = !isEmpty(data.psspopic) ? data.psspopic : '';

  // Validation logic
  if (data.id == 0 && (type == 'C' || type == 'D')) {
    errors.id = "FIELDISREQUIRED";
  }

  if (Validator.isEmpty(data.psmbruid)) {
    errors.psmbruid = "FIELDISREQUIRED";
  } else {
    if (data.psmbruid.length > 255) errors.psmbruid = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psaplnme)) {
    errors.psaplnme = "FIELDISREQUIRED";
  } else {
    if (data.psaplnme.length > 255) errors.psaplnme = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psaplidn)) {
    errors.psaplidn = "FIELDISREQUIRED";
  } else {
    if (data.psaplidn.length > 50) errors.psaplidn = 'INVALIDVALUELENGTH&50';
  }

  if (Validator.isEmpty(data.psaplidt)) {
    errors.psaplidt = "FIELDISREQUIRED";
  } else {
    if (data.psaplidt.length > 10) errors.psaplidt = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psapltyp)) {
    errors.psapltyp = "FIELDISREQUIRED";
  } else {
    if (data.psapltyp.length > 10) errors.psapltyp = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psaplsps)) {
    errors.psaplsps = "FIELDISREQUIRED";
  } else {
    if (data.psaplsps.length > 1) errors.psaplsps = 'INVALIDVALUELENGTH&1';
  }

  if (Validator.isEmpty(data.psaplcom)) {
    errors.psaplcom = "FIELDISREQUIRED";
  } else {
    if (data.psaplcom.length > 1) errors.psaplcom = 'INVALIDVALUELENGTH&1';
  }

  if (Validator.isEmpty(data.psaplsal)) {
    // Optional field, no error set
  } else {
    if (data.psaplsal.length > 255) errors.psaplsal = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psaplpic)) {
    errors.psaplpic = "FIELDISREQUIRED";
  } else {
    if (data.psaplpic.length > 255) errors.psaplpic = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psaplgen)) {
    errors.psaplgen = "FIELDISREQUIRED";
  } else {
    if (data.psaplgen.length > 10) errors.psaplgen = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psapldob)) {
    errors.psapldob = "FIELDISREQUIRED";
  }

  if (Validator.isEmpty(data.psaplnat)) {
    errors.psaplnat = "FIELDISREQUIRED";
  } else {
    if (data.psaplnat.length > 10) errors.psaplnat = 'INVALIDVALUELENGTH&10';
  }

  // Validate company information
  if (Validator.isEmpty(data.pscomnme)) {
    errors.pscomnme = "FIELDISREQUIRED";
  } else {
    if (data.pscomnme.length > 255) errors.pscomnme = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.pscomad1)) {
    errors.pscomad1 = "FIELDISREQUIRED";
  } else {
    if (data.pscomad1.length > 255) errors.pscomad1 = 'INVALIDVALUELENGTH&255';
  }

  // Validate spouse information
  if (Validator.isEmpty(data.pssposal)) {
    errors.pssposal = "FIELDISREQUIRED";
  } else {
    if (data.pssposal.length > 255) errors.pssposal = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.pssponme)) {
    errors.pssponme = "FIELDISREQUIRED";
  } else {
    if (data.pssponme.length > 255) errors.pssponme = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psspoidn)) {
    errors.psspoidn = "FIELDISREQUIRED";
  } else {
    if (data.psspoidn.length > 50) errors.psspoidn = 'INVALIDVALUELENGTH&50';
  }

  if (Validator.isEmpty(data.psspoidt)) {
    errors.psspoidt = "FIELDISREQUIRED";
  } else {
    if (data.psspoidt.length > 10) errors.psspoidt = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psspodob)) {
    errors.psspodob = "FIELDISREQUIRED";
  }

  if (Validator.isEmpty(data.pssponat)) {
    errors.pssponat = "FIELDISREQUIRED";
  } else {
    if (data.pssponat.length > 10) errors.pssponat = 'INVALIDVALUELENGTH&10';
  }

  if (Validator.isEmpty(data.psspoeml)) {
    errors.psspoeml = "FIELDISREQUIRED";
  } else {
    if (data.psspoeml.length > 255) errors.psspoeml = 'INVALIDVALUELENGTH&255';
  }

  if (Validator.isEmpty(data.psspophn)) {
    errors.psspophn = "FIELDISREQUIRED";
  } else {
    if (data.psspophn.length > 50) errors.psspophn = 'INVALIDVALUELENGTH&50';
  }

  if (Validator.isEmpty(data.psspogen)) {
    errors.psspogen = "FIELDISREQUIRED";
  } else {
    if (data.psspogen.length > 10) errors.psspogen = 'INVALIDVALUELENGTH&10';
  }

  // Validate addresses as needed, similar to above checks...

  return {
    errors,
    isValid: isEmpty(errors),
  };
};
