const db = require("../models");
const Op = db.Sequelize.Op;
const _ = require("lodash");
const { v4: uuidv4 } = require("uuid");

// Model
const psmbrprf = db.psmbrprf;
const psconmas = db.psconmas;
const psconcom = db.psconcom;
const psconpsn = db.psconpsn;
const psprdpar = db.psprdpar;
const psprdcom = db.psprdcom;
const psdsgpar = db.psdsgpar;
const psconcmb = db.psconcmb;
const psmbrtrx = db.psmbrtrx;
const pstrnscd = db.pstrnscd;
const pswdypar = db.pswdypar;
const psholpar = db.psholpar;
const psddtpar = db.psddtpar;

// Constant

// Common
const connection = require("../common/db");

function calculate_commission(contract, year, processing_date) {
  return new Promise(async (resolve, reject) => {
    try {
      if (!year || _.isEmpty('' + year)) year = 1;

      let product = await psprdpar.findOne({
        where: {
          psprdcde: contract.psprdcde
        }, raw: true
      });
      if (!product) return reject("01"); // Product Not Found

      let commission_by_level = await psprdcom.findAll({
        where: {
          psprdcde: contract.psprdcde
        }, raw: true
      });
      if (commission_by_level.length < 1) return reject("02"); // Commission Not Defined

      // Get Relevant Commission Issued To  
      let contract_persons = await psconpsn.findAll({
        where: {
          psconuid: contract.psconuid,
          pspsntyp: { [Op.ne]: "CUS" }
        }, raw: true
      });
      if (contract_persons.length < 1) return reject("03"); // Missing Contract Persons

      // Group the Person & Commission Earnable in %
      // let max_commission_perc = 10;
      let formatted_person = await Promise.all(contract_persons.map(async person => {
        // Find the matching designation
        const matchingDesignation = commission_by_level.find(
          des => des.pscomdsg === person.pspsndsg
        );

        // Check Current Designation to get the Position
        let designation = await psdsgpar.findOne({
          where: {
            psdsgcde: matchingDesignation.pscomdsg
          }, raw: true
        });

        let comm_perc = 0;
        let o_comm_perc = 0;
        let p_comm_tc = "";
        let o_comm_tc = "";
        switch (year) {
          case 1:
            comm_perc = parseFloat(matchingDesignation.pscomfyr);
            o_comm_perc = parseFloat(matchingDesignation.pscomofy);
            p_comm_tc = matchingDesignation.pscomftc;
            o_comm_tc = matchingDesignation.pscomoct;
            break;
          case 2:
            comm_perc = parseFloat(matchingDesignation.pscomsyr);
            o_comm_perc = parseFloat(matchingDesignation.pscomosy);
            p_comm_tc = matchingDesignation.pscomstc;
            o_comm_tc = matchingDesignation.pscomost;
            break;
          case 3:
            comm_perc = parseFloat(matchingDesignation.pscomtyr);
            o_comm_perc = parseFloat(matchingDesignation.pscomoty);
            p_comm_tc = matchingDesignation.pscomttc;
            o_comm_tc = matchingDesignation.pscomott;
            break;
          default:
            break;
        }

        // if (designation.psdsgsqn == 1) max_commission_perc = comm_perc;

        // if (!max_commission_perc || max_commission_perc == 0) max_commission_perc = comm_perc;
        // else if (max_commission_perc < comm_perc) max_commission_perc = comm_perc;

        return {
          pspsnuid: person.pspsnuid,
          pspsntyp: person.pspsntyp,
          pspsndsg: person.pspsndsg,
          comm_perc: parseFloat(comm_perc),
          o_comm_perc: parseFloat(o_comm_perc),
          position: designation && designation.psdsgsqn ? designation.psdsgsqn : 99,
          p_comm_tc,
          o_comm_tc
        }
      })
      )

      formatted_person.sort((a, b) => b.position - a.position);

      // Check Product Closing Date
      let deadline_date = product.psprddac;
      let today = new Date(processing_date);
      today.setDate(parseInt(deadline_date));
      today.setHours(0, 0, 0, 0);

      let trustdeed_return = new Date(contract.pscomtrn);
      trustdeed_return.setHours(0, 0, 0, 0);

      let comm_amount = 0;
      let isHalf = false;
      if (year == 1 && today.getTime() < trustdeed_return.getTime()) {
        // Pay in Half
        comm_amount = parseFloat(contract.psconamt) / 2;
        isHalf = true;
      } else {
        // Pay in Full
        comm_amount = parseFloat(contract.psconamt);
      }

      // Get Max Commission Entitled
      // let total_commission_assigned = 0;
      // let commission_balance = max_commission_perc;
      let to_issue = [];
      let earned_from = "";
      let contract_agent = "";
      for (var i = 0; i < formatted_person.length; i++) {
        let person = formatted_person[i];
        let comm_entitled = 0;
        let perc_entitled = 0;
        let comm_tc = "";
        if (person.pspsntyp == 'AGT') {
          // Direct Commission
          // Check how much $ entitle
          // total_commission_assigned = total_commission_assigned + person.comm_perc
          // commission_balance = commission_balance - total_commission_assigned;
          comm_entitled = parseFloat(comm_amount) * (person.comm_perc / 100);
          perc_entitled = person.comm_perc;
          earned_from = person.pspsnuid;
          contract_agent = person;
          comm_tc = person.p_comm_tc;
        } else {
          // Overriding Commission
          let entitle_comm = 0;

          // if (commission_balance > 0) {
          // Check if Upline eligible to take or not
          if (person.pspsndsg == contract_agent.pspsndsg) {
            const matchingDesignation = commission_by_level.find(
              des => des.pscomdsg === person.pspsndsg
            );

            let comm_entitlement = matchingDesignation.pscombbn && matchingDesignation.pscombbn == 'Y' && year == 1 ? true : false;
            if (comm_entitlement) {
              // Entitle Take Spin off Bonus
              // if (commission_balance < (parseFloat(matchingDesignation.pscombbp)))
              //   entitle_comm = commission_balance;
              // else
              entitle_comm = parseFloat(matchingDesignation.pscombbp)

              // total_commission_assigned = total_commission_assigned + entitle_comm;
              // commission_balance = commission_balance - total_commission_assigned;
              comm_entitled = parseFloat(comm_amount) * (entitle_comm / 100);
              perc_entitled = entitle_comm;
              comm_tc = matchingDesignation.pscombbt;
            }
          } else if (person.position < contract_agent.position) {
            // Entitle take Commission
            // if (parseFloat(commission_balance) > 0) {
            // if (commission_balance < parseFloat(person.o_comm_perc))
            // entitle_comm = commission_balance;
            // else
            entitle_comm = parseFloat(person.o_comm_perc);

            // total_commission_assigned = total_commission_assigned + entitle_comm;
            // commission_balance = commission_balance - entitle_comm;
            comm_entitled = parseFloat(comm_amount) * (entitle_comm / 100);
            perc_entitled = entitle_comm;
            comm_tc = person.o_comm_tc;
            // }
          }
          // } else comm_entitled = 0;
        }

        if (comm_entitled) {
          let comm_reference = uuidv4();
          let issue_comm = {
            agent_uid: person.pspsnuid,
            contract_uid: contract.psconuid,
            entitled_perc: perc_entitled,
            entitled_amnt: comm_entitled,
            reference: comm_reference,
            earned_from: person.pspsntyp == 'AGT' ? "" : earned_from,
            comm_type: person.pspsntyp == 'AGT' ? "P" : "O",
            comm_tc: comm_tc
          }

          if (isHalf) {
            issue_comm.pending = {
              entitled_perc: perc_entitled,
              entitled_amnt: comm_entitled,
            }
            issue_comm.issue_type = "H"
          } else {
            issue_comm.pending = {};
            issue_comm.issue_type = "F"
          }
          to_issue.push(issue_comm);
        }

        // if ((max_commission_perc - total_commission_assigned) < 0) break;
      }

      if (to_issue.length > 0) {
        await write_comm_issued(to_issue, contract.psconcry, product).catch(err => {
          console.log("Error Issue Commission", err);
          return reject("04") // Issue Comission Error
        })
      }

      return resolve(true);
    } catch (err) {
      return reject(err);
    }
  })
}

function write_comm_issued(to_issue, contract_year, product) {
  return new Promise(async (resolve, reject) => {
    let success = true;
    const t = await connection.sequelize.transaction();
    for (var i = 0; i < to_issue.length; i++) {
      let obj = to_issue[i];

      try {
        // Write psconcom
        await psconcom.create({
          pscomref: obj.reference,
          psconuid: obj.contract_uid,
          psmbruid: obj.agent_uid,
          pscomamt: obj.entitled_amnt,
          pscompec: obj.entitled_perc,
          pscomtyp: obj.comm_type,
          pscomern: obj.earned_from ? obj.earned_from : ""
        }, { transaction: t }).catch(err => {
          connsole.log("Error Writing Commission", err);
          success = false;
        })
        if (!success) break;

        // Update Last Commission Calculate Date
        let processing_date = new Date();
        let payload = {
          psconlcd: processing_date,
          psconcry: contract_year + 1
        }
        if (parseInt(product.psprdten) > 0 && ((contract_year + 1) == product.psprdten)) {
          payload.psconcmf = 'Y'
        } else if (parseInt(product.psprdten) == 0) {
          payload.psconcmf = 'Y'
        }

        await psconmas.update(payload, {
          where: {
            psconuid: obj.contract_uid
          }, transaction: t
        }).catch(err => {
          success = false;
        });
        if (!success) break;

        // Update Agent Balance -- Full
        await write_transaction(obj.agent_uid, obj.reference, obj.entitled_amnt, processing_date, obj.comm_tc, obj.earned_from, t).catch(err => {
          console.log("Failed to Write Full Commission", err);
          success = false;
        });
        if (!success) break;

        if (obj.issue_type == 'H' && obj.pending && !_.isEmpty('' + obj.pending)) {
          // Write psconcmb
          await psconcmb.create({
            pscomref: obj.reference,
            psmbruid: obj.agent_uid,
            psconuid: obj.contract_uid,
            pscomamt: obj.pending.entitled_amnt,
            pscompec: obj.pending.entitled_perc
          }, { transaction: t }).catch(err => {
            console.log("Error Writing Commission Balance", err);
            success = false;
          });
          if (!success) break;

          // Update Agent Balance -- Half
          await write_transaction(obj.agent_uid, obj.reference, obj.pending.entitled_amnt, processing_date, obj.comm_tc, obj.earned_from, t).catch(err => {
            console.log("Failed to Write Pending Transaction", err);
            success = false
          });
          if (!success) break;
        }
      } catch (err) {
        success = false;
        console.log("Failed to Write Commission", obj.contract_uid);
        break;
      }
    }
    if (!success) {
      await t.rollback();
      return resolve(false);
    }
    else {
      await t.commit();
      return resolve(true);
    }

  })
}

function write_half_comm_issued(to_issue) {
  return new Promise(async (resolve, reject) => {
    let success = true;
    const t = await connection.sequelize.transaction();
    for (var i = 0; i < to_issue.length; i++) {
      let obj = to_issue[i];

      try {
        // Find Actual Contract
        let contract = await psconmas.findOne({
          where: {
            psconuid: obj.psconuid
          }, raw: true
        });
        let proceed = false;
        if (contract && contract.pscomtrn) {
          let return_date = new Date(contract.pscomtrn);
          if (return_date && !_.isNaN(return_date.getTime())) proceed = true;
        }

        if (proceed) {
          // Find Previous Commission Issued
          let prev_comm = await psconcom.findOne({
            where: {
              pscomref: obj.pscomref
            }, raw: true, attributes: ['pscomern', 'pscomtyp']
          });
          if (!prev_comm) break;

          // Write psconcom
          let ref = uuidv4();
          await psconcom.create({
            pscomref: ref,
            psconuid: obj.psconuid,
            psmbruid: obj.psmbruid,
            pscomamt: obj.pscomamt,
            pscompec: obj.pscompec,
            pscomtyp: prev_comm.pscomtyp,
            pscomern: prev_comm.pscomern
          }, { transaction: t }).catch(err => {
            console.log("Error Writing Commission", err);
            success = false;
          })
          if (!success) break;

          // Update Last Commission Calculate Date
          let processing_date = new Date();
          await psconmas.update({
            psconlcd: processing_date
          }, {
            where: {
              psconuid: obj.psconuid
            }, transaction: t
          }).catch(err => {
            success = false;
          });
          if (!success) break;

          // Update Agent Balance -- Half
          await write_transaction(obj.psmbruid, ref, obj.pscomamt, processing_date, "10", prev_comm.pscomern, t).catch(err => {
            console.log("Failed to Write Balance Commission", err);
            success = false;
          });

          // Reverse Pending Balance -- Half
          await write_transaction(obj.psmbruid, ref, obj.pscomamt, processing_date, "25", prev_comm.pscomern, t).catch(err => {
            console.log("Failed to Reverse Previous Balance Commission", err);
            success = false;
          });

          // Update Balance File
          await psconcmb.update({
            pscomsts: "C"
          }, {
            where: {
              id: obj.id
            }, transaction: t
          });

          if (!success) break;
        }
      } catch (err) {
        success = false;
        console.log("Failed to Write Commission", obj);
        break;
      }
    }
    if (!success) {
      await t.rollback();
      return resolve(false);
    }
    else {
      await t.commit();
      return resolve(true);
    }

  })
}

function manual_adjustment(agent_id, adjustment_amount, processing_date, tc, external_reference) {
  return new Promise(async (resolve, reject) => {
    let agent = await psmbrprf.findOne({
      where: {
        psmbruid: agent_id
      }, raw: true
    });
    if (!agent) return reject("NORECORDFOUND");

    let transaction_code = await pstrnscd.findOne({
      where: {
        pstrnscd: tc
      }, raw: true
    });
    if (!transaction_code) return reject("TCNOTDEFINED");

    let latest_balance = transaction_code.pstrnaf1 == 'BAL' ? agent.pscombal : agent.pspenbal;
    latest_balance = latest_balance + adjustment_amount;

    // Write Agent Transaction
    await psmbrtrx.create({
      psmbruid: agent_id,
      psextref: external_reference,
      pstrxamt: adjustment_amount,
      pstrxcde: tc,
      pstrxamb: "",
      pstrxcbl: latest_balance,
      pstrxdat: processing_date
    }, { transaction: t }).catch(err => {
      console.log("Failed to Write Member Transaction");
      return reject(err);
    });

    // Update Balance
    let option = {}
    if (transaction_code.pstrnaf1 == 'BAL') option.pscombal = latest_balance;
    else option.pspenbal = latest_balance;

    await psmbrprf.update(option, {
      where: {
        id: agent.id
      }, transaction: t
    }).catch(err => {
      console.log("Failed to Update Agent Latest Balance");
      return reject(err);
    });

    return resolve(true);
  })
}

function write_transaction(agent_id, external_reference, issue_amount, processing_date, tc, earned_from, t) {
  return new Promise(async (resolve, reject) => {
    let agent = await psmbrprf.findOne({
      where: {
        psmbruid: agent_id
      }, raw: true
    });
    if (!agent) return reject("NORECORDFOUND");

    let transaction_code = await pstrnscd.findOne({
      where: {
        pstrnscd: tc
      }, raw: true
    });

    if (!transaction_code) return reject("TCNOTDEFINED");

    let latest_balance =
      transaction_code.pstrnaf1 == 'BAL' ?
        agent.pscombal ? parseFloat(agent.pscombal) : 0
        : agent.pspenbal ? parseFloat(agent.pspenbal) : 0;

    if (transaction_code.pstrndcr == 'CR')
      latest_balance = latest_balance + parseFloat(issue_amount);
    else latest_balance = latest_balance - parseFloat(issue_amount);

    // Write Agent Transaction
    await psmbrtrx.create({
      psmbruid: agent_id,
      psextref: external_reference,
      pstrxamt: issue_amount,
      pstrxcde: tc,
      pstrxamb: earned_from,
      pstrxcbl: latest_balance,
      pstrxdat: processing_date
    }, { transaction: t }).catch(err => {
      console.log("Failed to Write Member Transaction");
      return reject(err);
    });

    // Update Balance
    let option = {
      pscombal: parseFloat(agent.pscombal),
      pspenbal: parseFloat(agent.pspenbal)
    }
    if (transaction_code.pstrnaf1 == 'BAL') option.pscombal = latest_balance;
    else option.pspenbal = latest_balance;

    // if (tc.pstrnrec && !_.isEmpty('' + tc.pstrnrec)) {
    //   let reversal_tc = await pstrnscd.findOne({
    //     where: {
    //       pstrnscd: tc.pstrnrec
    //     }, raw: true
    //   });

    //   if (reversal_tc) {
    //     if (reversal_tc.pstrndcr == 'DR') {
    //       if (reversal_tc.pstrnaf1 == 'UBL') option.pspenbal = parseFloat(option.pspenbal) - parseFloat(issue_amount)
    //       else option.pscombal = parseFloat(option.pscombal) - parseFloat(issue_amount)
    //     } else {
    //       if (reversal_tc.pstrnaf1 == 'UBL') parseFloat(option.pspenbal) = option.pspenbal + parseFloat(issue_amount)
    //       else option.pscombal = parseFloat(option.pscombal) + parseFloat(issue_amount)
    //     }

    //     // Write Reversal Transaction
    //     await psmbrtrx.create({
    //       psmbruid: agent_id,
    //       psextref: external_reference,
    //       pstrxamt: issue_amount,
    //       pstrxcde: reversal_tc.pstrnscd,
    //       pstrxamb: "",
    //       pstrxcbl: option.pspenbal,
    //       pstrxdat: processing_date
    //     }, { transaction: t }).catch(err => {
    //       console.log("Failed to Write Member Transaction");
    //       return reject(err);
    //     });
    //   }
    // }

    await psmbrprf.update(option, {
      where: {
        id: agent.id
      }, transaction: t
    }).catch(err => {
      console.log("Failed to Update Agent Latest Balance");
      return reject(err);
    });

    return resolve(true);
  })
}

function calculate_closing_date(submission_date, product) {
  return new Promise(async (resolve, reject) => {
    submission_date = new Date(submission_date);
    submission_date.setHours(0, 0, 0, 0);

    // Check Monthly Closing Date Parameter
    let submission_month = submission_date.getMonth() + 1;
    let submission_year = submission_date.getFullYear();
    let closing_date_par = await psddtpar.findOne({
      where: {
        psddtmnt: submission_month,
        psddtyer: submission_year
      }, raw: true
    });

    let closing_date = new Date(submission_date);
    console.log("1", closing_date)
    if (closing_date_par) {
      
      console.log("2", closing_date_par)
      let deal_date1 = new Date(closing_date_par.psddtvl1);
      deal_date1.setHours(0, 0, 0, 0);
      let deal_date2 = new Date(closing_date_par.psddtvl2);
      deal_date2.setHours(0, 0, 0, 0);

      
      if (submission_date.getTime() >= deal_date1.getTime()) closing_date = deal_date2
      else closing_date = deal_date1
    } else {
      console.log("DEAL DATE PARAM NOT FOUND")
      return reject("")
      // // Get Next Closing Date
      // let _date = parseInt(closing_date.getDate());
      // if (_date >= parseInt(product.psprddac)) closing_date.setDate(parseInt(product.psprdda2))
      // else closing_date.setDate(parseInt(product.psprddac))

      // let roll_date = false;
      // // Check Working Day
      // let working_day_flag = await check_working_day(closing_date);
      // if (!working_day_flag) {
      //   roll_date = true;
      // } else {
      //   // Check Holiday
      //   let holiday_flag = await check_holiday(closing_date);
      //   if (holiday_flag) roll_date = true;
      // }

      // if (roll_date) {
      //   let next_date = submission_date;
      //   if (product.psprddtp != 'N')
      //     next_date = await move_date(submission_date, product.psprddtp);

      //   return resolve(next_date);
      // } else return resolve(submission_date);
    }

    return resolve(closing_date);
  })
}

// function calculate_closing_date(submission_date, product) {
//   return new Promise(async (resolve, reject) => {
//     submission_date = new Date(submission_date);
//     submission_date.setHours(0, 0, 0, 0);

//     // Get Next Closing Date
//     let closing_date = new Date(submission_date);
//     let _date = parseInt(closing_date.getDate());
//     if (_date >= parseInt(product.psprddac)) closing_date.setDate(parseInt(product.psprdda2))
//     else closing_date.setDate(parseInt(product.psprddac))

//     let roll_date = false;
//     // Check Working Day
//     let working_day_flag = await check_working_day(closing_date);
//     if (!working_day_flag) {
//       roll_date = true;
//     } else {
//       // Check Holiday
//       let holiday_flag = await check_holiday(closing_date);
//       if (holiday_flag) roll_date = true;
//     }

//     if (roll_date) {
//       let next_date = submission_date;
//       if (product.psprddtp != 'N')
//         next_date = await move_date(submission_date, product.psprddtp);

//       return resolve(next_date);
//     } else return resolve(submission_date);
//   })
// }

function day_mapping(day_index) {
  return new Promise((resolve, reject) => {
    let day_code = "";
    switch (day_index) {
      case 0:
        day_code = "SUNDAY";
        break;
      case 1:
        day_code = "MONDAY";
        break;
      case 2:
        day_code = "TUESDAY";
        break;
      case 3:
        day_code = "WEDNESDAY";
        break;
      case 4:
        day_code = "THURSDAY";
        break;
      case 5:
        day_code = "FRIDAY";
        break;
      case 6:
        day_code = "SATURDAY";
        break;
      default:
        break;
    }

    return resolve(day_code)
  })
}

function check_working_day(date) {
  return new Promise(async (resolve, reject) => {
    let day = date.getDay();
    day = await day_mapping(day);

    let working_day = await pswdypar.findOne({
      where: {
        pswdycde: day
      }, raw: true, attributes: ['pswdyind']
    });

    return resolve(working_day.pswdyind && working_day.pswdyind == 'Y' ? true : false)
  })
}

function check_holiday(date) {
  return new Promise(async (resolve, reject) => {
    let date_start = date;
    let date_end = date;
    date_start.setHours(0, 0, 0, 0);
    date_end.setHours(23, 59, 59, 999);

    let holiday = await psholpar.findOne({
      where: {
        psholdat: {
          [Op.and]: [
            { [Op.gte]: date_start },
            { [Op.lte]: date_end },
          ]
        }
      }, raw: true
    });

    if (holiday) return resolve(false);
    else return resolve(true)
  })
}

function move_date(date, move_pattern) {
  return new Promise(async (resolve, reject) => {
    let moving_date = new Date(date);

    let available = await check_working_day(moving_date);
    if (available) available = await check_holiday(moving_date);

    while (!available) {
      // Get Next Available Date First
      if (move_pattern == 'F') {
        moving_date.setDate(moving_date.getDate() + 1)
      } else if (move_pattern = 'B') {
        moving_date.setDate(moving_date.getDate() - 1)
      }

      available = await check_working_day(moving_date);
      if (available) available = await check_holiday(moving_date);
    }

    return resolve(moving_date);
  })
}

module.exports = {
  calculate_commission,
  manual_adjustment,
  calculate_closing_date,
  write_half_comm_issued
};
