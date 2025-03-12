module.exports = (sequelize, Sequelize) => {
  const psmbrprf = sequelize.define(
    "psmbrprf",
    {
      psmbruid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent UID
      },
      psmbrnme: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent Name
      },
      psmbrphn: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent Phone Number
      },
      psmbreml: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent Email
      },
      psmbrpnm: {
        type: Sequelize.STRING(255),
        defaultValue: "",
        // Agent Nickname
      },
      psmbrraw: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent Raw Phone Number
      },
      psmbrctc: {
        type: Sequelize.STRING(10),
        defaultValue: "",
        // Phone Country Code (PHNPRE)
      },
      psmbrsts: {
        type: Sequelize.STRING(10),
        defaultValue: "A",
        // Agent Status (A - Active, D - Dormant)
      },
      psmbrstd: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
        // Agent Status Date
      },
      psmbrdob: {
        type: Sequelize.STRING(10),
        defaultValue: "",
        // Agent DOB / Date of Incorporation
      },
      psmbrtyp: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Agent Designation
      },
      psmbrtad: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
        // Agent Designation Date Time
      },
      psaplref: {
        type: Sequelize.STRING(255),
        allowNull: false, // Application Reference Number
      },
      psaplrcb: {
        type: Sequelize.STRING(255),
        allowNull: false // Recruited By
      },
      psmbrpln: {
        type: Sequelize.STRING(10),
        defaultValue: "1"
        // Member Preferred Language (LANG: 1 - English, 2 - Chinese, 3 - Malay)
      },
      pscombal: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0
        // Agent Current Balance
      },
      pspenbal: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0
        // Agent Pending Balance
      },
      psmbrcom: {
        type: Sequelize.STRING(255),
        defaultValue: ""
        // Member Company -- Link to psmbrcom
      },
      crtuser: {
        type: Sequelize.STRING(255),
        defaultValue: "",
        // Created User
      },
      mntuser: {
        type: Sequelize.STRING(255),
        defaultValue: "",
        // Maintained User
      },
    },
    {
      freezeTableName: true,
      indexes: [
        {
          unique: true,
          fields: ["psmbruid", 'psmbreml', 'psaplrcb'],
        },
      ],
    }
  );

  return psmbrprf;
};
