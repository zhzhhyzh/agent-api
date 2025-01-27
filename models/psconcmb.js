// Contract Commission Balance File

module.exports = (sequelize, Sequelize) => {
  const psconcmb = sequelize.define(
    "psconcmb",
    {
      pscmbref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        defaultValue: Sequelize.UUIDV4,  
        // Commission Balance Reference (UUIDV4)
      },
      pscomref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Previous Commission Reference - first 50%
      },
      psconuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Contract UUID (Link to psconmas)
      },
      psmbruid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent UUID (Link to psmbrprf)
      },
      pscomsts: {
        type: Sequelize.STRING(10),
        allowNull: true,
        defaultValue: 'P',  
        // Default Commission Status to "P" - Pending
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
      }
    },
    {
      freezeTableName: true,  // Table name is not pluralized
      indexes: [
        {
          unique: true,
          fields: ["pscmbref", "psconuid", "pscomref"],  // Unique constraint on the Commission Reference
        },
      ],
    }
  );

  return psconcmb;
};
