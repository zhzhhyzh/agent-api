module.exports = (sequelize, Sequelize) => {
  const psagtapl = sequelize.define(
    "psagtapl",
    {
      psaplref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Application Reference
      },
      psaplnme: {
        type: Sequelize.STRING(255),
        // allowNull: false,
        // Applicant Name
      },
      psaplidn: {
        type: Sequelize.STRING(50),
        // allowNull: false,
        // Applicant ID Number
      },
      psaplidt: {
        type: Sequelize.STRING(10),
        // allowNull: false,
        // Applicant ID Type
      },
      psapldat: {
        type: Sequelize.DATE,
        // allowNull: false,
        // Application Date
      },
      psapltyp: {
        type: Sequelize.STRING(10),
        // allowNull: false,
        // Application Type
      },
      psaplsts: {
        type: Sequelize.STRING(10),
        // Application Status
      },
      psaplstd: {
        type: Sequelize.DATE,
        // Application Status Date
      },
      psaplapv: {
        type: Sequelize.STRING(255),
        // Application Approver
      },
      psaplrmk: {
        type: Sequelize.TEXT,
        // Application Approver Remarks
      },
      psaplnnm: {
        type: Sequelize.STRING(255),
        // Applicant Nickname
      },
      psaplrcb: {
        type: Sequelize.STRING(255),
        // Recruited By
      },
      psapldob: {
        type: Sequelize.STRING(25),
        // allowNull: false,
        // Date of Birth / Incorporation
      },
      psaplacd: {
        type: Sequelize.STRING(10),
        // allowNull: false,
        // Highest Academic Qualification
      },
      psaplcop: {
        type: Sequelize.STRING(255),
        // Current Occupation
      },
      psaplicn: {
        type: Sequelize.STRING(255),
        // allowNull: false,
        // Income Tax Number
      },
      psapleml: {
        type: Sequelize.STRING(255),
        // allowNull: false,
        // Applicant Email Address
      },
      psaplphn: {
        type: Sequelize.STRING(255),
        // allowNull: false,
        // Applicant Phone Number
      },
      psaplapd: {
        type: Sequelize.DATE,
        // Approved Date
      },
      crtuser: {
        type: Sequelize.STRING(255),
        // Created User
      },
      mntuser: {
        type: Sequelize.STRING(255),
        // Maintained User
      }
    },
    {
      freezeTableName: true,
      indexes: [
        {
          unique: true,
          fields: ["psaplref"],
        },
      ],
    }
  );

  return psagtapl;
};
