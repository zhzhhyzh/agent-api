module.exports = (sequelize, Sequelize) => {
  const psmbrtrx = sequelize.define(
    "psmbrtrx",
    {
      pstrxref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        defaultValue: Sequelize.UUIDV4,  // Transaction Reference (UUIDV4)
      },
      psmbruid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent UID (Link to Agent)
      },
      pstrxamt: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        // Commission Amount
      },
      pstrxcbl: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0
        // Current Balance
      },
      pstrxcde: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Transaction Code (Link to pstrnscd)
      },
      pstrxamb: {
        type: Sequelize.STRING(255),
        allowNull: true,
        // Affected Agent UID (Link to psmbrprf)
      },
      psextref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // External Reference Number -- Link to Contract / Link to Commission Reference or other sources
      },
      pstrxdat: {
        type: Sequelize.DATE,
        defaultValue: new Date()
        // Transaction Date
      }
    },
    {
      freezeTableName: true,  // Table name is not pluralized
      indexes: [
        {
          unique: false,
          fields: ["pstrxref"],  // Composite index on Agent UID and Contract UUID
        },
      ],
    }
  );

  return psmbrtrx;
};
