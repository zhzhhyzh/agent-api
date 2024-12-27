// Member Promotion History

module.exports = (sequelize, Sequelize) => {
  const psmbrprm = sequelize.define("psmbrprm", {
    psprmref: {
      type: Sequelize.STRING(255),
      allowNull: false
      // Promotion Reference
    },
    psmbruid: {
      type: Sequelize.STRING(255),
      allowNull: false
      // Member ID
    },
    psprmcur: {
      type: Sequelize.STRING(25),
      allowNull: false
      // Current Designation
    },
    psprmnxt: {
      type: Sequelize.STRING(25),
      allowNull: false
      // Next Designation
    },
    psprmind: {
      type: Sequelize.STRING(10),
      allowNull: false
      // Designation Up/Down Indicator (TIEIND: U - Tier up, D - Tier Down)
    },
    psprmsts: {
      type: Sequelize.STRING(10),
      defaultValue: "PEN"
      // Promotion Approval Status (APRV)
    },
    psprmstd: {
      type: Sequelize.DATE,
      defaultValue: new Date()
      // Promotion Approval Date
    },
    psprmpsd: {
      type: Sequelize.DATE,
      // Promotion Processed Date
    },
    psprmapd: {
      type: Sequelize.DATE,
      // Promotion Approved Date  
    },
    psprmrmk: {
      type: Sequelize.TEXT
      // Promotion Remarks
    },
    psprmapv: {
      type: Sequelize.STRING(255),
      defaultValue: ""
      // Approver
    }
  }, { freezeTableName: true },
    {
      indexes: [
        {
          unique: true,
          fields: ['psprmref', 'psmbruid', 'psprmpsd', 'psprmind']
        }
      ]
    });

  return psmbrprm;
};