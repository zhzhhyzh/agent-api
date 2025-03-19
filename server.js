const express = require('express');
const bodyParser = require('body-parser');
const passport = require('passport');
const rateLimit = require("express-rate-limit");
const cors = require('cors');
const morgan = require("morgan");
const fs = require("fs");
const path = require("path");
const moment = require("moment");
const db = require("./models");
db.sequelize.sync();
const router = express.Router();
// ------------  ROUTE DEFINE ----------------- //
// Main Routes
const prgencde = require('./routes/prgencde');
const prgentyp = require('./routes/prgentyp');
const prfuncde = require('./routes/prfuncde');
const psrolpar = require('./routes/psrolpar');
const prfunacs = require('./routes/prfunacs');
const pssysann = require("./routes/pssysann");
const psusrprf = require("./routes/psusrprf");
const pscncpar = require("./routes/pscncpar");
const pstrnscd = require("./routes/pstrnscd");
const dashboard = require("./routes/dashboard");
const psmbrprf = require("./routes/psmbrprf");
const psotppar = require("./routes/psotppar");
const psprdpar = require("./routes/psprdpar");
const psholpar = require("./routes/psholpar");
const pswdypar = require("./routes/pswdypar");
const psdsgpar = require("./routes/psdsgpar");
const psprdcom = require("./routes/psprdcom");
const pstblmas = require("./routes/pstblmas");
const application = require("./routes/application");
const psnotipf = require("./routes/psnotipf");
const psnotmda = require("./routes/psnotmda");
const psnotsgp = require("./routes/psnotsgp");
const psnotgrp = require("./routes/psnotgrp");
const psnotgrd = require("./routes/psnotgrd");
const pschnpar = require("./routes/pschnpar");
const pschnncp = require("./routes/pschnncp");
const pscmkpar = require("./routes/pscmkpar");
const pscmkrqt = require("./routes/pscmkrqt");
const prawrkgrp = require("./routes/prawrkgrp");
const prrpttmp = require("./routes/prrpttmp");
const psconmas = require("./routes/psconmas");
const pscifmas = require("./routes/pscifmas");
const psmbrprm = require("./routes/psmbrprm");
const psddtpar = require("./routes/psddtpar");
const psconcom = require("./routes/psconcom");
const psagtinc = require("./routes/psagtinc");
const pscurrat = require("./routes/pscurrat");
const pscompar = require("./routes/pscompar");

// MISC Routes
const document = require('./routes/document');
const report = require("./routes/report");
const mntlog = require('./routes/mntlog');
const backup = require('./routes/backup');
const pssysjob = require('./routes/pssysjob');
const prpwdpol = require('./routes/prpwdpol');
const ddl = require("./routes/ddl");
const version = require('./routes/version');
const test = require('./routes/test');
const otp = require('./routes/otp');
const pssyspar = require('./routes/pssyspar');


// Misc Middleware
const logger = require('./common/logger');

const app = express();

// Apply Logger
app.use(logger);

const allowedURL = process.env.CORS_URL.split(',');
app.use(cors({
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
    origin: allowedURL
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Logging
var accessLogStream = fs.createWriteStream(path.join(__dirname, '/logs/access.log'), { flags: 'a' })
morgan.token('date', function () {
    return moment().format("DD-MM-YYYY, h:mm:ss a");
});

app.use(morgan('[:date] :method :url :status :res[content-length] - :response-time ms', { stream: accessLogStream }));
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));

// ------------- Passport Middleware -------------- //
app.use(passport.initialize());
app.use((req, res, next) => {
    db.sequelize.options.logging = console.log; // Enable query logging
    next();
  });
// ---------- Passport Configuration --------------//
require('./config/passport')(passport);
// Use Routes
// Main Routes  
app.use('/api/prgencde', prgencde);
app.use('/api/prgentyp', prgentyp);
app.use('/api/prfuncde', prfuncde);
app.use('/api/psagtinc', psagtinc);
app.use('/api/prfunacs', prfunacs);
app.use('/api/pssysann', pssysann);
app.use('/api/psusrprf', psusrprf);
app.use('/api/pstrnscd', pstrnscd);
app.use('/api/pscurrat', pscurrat);
app.use('/api/dashboard', dashboard);
app.use('/api/psmbrprf', psmbrprf);
app.use('/api/psholpar', psholpar);
app.use('/api/pswdypar', pswdypar);
app.use('/api/psotppar', psotppar);
app.use('/api/pstblmas', pstblmas);
app.use('/api/psprdpar', psprdpar);
app.use('/api/psdsgpar', psdsgpar);
app.use('/api/psrolpar', psrolpar);
app.use('/api/psprdcom', psprdcom);
app.use('/api/pscncpar', pscncpar);
app.use('/api/application', application);
app.use('/api/psnotipf', psnotipf);
app.use('/api/psnotmda', psnotmda);
app.use('/api/psnotsgp', psnotsgp);
app.use('/api/psnotgrp', psnotgrp);
app.use('/api/psnotgrd', psnotgrd);
app.use('/api/pschnpar', pschnpar);
app.use('/api/pschnncp', pschnncp);
app.use('/api/pscmkpar', pscmkpar);
app.use('/api/pscmkrqt', pscmkrqt);
app.use('/api/prawrkgrp', prawrkgrp);
app.use('/api/prrpttmp', prrpttmp);
app.use('/api/psconmas', psconmas);
app.use('/api/pscifmas', pscifmas);
app.use('/api/psmbrprm', psmbrprm);
app.use('/api/psddtpar', psddtpar);
app.use('/api/psconcom', psconcom);
app.use('/api/pscompar', pscompar);

// MISC Routes
app.use('/api/document', document);
app.use('/api/report', report);
app.use('/api/ddl', ddl);
app.use('/api/backup', backup);
app.use('/api/pssysjob', pssysjob);
app.use('/api/prpwdpol', prpwdpol);
app.use('/api/mntlog', mntlog);
app.use('/api/version', version);
app.use('/api/test', test);
app.use('/api/otp', otp);
app.use('/api/pssyspar', pssyspar);
app.use(async function (req, res, next) {
    res.status(404).send("APINOTFOUND");
})

process.on('uncaughtException', async error => {
    //     // logError(error)
    //     // console.log("UnCaught", error.original);
    //     // let exist = fs.existsSync("./logs");
    //     // if (!exist) fs.mkdirSync("./logs");

    //     // exist = fs.existsSync("./logs/error.log");
    //     // if (exist)
    //     //     fs.appendFileSync("./logs/error.log", error ? error.original ? JSON.stringify(error.original) : JSON.stringify(error) : "");
    //     // else
    //     //     fs.writeFileSync("./logs/error.log", error ? error.original ? JSON.stringify(error.original) : JSON.stringify(error) : "");
    //     common.logging("ERROR", "[" + moment().format("DD-MM-YYYY, h:mm:ss a") + "]" + error ? error.original ? JSON.stringify(error.original) : JSON.stringify(error) : "" + "\n");
    console.log(error);
    // process.exit(1)
})

process.on('unhandledRejection', async error => {
    // logError(error)
    // console.log("Unhandled", error.original);
    // let exist = fs.existsSync("./logs");
    // if (!exist) fs.mkdirSync("./logs");

    // exist = fs.existsSync("./logs/error.log");
    // if (exist)
    //     fs.appendFileSync("./logs/error.log", error ? error.original ? JSON.stringify(error.original) : JSON.stringify(error) : "");
    // else
    //     fs.writeFileSync("./logs/error.log", error ? error.original ? JSON.stringify(error.original) : JSON.stringify(error) : "");
    // common.logging("ERROR", "[" + moment().format("DD-MM-YYYY, h:mm:ss a") + "]" + error ? error.original ? JSON.stringify(error.original) : JSON.stringify(error) : "" + "\n");
    console.log(error);
    // process.exit(1)
})

app.disable('etag');


// SECURITY //
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});

app.use(limiter);

// -- Cron Definition -- //
const backupJob = require("./cron/backup-job");
// const dailyJob = require("./cron/daily-job");

// -- Cron Execution -- //
// dailyJob.reset_daily_login();
// dailyJob.daily_checkin_reminder();
// dailyJob.reset_voucher_claim();
// dailyJob.tier_benefit();
// dailyJob.tier_check();
// dailyJob.voucher_expiry();
backupJob.backupDB();
// backupJob.cleanDB();
// backupJob.cleanFS();
// dailyJob.send_notifications();
// dailyJob.notify_expiry();

// Socket
const port = process.env.PORT || 8080;

console.log('===Server Start===')
app.listen(port, () => console.log(new Date() + `\nServer running on Port ${port}`));
