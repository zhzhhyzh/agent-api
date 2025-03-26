const db = require("../models");
const Op = db.Sequelize.Op;
const _ = require("lodash");
const { v4: uuidv4 } = require("uuid");

// Model
const psmbrprf = db.psmbrprf;
const psmbrths = db.psmbrths;
const pstiepar = db.pstiepar;
const psmbrapp = db.psmbrapp;
const pstrcpar = db.pstrcpar;
const psmbrapl = db.psmbrapl;
const psmbrrmd = db.psmbrrmd;
const psusrprf = db.psusrprf;
const psuidrsv = db.psuidrsv;
const psagtapl = db.psagtapl;
const psconmas = db.psconmas;
const psdsgpar = db.psdsgpar;
const psmbrprm = db.psmbrprm;
const pscompar = db.pscompar;

// Constant

// Common

function member_current_tier(member_id) {
  return new Promise(async (resolve, reject) => {
    let current_tier = await psmbrths.findAll({
      where: {
        psmbruid: member_id,
      },
      raw: true,
      attributes: ["psmbrtie"],
      limit: 1,
      order: [["createdAt", "desc"]],
    });
    if (current_tier && current_tier.length > 0) current_tier = current_tier[0];

    // Find Tier Information
    let tier = await pstiepar.findOne({
      where: {
        pstiecde: current_tier.psmbrtie,
      },
      raw: true,
    });

    if (tier) {
      return resolve({
        current_tier: current_tier.psmbrtie,
        tier_description: tier.pstiedsc,
        tier_local_description: tier.pstields,
      });
    } else return resolve(false);
  });
}

function member_appointment(member_id, upcoming_ind) {
  return new Promise(async (resolve, reject) => {
    let option = {
      psmbruid: member_id,
    };

    let order = [["createdAt", "desc"]];
    if (upcoming_ind) {
      option.psappsts = "B";
      order = [["createdAt", "asc"]];
    }

    let appointment = await psmbrapp.findAll({
      where: option,
      order: order,
      raw: true,
      limit: 1,
    });
    if (appointment && appointment.length > 0) appointment = appointment[0];
    else appointment = false;
    if (!appointment) return resolve(false);

    // Get Class Information
    let cls = await pstrcpar.findAll({
      where: {
        pstrcref: appointment.pstrcref,
        pstrcsts: "A",
      },
      raw: true,
      order: [["pstrcdat", "ASC"]],
      limit: 1,
    });

    if (cls.length > 0) cls = cls[0];
    else cls = "";

    if (cls && !_.isEmpty("" + cls)) {
      return resolve({
        pstrcref: cls.pstrcref,
        pstrccde: cls.pstrccde,
        pstrcdat: cls.pstrcdat,
        pstrcven: cls.pstrcven,
        pstrcins: cls.pstrcins,
        pstrcfrt: cls.pstrcfrt,
        pstrctot: cls.pstrctot,
      });
    } else return resolve(false);
  });
}

function member_application(member_id, pending_ind) {
  return new Promise(async (resolve, reject) => {
    let option = {
      psmbruid: member_id,
    };

    if (pending_ind) option.psaplsts = ["PEN", "PPY"];

    let application = await psmbrapl.findOne({
      where: option,
      raw: true,
    });

    if (application)
      return resolve({
        psaplref: application.psaplref,
        psapltyp: application.psapltyp,
        psaplsts: application.psaplsts,
        psaplstd: application.psaplstd,
        psaplrmk: application.psaplrmk,
      });
    else return resolve(false);
  });
}

function setup_reminder(member_id, type, key, date) {
  return new Promise(async (resolve, reject) => {
    let reminder_date = new Date(date);
    let start_time = new Date(reminder_date);
    let end_time = new Date(reminder_date);
    start_time.setHours(0, 0, 0, 0);
    end_time.setHours(23, 59, 59, 999);

    // Check Reminder Existence
    let dup_check = await psmbrrmd.findOne({
      where: {
        psmbruid: member_id,
        psrmdtyp: type,
        psrmddat: {
          [Op.and]: [{ [Op.gte]: start_time }, { [Op.lte]: end_time }],
        },
      },
      raw: true,
    });
    if (dup_check) {
      console.log("Record Exists");
      return resolve(false);
    }

    let reminder_body = {
      psmbruid: member_id,
      psrmdtyp: type,
      psrmdkey: key,
      psrmddat: reminder_date,
    };

    await psmbrrmd.create(reminder_body);

    return resolve(true);
  });
}

function adjust_member_tier(member_id, designation) {
  return new Promise(async (resolve, reject) => {
    let current_tier = await psmbrths.findAll({
      where: {
        psmbruid: member_id,
      },
      raw: true,
      attributes: ["psmbrtie"],
      limit: 1,
      order: [["createdAt", "desc"]],
    });
    if (current_tier && current_tier.length > 0) current_tier = current_tier[0];
    else current_tier = "";

    // Find Current Tier
    let tier_obj = await psdsgpar.findOne({
      where: {
        psdsgcde: designation,
      },
      raw: true,
    });
    if (!tier_obj) {
      console.log("Tier Not Found");
      return resolve(false);
    }

    let create_option = {
      psmbrtie: designation,
      psmbrind: "U",
      pstieacm: 0,
      psmbruid: member_id,
    };
    if (!current_tier && !_.isEmpty("" + current_tier))
      create_option.psmbrpte = current_tier.psmbrtie;

    await psmbrths.create(create_option, {
      where: {
        psmbruid: member_id,
      },
    });

    await psmbrprf.update(
      {
        psmbrtyp: designation,
        psmbrtad: new Date()
      },
      {
        where: {
          psmbruid: member_id,
        },
      }
    );

    return resolve(true);
  });
}

function get_display_name(id) {
  return new Promise(async (resolve, reject) => {
    let name = "";

    let member = await psmbrprf.findOne({
      where: { [Op.or]: [{ psmbruid: id }, { psmbreml: id }] },
      raw: true,
    });
    if (member)
      name = member.psmbrfnm
        ? member.psmbrfnm
        : member.psmbrpnm
          ? member.psmbrpnm
          : member.psmbrnme;
    else {
      let user = await psusrprf.findOne({ where: { psusrunm: id }, raw: true });
      if (user) name = user.psusrnam;
    }
    return resolve(name);
  });
}

function generate_member_id(plan, category) {
  return new Promise(async (resolve, reject) => {
    // Get Next Running Sequence
    let next_running = 1;
    // Check Reserve
    let reserve = await psuidrsv.findOne({
      where: {
        psrsvcat: category,
      },
      raw: true,
    });

    while (reserve) {
      next_running = next_running + 1;
      reserve = await psuidrsv.findOne({
        where: {
          pstiecde: plan,
          psrsvnum: next_running,
        },
        raw: true,
      });
    }

    // Update Running Number
    await syrnsqpf.update(
      {
        current: next_running,
      },
      {
        where: {
          id: running.id,
        },
      }
    );

    return resolve(running);
  });
}

async function getAllSuccessors(memberId, option, includeSelf, adminInd) {

  if (adminInd) return await psmbrprf.findAll({ where: option, raw: true, });
  // Fetch all members and applications in a single query for each.
  let members = await psmbrprf.findAll({ raw: true });
  let applications = await psagtapl.findAll({ raw: true });

  // Create dictionaries for quick lookup.
  const memberDict = members.reduce((acc, member) => {
    acc[member.psmbruid] = member;
    return acc;
  }, {});
  // const memberDict2 = members.reduce((acc, member) => {
  //   acc[member.psaplrcb] = member;
  //   return acc;
  // }, {});

  // const appDict = applications.reduce((acc, app) => {
  //   acc[app.psaplref] = app;
  //   return acc;
  // }, {});

  // const appDict2 = applications.reduce((acc, app) => {
  //   acc[app.psaplidn] = app;
  //   return acc;
  // }, {});

  // Add id and prev fields for each member in one go.
  const items = members.map(member => {
    // const app = appDict[member.psaplref];
    // if (app) {
    member.id = member.psmbruid;
    member.prev = memberDict[member.psaplrcb]?.psmbruid || "";
    // } else {
    //   member.id = null;
    //   member.prev = "";
    // }
    return member;
  });

  // Initialize result and visited set for tracking.
  const result = [];
  const visited = new Set();

  // Find the initial application object for the given memberId.
  const currentMbrObj = memberDict[memberId];
  // const currentAplObj = appDict[currentMbrObj?.psaplref];

  // Stack-based DFS to find all successors.
  const stack = [{ id: currentMbrObj?.psmbruid, ...currentMbrObj }];
  while (stack.length > 0) {
    const currentItem = stack.pop();
    if (!currentItem || visited.has(currentItem.id)) continue;

    visited.add(currentItem.id);
    if (includeSelf) {
      result.push(currentItem);
    } else {
      if (currentItem.id !== currentMbrObj?.psmbruid)
        result.push(currentItem);

    }
    // Push all items with `prev` equal to current item's id.
    items.forEach(item => {
      if (item.prev === currentItem.id && !visited.has(item.id)) {
        stack.push(item);
      }
    });
  }

  // Filter results based on `option` and member IDs.
  const resultIds = result.map(item => item.psmbruid);
  const filteredMembers = await psmbrprf.findAll({
    where: { psmbruid: { [Op.in]: resultIds }, ...option },
    raw: true,
  });

  return filteredMembers;
}

async function getHq(memberId) {
  // if (adminInd) return null; // Admin case - no hierarchy needed.

  // Fetch all members and create a lookup dictionary.
  let members = await psmbrprf.findAll({ raw: true });
  const memberDict = members.reduce((acc, member) => {
    acc[member.psmbruid] = member;
    return acc;
  }, {});

  // Start from the given member and traverse up the hierarchy.
  let currentMember = memberDict[memberId];
  let highestMember = currentMember;

  while (currentMember && currentMember.psaplrcb) {
    const parentMember = memberDict[currentMember.psaplrcb];
    if (!parentMember) break; // Stop if no more parent found.
    highestMember = parentMember;
    currentMember = parentMember;
  }

  return highestMember
}


async function get_member_details(member_id) {
  return new Promise(async (resolve, reject) => {
    let member = await psmbrprf.findOne({
      where: {
        psmbruid: member_id
      }, raw: true
    });
    if (!member) return reject("NORECORDFOUND");

    member.application = await psagtapl.findOne({
      where: {
        psaplref: member.psaplref
      }, raw: true
    });
    if (!member.application) return reject("NORECORDFOUND");

    return resolve(member);
  })
}

async function check_promotion_eligibility(member) {
  return new Promise(async (resolve, reject) => {
    // Check Current Tier
    let designation = await psdsgpar.findOne({
      where: {
        psdsgcde: member.psmbrtyp
      }, raw: true
    });

    if (designation.psdsgtue == 'Y') {
      // Check Promotion Rules
      let last_tier_date = new Date(member.psmbrtad);
      last_tier_date.setHours(0, 0, 0, 0);
      let today_date = new Date();
      today_date.setHours(23, 59, 59, 999);

      let next_promotion_date = new Date(last_tier_date);
      next_promotion_date.setHours(23, 59, 59, 999);
      if (designation.psdsgust == 'MTH') {
        next_promotion_date.setMonth(next_promotion_date.getMonth() + parseInt(designation.psdsgusd));
      } else if (designation.psdsgust == 'YRS') {
        next_promotion_date.setFullYear(next_promotion_date.getFullYear() + parseInt(designation.psdsgusd))
      } else {
        next_promotion_date.setDate(next_promotion_date.getDate() + parseInt(designation.psdsgusd))
      }

      // 1. Check Sales -- Group
      let group_sales = await get_group_sales(member.psmbruid, last_tier_date, next_promotion_date, designation.psdsgsst);
      if (parseFloat(group_sales) < parseFloat(designation.psdsgugs)) return resolve(false) // Not Eligible

      // 2. Check Sales -- Personal
      let personal_sales = await get_personal_sales(member.psmbruid, last_tier_date, next_promotion_date, designation.psdsgsst);
      if (parseFloat(personal_sales) < parseFloat(designation.psdsgugs)) return resolve(false) // Not Eligible

      // 3. Check Number of Promotion to x Rank
      let new_recruit_count = await get_new_recruit_count(member.psmbruid, last_tier_date, next_promotion_date, designation.psdsguss, designation.psdsgsst);
      if (parseInt(new_recruit_count) < parseInt(designation.psdsgunr)) return resolve(false) // Not Eligible

      // 4. Check Number of Promotion 
      let downline_promotion_count = await get_downline_promotion_count(member.psmbruid, last_tier_date, next_promotion_date, designation.psdsgupr)
      if (parseInt(downline_promotion_count) < parseInt(designation.psdsgupn)) return resolve(false) // Not Eligible

      // 5. Write to Promotion Record
      await psmbrprm.create({
        psprmref: uuidv4(),
        psmbruid: member.psmbruid,
        psprmcur: member.psmbrrol,
        psprmnxt: designation.psdsgcde,
        psprmind: "U",
        psprmpsd: new Date(),
      });

      return resolve(true);
    }
  })
}

async function check_demotion(member, today) {
  return new Promise(async (resolve, reject) => {
    let member_last_tierup = new Date(member.psmbrtad);
    let validate_date = new Date(member.psmbrtad);

    let tier = await psdsgpar.findOne({
      where: {
        psdsgcde: member.psmbrtyp
      }, raw: true
    });
    if (!tier) return reject("001"); // Tier not found
    if (tier.psdsgmid != 'Y') return resolve(false);

    let maintain = true;
    // Check Group Sales & Personal Sales within x Month
    validate_date.setMonth(validate_date.getMonth() + parseInt(tier.psdsgmsd));
    let personal_sales = await get_personal_sales(member.psmbruid, member_last_tierup, validate_date, tier.psdsgmmt);
    let group_sales = await get_group_sales(member.psmbruid, member_last_tierup, validate_date, tier.psdsgmmt);
    if (perseFloat(personal_sales) < parseFloat(tier.psdsgmps)) maintain = false;
    if (maintain && (perseFloat(group_sales) < parseFloat(tier.psdsgmgs))) maintain = false;

    // Check Active New Recruits within x Month
    let new_recruits = await get_new_recruit_count(member.psmbruid, member_last_tierup, validate_date, tier.psdsgmss, tier.psdsgmnt);
    if (maintain && (parseInt(new_recruits) < parseInt(tier.psdsgmnr))) maintain = false;

    // Check Downline Promotion within x Month
    let downline_promotion = await get_downline_promotion_count(member.psmbruid, member_last_tierup, validate_date, tier.psdsgmpr);
    if (maintain && (parseInt(downline_promotion) < parseInt(tier.psdsgmpn))) maintain = false;

    if (!maintain) {
      // Find Previous Tier
      let previous_tier = await pstiepar.findOne({
        where: {
          psdsgsqn: parseInt(tier.psdsgsqn) + 1
        }, raw: true, attributes: ['psdsgcde']
      });
      if (previous_tier) {
        // Write Approval Request
        await psmbrprm.create({
          psprmref: uuidv4(),
          psmbruid: member.psmbruid,
          psprmcur: member.psmbrrol,
          psprmnxt: previous_tier.psdsgcde,
          psprmind: "D",
          psprmpsd: new Date(),
        });
        return resolve(true);
      } else return resolve(false)
    } else return resolve(false);
  })
}

function get_personal_sales(member_id, from_date, to_date, sales_type) {
  return new Promise(async (resolve, reject) => {
    let option = {
      psmbruid: member_id,
      psconesd:
      {
        [Op.and]: [
          { [Op.gte]: from_date },
          { [Op.lte]: to_date }
        ]
      }
    }

    if (sales_type && !_.isEmpty('' + sales_type)) option.pscomstp = sales_type;
    let sales = await psconmas.sum('psconamt', {
      where: option
    }).catch(err => {
      console.log("Error Calculating Sales", err);
      return resolve(0);
    })
    return resolve(sales ? sales : 0)
  })
}

function get_group_sales(member_id, from_date, to_date, sales_type) {
  return new Promise(async (resolve, reject) => {
    let direct_agents = await psmbrprf.findAll({
      where: {
        psaplrcb: member_id
      }, raw: true, attributes: ['psmbruid']
    });

    let total_sales = 0;
    for (var i = 0; i < direct_agents.length; i++) {
      let agt = direct_agents[i];
      console.log(agt, "AGENT")
      let sales = await get_personal_sales(agt.psmbruid, from_date, to_date, sales_type).catch(err => {
        console.log("Failed to get Sales for Download: " + agt.psmbruid);
        return 0;
      });
      console.log(sales, "SALES")
      total_sales = total_sales + parseFloat(sales);
    }

    let personal_sales = await get_personal_sales(member_id, from_date, to_date, sales_type).catch(err => {
      console.log("Failed to get Personal Sales");
      return 0;
    });

    total_sales = total_sales + parseFloat(personal_sales);

    return resolve(total_sales);
  })
}

function get_new_recruit_count(member_id, from_date, to_date, sales_requirement, sales_type, obj_indicator) {
  return new Promise(async (resolve, reject) => {
    let new_recruits = await psagtapl.findAll({
      where: {
        psaplrcb: member_id,
        psaplsts: "APV",
        psaplapd: {
          [Op.and]: [
            { [Op.gte]: from_date },
            { [Op.lte]: to_date }
          ]
        }
      }, raw: true, attributes: ['psaplref']
    }).catch(err => {
      console.log("Count new Recruits Error", err);
      return resolve(0);
    });

    for (var i = 0; i < new_recruits.length; i++) {
      let obj = new_recruits[i];
      let member = await psmbrprf.findOne({
        where: {
          psaplref: obj.psaplref
        }, raw: true, attributes: ['psmbruid']
      });
      if (member) obj.member_id = member.psmbruid
      else obj.member_id = "";
    }

    let sales = [];
    if (sales_requirement && !_.isEmpty('' + sales_requirement)) {
      for (var i = 0; i < new_recruits.length; i++) {
        let obj = new_recruits[i];

        if (obj.member_id && !_.isEmpty(obj.member_id)) {
          let sales_count = await psconmas.count({
            where: {
              psmbruid: obj.member_id,
              pscomstp: sales_type,
              psconesd:
              {
                [Op.and]: [
                  { [Op.gte]: from_date },
                  { [Op.lte]: to_date }
                ]
              }
            }
          });

          if (parseInt(sales_count) >= parseInt(sales_requirement)) {
            obj.sales_count = sales_count;
            sales.push(obj)
          }
        }
      }
    } else sales = new_recruits;

    if (obj_indicator) return resolve(sales);
    else return resolve(sales.length);
  })
}

function get_downline_promotion_count(member_id, from_date, to_date, promote_to, obj_indicator) {
  return new Promise(async (resolve, reject) => {
    // Get Downline Members
    let downlines = await psmbrprf.findAll({
      where: {
        psaplrcb: member_id
      }, raw: true, attributes: ['psmbruid']
    });

    let downline_uid = [];
    for (var i = 0; i < downlines.length; i++) {
      let obj = downlines[i];
      downline_uid.push(obj.psmbruid)
    }

    // Check Recent Promotions
    let promoted_member = await psmbrths.findAll({
      where: {
        psmbruid: downline_uid,
        psmbrind: "U",
        psmbrtie: promote_to,
        createdAt: {
          [Op.and]: [
            { [Op.gte]: from_date },
            { [Op.lte]: to_date },
          ]
        }
      }, raw: true
    });

    if (obj_indicator) return resolve(promoted_member)
    else return resolve(promoted_member.length);
  })
}

function get_member_contract_count(member_id, from_date, to_date, sales_type) {
  return new Promise(async (resolve, reject) => {
    let sales_count = await psconmas.count({
      where: {
        psmbruid: member_id,
        pscomstp: sales_type,
        psconesd:
        {
          [Op.and]: [
            { [Op.gte]: from_date },
            { [Op.lte]: to_date }
          ]
        }
      }
    });

    return resolve(sales_count ? parseInt(sales_count) : 0)
  })
}

function get_member_tag(member) {
  return new Promise(async (resolve, reject) => {
    // Find Company
    let company = await pscompar.findOne({
      where: {
        pscomuid: member.psmbrcom
      }, raw: true
    });
    if (!company) return resolve("");

    // Find Designation
    let designation = await psdsgpar.findOne({
      where: {
        psdsgcde: member.psmbrtyp
      }, raw: true
    });
    if (!designation) return resolve("");

    let user_tag = company.pscompre ? company.pscompre : "";
    if (user_tag && !_.isEmpty('' + user_tag)) {
      if (designation.psdsgpre && !_.isEmpty('' + designation.psdsgpre)) user_tag = user_tag + "-" + designation.psdsgpre
    }

    if (user_tag && !_.isEmpty('' + user_tag)) {
      user_tag = user_tag + "-" + member.psmbruid
    } else user_tag = member.psmbruid;

    return resolve(user_tag);
  })
}

function find_downline(member) {
  return new Promise(async (resolve, reject) => {

    let downline_uids = [];
    let downlines = await psmbrprf.findAll({
      where: {
        psaplrcb: member
      }, raw: true, attributes: ['psmbruid']
    })
    for (var i = 0; i < downlines.length; i++) {
      downline_uids.push(downlines[i].psmbruid);
    }

    return resolve(downline_uids);
  })
}

module.exports = {
  member_current_tier,
  member_appointment,
  member_application,
  setup_reminder,
  adjust_member_tier,
  get_display_name,
  getAllSuccessors,
  check_promotion_eligibility,
  get_personal_sales,
  get_group_sales,
  get_new_recruit_count,
  get_downline_promotion_count,
  get_member_details,
  get_member_contract_count,
  getHq,
  get_member_tag,
  find_downline
};
