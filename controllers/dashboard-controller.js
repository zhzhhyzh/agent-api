// Import Dependencies
const db = require("../models");
const { Op, fn, col, literal } = require("sequelize");

// Table Models
const { psconmas, psdsgpar, psprdpar, psconcom, psconpsn, psmbrprf } = db;

// Common Functions
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const db_query = require("../common/db").sequelize;

exports.main = async (req, res) => {
  try {
    const [memberTiers, totalSales, totalCommission, top10Agents] = await Promise.all([
      getMemberTiers(),
      getTotalSalesByProductInCurrentYearWithDescription(),
      getTotalCommissionPaidByMonthInCurrentYear(),
      getTop10PersonsBySales(),
    ]);

    let limit = parseInt(req.query.limit || 10);
    let page = parseInt(req.query.page || 0);
    let offset = page * limit;

    let option = buildOption(req);

    const { count, rows } = await pssysann.findAndCountAll({
      limit,
      offset,
      where: option,
      attributes: [['psanncde', 'id'], 'psannttl', 'psannmsg', 'psanntyp', 'psannsts', 'psannnot', 'psanndat', 'psannimg'],
      order: [['psanncde', 'desc']],
    });

    const newRows = await enrichAnnouncements(rows, req);

    return returnSuccess(200, {
      memberTiers,
      totalSales,
      totalCommission,
      top10Agents,
      announcement: newRows,
    }, res);
  } catch (err) {
    console.error(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};

const getMemberTiers = async () => {
  const tiers = await psdsgpar.findAll({
    raw: true,
    order: [["psdsgsqn", "ASC"]],
  });

  return Promise.all(tiers.map(async (tier) => {
    const memberTiersResult = await listMemberTier(tier.psdsgcde);
    return { psdsgcde: tier.psdsgcde, ...memberTiersResult, psdsgdsc: tier.psdsgdsc };
  }));
};

const listMemberTier = async (tier) => {
  const activeMemberCount = await psmbrprf.count({ where: { psmbrtyp: tier, psmbrsts: "A" } });
  return { activeMemberCount };
};

const buildOption = (req) => {
  let option = {};
  if (req.query.psanntyp) {
    option = {
      [Op.or]: [
        { psanntyp: { [Op.like]: `%${req.query.psanntyp}%` } },
        { psanntyp: req.query.psanntyp },
      ],
    };
  }
  if (req.user.psusrtyp === 'MBR') {
    option.psannsts = { [Op.ne]: 'N' };
  }
  return option;
};

const enrichAnnouncements = async (rows, req) => {
  return Promise.all(rows.map(async (obj) => {
    if (obj.psanntyp) {
      const description = await common.retrieveSpecificGenCodes(req, 'ANNTYP', obj.psanntyp);
      obj.psanntypdsc = description.prgedesc || '';
    }
    if (obj.psannsts) {
      const description = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.psannsts);
      obj.psannstsdsc = description.prgedesc || '';
    }
    if (obj.psannnot) {
      const description = await common.retrieveSpecificGenCodes(req, 'YESORNO', obj.psannnot);
      obj.psannnotdsc = description.prgedesc || '';
    }
    obj.psanndat = await common.formatDateTime(obj.psanndat, "24");
    return obj;
  }));
};

async function getTotalSalesByProductInCurrentYearWithDescription() {
  try {
    const currentYearStart = new Date(new Date().getFullYear(), 0, 1);
    const currentYearEnd = new Date(new Date().getFullYear() + 1, 0, 1);

    const salesData = await psconmas.findAll({
      where: {
        psconsbd: { [Op.gte]: currentYearStart, [Op.lt]: currentYearEnd },
      },
      attributes: [
        "psprdcde",
        [fn("SUM", col("psconamt")), "totalSales"],
      ],
      include: [{
        model: psprdpar,
        attributes: ["psprddsc"],
        required: true,
        where: { psprdcde: sequelize.col("psconmas.psprdcde") },
      }],
      group: ["psprdcde"],
      order: [[col("psprdcde"), "ASC"]],
      raw: true,
    });

    return salesData.map(sale => ({
      psprdcde: sale.psprdcde,
      psprddsc: sale["psprdpar.psprddsc"],
      totalSales: sale.totalSales,
    }));
  } catch (error) {
    console.error("Error calculating total sales by product:", error);
    throw error;
  }
}

async function getTotalCommissionPaidByMonthInCurrentYear() {
  try {
    const currentYearStart = new Date(new Date().getFullYear(), 0, 1);
    const currentYearEnd = new Date(new Date().getFullYear() + 1, 0, 1);

    const result = await psconcom.findAll({
      where: { pscomlpy: { [Op.gte]: currentYearStart, [Op.lt]: currentYearEnd } },
      attributes: [
        [fn("MONTH", col("pscomlpy")), "month"],
        [fn("SUM", col("pscomamt")), "totalCommission"],
      ],
      group: [literal("MONTH(pscomlpy)")],
      order: [[literal("MONTH(pscomlpy)"), "ASC"]],
      raw: true,
    });

    return result.reduce((acc, row) => {
      acc[row.month] = row.totalCommission || 0;
      return acc;
    }, {});
  } catch (error) {
    console.error("Error calculating total commission paid by month:", error);
    throw error;
  }
}

async function getTop10PersonsBySales() {
  try {
    const result = await psconpsn.findAll({
      attributes: [
        'pspsnuid',
        [fn('SUM', col('psconmas.psconamt')), 'totalSales'],
      ],
      include: [{
        model: psconmas,
        attributes: [],
        where: { pspsntyp: 'AGT', psconamt: { [Op.ne]: null } },
      }],
      group: ['pspsnuid'],
      order: [[fn('SUM', col('psconmas.psconamt')), 'DESC']],
      limit: 10,
      raw: true,
    });

    return result;
  } catch (error) {
    console.error("Error finding top 10 persons by sales:", error);
    throw error;
  }
}

// Internal Functions for formatting
const formatDay = (day) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day] || "";
const formatMonth = (month) => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month] || "";
