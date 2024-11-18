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

function adjust_member_tier(member_id, tier) {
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
    let tier_obj = await pstiepar.findOne({
      where: {
        pstiecde: tier,
      },
      raw: true,
    });
    if (!tier_obj) {
      console.log("Tier Not Found");
      return resolve(false);
    }

    let create_option = {
      psmbrtie: tier,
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
        psmbrtyp: tier,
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

async function getAllSuccessors(memberId, option, includeSelf) {
  // Fetch all members and applications in a single query for each.
  let members = await psmbrprf.findAll({ raw: true });
  let applications = await psagtapl.findAll({ raw: true });
  
  // Create dictionaries for quick lookup.
  const memberDict = members.reduce((acc, member) => {
    acc[member.psmbruid] = member;
    return acc;
  }, {});

  const appDict = applications.reduce((acc, app) => {
    acc[app.psaplref] = app;
    return acc;
  }, {});

  const appDict2= applications.reduce((acc, app) => {
    acc[app.psaplidn] = app;
    return acc;
  }, {});

  // Add id and prev fields for each member in one go.
  const items = members.map(member => {
    const app = appDict[member.psaplref];
    if (app) {
      member.id = app.psaplidn;
      member.prev = appDict2[app.psaplrcb]?.psaplidn || "";
    } else {
      member.id = null;
      member.prev = "";
    }
    return member;
  });

  // Initialize result and visited set for tracking.
  const result = [];
  const visited = new Set();

  // Find the initial application object for the given memberId.
  const currentMbrObj = memberDict[memberId];
  const currentAplObj = appDict[currentMbrObj?.psaplref];

  // Stack-based DFS to find all successors.
  const stack = [{ id: currentAplObj?.psaplidn }];
  while (stack.length > 0) {
    const currentItem = stack.pop();
    if (!currentItem || visited.has(currentItem.id)) continue;
    
    visited.add(currentItem.id);
    if(includeSelf){
      result.push(currentItem);
    }else{
      if (currentItem.id !== currentAplObj?.psaplidn) 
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


module.exports = {
  member_current_tier,
  member_appointment,
  member_application,
  setup_reminder,
  adjust_member_tier,
  get_display_name,
  getAllSuccessors,
};
