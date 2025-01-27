// Contract Commission File
module.exports = (sequelize, Sequelize) => {
  const psconcom = sequelize.define(
    "psconcom",
    {
      pscomref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        defaultValue: Sequelize.UUIDV4,  // Commission Reference (UUIDV4)
      },
      psconuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Contract UUID (Link to psconmas)
      },
      psmbruid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent UID (Link to psmbrprf)
      },
      psctxref: {
        type: Sequelize.STRING(255),
        defaultValue: ""
        // Agent Commission Transaction Reference (Link to psagtcom)
      },
      pscomamt: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        // Commission Amount
      },
      pscompec: {
        type: Sequelize.DECIMAL(10, 5),
        allowNull: false,
        // Commission %
      },
      pscomtyp: {
        type: Sequelize.STRING(10),
        allowNull: false
        // Commission type: O - Override, P - Personal 
      },
      pscomern: {
        type: Sequelize.STRING(255),
        defaultValue: ""
        // Commission Earned From
      }
    },
    {
      freezeTableName: true,  // Table name is not pluralized
      indexes: [
        {
          unique: true,
          fields: ["pscomref"],  // Unique constraint on the Commission Reference
        },
      ],
    }
  );

  return psconcom;
};
