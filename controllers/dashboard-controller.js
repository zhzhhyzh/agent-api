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
    const memberTiersArray = await getMemberTiers();
    const totalSales = await getTotalSalesByProductInCurrentYearWithDescription();
    const totalCommission = await getTotalCommissionPaidByMonthInCurrentYear();
    const top10Agents = await getTop10PersonsBySales();

    return returnSuccess(200, { 
      memberTiers: memberTiersArray, 
      totalSales, 
      totalCommission, 
      top10Agents 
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

  const memberTiersArray = await Promise.all(tiers.map(async (tier) => {
    const memberTiersResult = await listMemberTier(tier.psdsgcde);
    return {
      psdsgcde: tier.psdsgcde,
      ...memberTiersResult,
      psdsgdsc: tier.psdsgdsc,
    };
  }));

  return memberTiersArray;
};

const listMemberTier = async (tier) => {
  const activeMemberCount = await psmbrprf.count({
    where: { psmbrtyp: tier, psmbrsts: "A" },
  });
  return { activeMemberCount };
};

async function getTotalSalesByProductInCurrentYearWithDescription() {
  try {
    const currentYearStart = new Date(new Date().getFullYear(), 0, 1);
    const currentYearEnd = new Date(new Date().getFullYear() + 1, 0, 1);

    // Fetch total sales and descriptions in a single query
    const salesData = await psconmas.findAll({
      where: {
        psconsbd: {
          [Op.gte]: currentYearStart,
          [Op.lt]: currentYearEnd,
        },
      },
      attributes: [
        "psprdcde", 
        [fn("SUM", col("psconamt")), "totalSales"]
      ],
      include: [
        {
          model: psprdpar,
          attributes: ["psprddsc"],
          required: true,
          where: { psprdcde: sequelize.col("psconmas.psprdcde") },
        },
      ],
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
      where: {
        pscomlpy: {
          [Op.gte]: currentYearStart,
          [Op.lt]: currentYearEnd,
        },
      },
      attributes: [
        [fn("MONTH", col("pscomlpy")), "month"],
        [fn("SUM", col("pscomamt")), "totalCommission"]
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
        [fn('SUM', col('psconmas.psconamt')), 'totalSales']
      ],
      include: [
        {
          model: psconmas,
          attributes: [],
          where: { pspsntyp: 'AGT', psconamt: { [Op.ne]: null } },
        },
      ],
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
const formatDay = (day) => {
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return daysOfWeek[day] || "";
};

const formatMonth = (month) => {
  const monthsOfYear = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return monthsOfYear[month] || "";
};
