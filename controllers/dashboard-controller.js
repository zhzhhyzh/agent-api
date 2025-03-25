// Import Dependencies
const db = require("../models");
const { Op, fn, col, literal } = require("sequelize");
const Sequelize = require("../common/db").sequelize;
const common = require('../common/common')
// Table Models
const {
  psagtapl,
  psconmas,
  psdsgpar,
  psprdpar,
  psconcom,
  psconpsn,
  psmbrprf,
  pssysann,
} = db;

// Common Functions
const returnError = require("../common/error");
const returnSuccess = require("../common/success");
const returnSuccessMessage = require("../common/successMessage");
const db_query = require("../common/db").sequelize;
const memberCommon = require("../common/member_common");
exports.main = async (req, res) => {
  try {
    const [
      applications,
      memberTiers,
      totalSales,
      totalCommission,
      top10Agents,
    ] = await Promise.all([
      getMemberApplications(req),
      getMemberTiers(req),
      getMonthlySalesForPast12MonthsWithDescription(req, false),
      getTotalCommissionPaidByMonthInPast12Months(req, false),
      getTop10PersonsBySales(req, "monthToDate"),
    ]);

    let limit = parseInt(req.query.limit || 10);
    let page = parseInt(req.query.page || 0);
    let offset = page * limit;

    let option = buildOption(req);

    const { count, rows } = await pssysann.findAndCountAll({
      limit,
      offset,
      where: option,
      attributes: [
        ["psanncde", "id"],
        "psannttl",
        "psannmsg",
        "psanntyp",
        "psannsts",
        "psannnot",
        "psanndat",
        "psannimg",
      ],
      order: [["psanncde", "desc"]],
    });

    const newRows = await enrichAnnouncements(rows, req);

    return returnSuccess(
      200,
      {
        applications,
        memberTiers,
        totalSales,
        totalCommission,
        top10Agents,
        announcement: newRows,
      },
      res
    );
  } catch (err) {
    console.error(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};
exports.getTop10PersonsBySales = async (req, res) => {
  try {
    const top10Agents = await getTop10PersonsBySales(req, req.query.option);

    return returnSuccess(
      200,
      {
        top10Agents,
      },
      res
    );
  } catch (err) {
    console.error(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};
exports.getMonthlySalesForPast12MonthsWithDescription = async (req, res) => {
  try {
    const totalSales = await getMonthlySalesForPast12MonthsWithDescription(
      req,
      req.query.groupInd
    );

    return returnSuccess(
      200,
      {
        totalSales,
      },
      res
    );
  } catch (err) {
    console.error(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};
exports.getTotalCommissionPaidByMonthInPast12Months = async (req, res) => {
  try {
    const totalCommission = await getTotalCommissionPaidByMonthInPast12Months(
      req,
      req.query.groupInd  
    );

    return returnSuccess(
      200,
      {
        totalCommission,
      },
      res
    );
  } catch (err) {
    console.error(err);
    return returnError(req, 500, "UNEXPECTEDERROR", res);
  }
};

async function getMemberApplications(req) {
  try {
    let option = {};
    if (req.user.psusrtyp === "AGT") {
      const members = await memberCommon.getAllSuccessors(
        req.user.psmbruid,
        {},
        true
      );
      option.psmbruid = members.map((mbr) => mbr.psmbruid);
    }

    let members = await psmbrprf.findAll({where:option,raw:true})

    const result = await psagtapl.findAll({
      where: { psaplref: members.map(m=>m.psaplref)},
      attributes: [
        "psaplsts",
        [Sequelize.fn("COUNT", Sequelize.col("id")), "count"], // Count users in each role
      ],
      group: ["psaplsts"], // Specify the grouping column
      raw: true, // Return raw data instead of Sequelize model instances
    });

    let newRes = []
    for (var i = 0; i < result.length; i++) {
      let obj = result[i]
      if ((obj.psaplsts)) {
        let status = await common.retrieveSpecificGenCodes(
          req,
          "APRV",
          obj.psaplsts
        );
        obj.psaplstsdsc = status ? status.prgedesc : obj.psaplsts;
      }
      newRes.push(obj)
    }
    return newRes;
  } catch (error) {
    console.error("Error finding applications by status", error);
    throw error;
  }
}
const getMemberTiers = async (req) => {
  const tiers = await psdsgpar.findAll({
    raw: true,
    where: { psdsgcde:{ [Op.notIn]:["HQ","DR"]} },
    order: [["psdsgsqn", "ASC"]],
  });

  return Promise.all(
    tiers.map(async (tier) => {
      const memberTiersResult = await listMemberTier(tier.psdsgcde, req);
      return {
        psdsgcde: tier.psdsgcde,
        ...memberTiersResult,
        psdsgdsc: tier.psdsgdsc,
      };
    })
  );
};

const listMemberTier = async (tier, req) => {
  let option = {};
  if (req.user.psusrtyp === "AGT") {
    let members = await memberCommon.getAllSuccessors(
      req.user.psmbruid,
      {},
      true
    );
    option.psmbruid = members.map((mbr) => mbr.psmbruid);
  }
  const activeMemberCount = await psmbrprf.count({
    where: { ...option, psmbrtyp: tier, psmbrsts: "A" },
  });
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
  if (req.user.psusrtyp === "MBR") {
    option.psannsts = { [Op.ne]: "N" };
  }
  return option;
};

const enrichAnnouncements = async (rows, req) => {
  return Promise.all(
    rows.map(async (obj) => {
      if (obj.psanntyp) {
        const description = await common.retrieveSpecificGenCodes(
          req,
          "ANNTYP",
          obj.psanntyp
        );
        obj.psanntypdsc = description.prgedesc || "";
      }
      if (obj.psannsts) {
        const description = await common.retrieveSpecificGenCodes(
          req,
          "YESORNO",
          obj.psannsts
        );
        obj.psannstsdsc = description.prgedesc || "";
      }
      if (obj.psannnot) {
        const description = await common.retrieveSpecificGenCodes(
          req,
          "YESORNO",
          obj.psannnot
        );
        obj.psannnotdsc = description.prgedesc || "";
      }
      obj.psanndat = await common.formatDateTime(obj.psanndat, "24");
      return obj;
    })
  );
};
async function getMonthlySalesForPast12MonthsWithDescription(req, groupInd) {
  try {
    const today = new Date();

    // Get the first day of the month 12 months ago
    const pastYearStart = new Date(today);
    pastYearStart.setMonth(today.getMonth() - 11);
    pastYearStart.setDate(1);
    
    // Get the first day of the current month (acts as the upper bound)
    const todayEnd = new Date(today.getFullYear(), today.getMonth()+1, 0);
    
    let option = {};
    option.psconsts = "R"

    console.log(req.user,"USER")

    if (req.user.psusrtyp === "AGT") {
      if (groupInd) {
        let members = await memberCommon.getAllSuccessors(
          req.user.psmbruid,
          {},
          true, false
        );
        option.psmbruid = members.map((mbr) => mbr.psmbruid)
        //   let persons = await psconpsn.findAll({
        //     where: { psmbruid: members.map((mbr) => mbr.psmbruid), raw: true },
        //   });
        //   option.psconuid = persons.map((person) => person.psconuid);
        // } else {
        //   let persons = await psconpsn.findAll({
        //     where: { psmbruid: req.query.psmbruid },
        //   });
        //   option.psconuid = persons.map((person) => person.psconuid);
      }else{
        option.psmbruid = req.user.psmbruid
      }
    }

      // Query the sales data
      let salesData = await psconmas.findAll({
        where: {
          psconsbd: { [Op.gte]: pastYearStart, [Op.lt]: todayEnd },
          ...option,
        },
        attributes: [
          [fn("DATE_FORMAT", col("psconsbd"), "%b"), "month"], // Abbreviated month name
          "psprdcde",
          [fn("SUM", col("psconamt")), "totalSales"],
          [fn("DATE_FORMAT", col("psconsbd"), "%m"), "monthNumber"],
        ],
        group: [[fn("DATE_FORMAT", col("psconsbd"), "%m")], "psprdcde",  [fn("DATE_FORMAT", col("psconsbd"), "%b"), "month"]],
        order: [
          [fn("DATE_FORMAT", col("psconsbd"), "%m"), "ASC"], // Sort by month number
          [col("psprdcde"), "ASC"], // Sort by product code within the month
        ],
        raw: true,
      });
      
      // console.log(salesData.getQuery());  // Logs the raw SQL


      console.log("OPTIONNN",option)
      // Extract product codes
      // const productCodes = [...new Set(salesData.map((sale) => sale.psprdcde))];
  console.log("SAKESDATA1",salesData)
      // Query the product descriptions separately
      const productDescriptions = await psprdpar.findAll({
        // where: { psprdcde: productCodes },
        attributes: ["psprdcde", "psprddsc"],
        raw: true,
      });

      // Create a mapping of product codes to descriptions
      const descriptionMap = productDescriptions.reduce((map, product) => {
        map[product.psprdcde] = product.psprddsc;
        return map;
      }, {});

      
      // Combine sales data with descriptions
      salesData = salesData.map((sale) => ({
        month: sale.month, // Abbreviated month name (e.g., "Jan", "Feb")
        psprdcde: sale.psprdcde,
        psprddsc: descriptionMap[sale.psprdcde] || null,
        totalSales: sale.totalSales,
      }));
      console.log("SAKESDATA2",salesData)

      
      // Create an array with all months initialized to 0
      const months = Array(productDescriptions.length * 12)
        .fill(null)
        .map((_, index) => ({
          month: new Date(
            today.getFullYear(),
            today.getMonth() - 11 + index / productDescriptions.length,
            1
          ).toLocaleString("en-US", {
            month: "short",
          }),
          psprdcde: productDescriptions[index % productDescriptions.length].psprdcde,
          psprddsc: productDescriptions[index % productDescriptions.length].psprddsc,
          totalSales: 0,
        }));

      // Map query results into the array
      months.forEach((row) => {
        const month = salesData.find((m) => m.month === (row.month) && m.psprdcde === (row.psprdcde));
        if (month) {
          row.totalSales = month.totalSales || 0;
          // months[monthIndex].psprdcde = row.psprdcde || "";
          // months[monthIndex].psprddsc = row.psprddsc || "";
        }
      });
      console.log("SALESDATA3",months)

      return months
  } catch (error) {
    console.error("Error calculating monthly sales by product:", error);
    throw error;
  }
}

async function getTotalCommissionPaidByMonthInPast12Months(req, groupInd) {
  try {
    const today = new Date();
    const pastYearStart = new Date(
      today.getFullYear(),
      today.getMonth() - 12 + 1,
      1
    ); // Start of 12 months ago
    const todayEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1); // Start of the current month
    let option = {}
    if (req.user.psusrtyp === "AGT") {
      if (groupInd) {
        let members = await memberCommon.getAllSuccessors(
          req.user.psmbruid,
          {},
          true
        );
        option.psmbruid =  members.map((mbr) => mbr.psmbruid)
        
      } else {
        option.psmbruid = req.user.psmbruid
      }
    }
    const result = await psconcom.findAll({
      where: {
        createdAt: { [Op.gte]: pastYearStart, [Op.lt]: todayEnd },
        ...option,
      },
      attributes: [
        [fn("DATE_FORMAT", col("createdAt"), "%b"), "month"], // Abbreviated month name
        [fn("SUM", col("pscomamt")), "totalCommission"],
      ],
      group: [literal("MONTH(createdAt)"), 'month'],
      order: [[literal("MONTH(createdAt)"), "ASC"]],
      raw: true,
    });

    // Create an array with all months initialized to 0
    const months = Array(12)
      .fill(null)
      .map((_, index) => ({
        month: new Date(
          today.getFullYear(),
          today.getMonth() - 11 + index,
          1
        ).toLocaleString("en-US", {
          month: "short",
        }),
        totalCommission: 0,
      }));

    // Map query results into the array
    result.forEach((row) => {
      const monthIndex = months.findIndex((m) => m.month === row.month);
      if (monthIndex !== -1) {
        months[monthIndex].totalCommission = row.totalCommission || 0;
      }
    });

    return months;
  } catch (error) {
    console.error("Error calculating total commission paid by month:", error);
    throw error;
  }
}

async function getTop10PersonsBySales(req, dateFilter) {
  try {
    // Get the current date
    const now = new Date();
    let startDate, endDate;

    // Determine the date range based on the filter
    switch (dateFilter) {
      case "monthToDate":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = now;
        break;
      case "lastMonth":
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case "last3Months":
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        endDate = now;
        break;
      case "last6Months":
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        endDate = now;
        break;
      default:
        throw new Error(
          "Invalid date filter. Use 'monthToDate', 'lastMonth', 'last3Months', or 'last6Months'."
        );
    }

    let option = {};
    if (req.user.psusrtyp === "AGT") {
      let members = await memberCommon.getAllSuccessors(
        req.user.psmbruid,
        {},
        true
      );
      option.psmbruid = members.map(mbr => mbr.psmbruid);
    }
    // Fetch data with date filtering
    const contracts = await psconmas.findAll({
      where: option,
      raw: true,
    });

    let arr = []

    for (var i = 0; i < contracts.length; i++) {
      let obj = contracts[i]
      // let contract = await psconmas.findOne({ where: { psconuid: obj.psconuid }, raw: true })
      // obj.psconamt = contract ? contract?.psconamt : 0.0;
      arr.push(obj)
    }

    let newArr = combinePsconamtToArray(arr)
    let result = newArr.slice(0, 20)

    let  finalArr = []
    for(const obj of result ){
        let member = await psmbrprf.findOne({where:{psmbruid:obj.psmbruid},raw:true})
        if(member){
          obj.name = member.psmbrnme
        }

        finalArr.push(obj)
    }
    return result;
  } catch (error) {
    console.error("Error finding top 10 persons by sales:", error);
  }
}

// Internal Functions for formatting
const formatDay = (day) =>
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day] || "";
const formatMonth = (month) =>
  [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ][month] || "";

function combinePsconamt(data) {
  return data.reduce((result, item) => {
    // Check if the pspsnuid already exists in the result
    if (!result[item.psmbruid]) {
      result[item.psmbruid] = { psmbruid: item.psmbruid, psconamt: 0 };
    }
    // Add the current psconamt to the total
    result[item.psmbruid].psconamt += parseFloat(item.psconamt);
    return result;
  }, {});
}

// Convert the result to an array
function combinePsconamtToArray(data) {
  const combined = combinePsconamt(data);
  return sortByPsconamt(Object.values(combined));
}

function sortByPsconamt(data) {
  return data.sort((a, b) => b.psconamt - a.psconamt); // Sort in descending order
}