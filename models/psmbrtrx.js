module.exports = (sequelize, Sequelize) => {
  const psmbrtrx = sequelize.define(
    "psmbrtrx",
    {
      psmbruid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Agent UID (Link to Agent)
      },
      psconuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Contract UUID (Link to Contract)
      },
      pstrxamt: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        // Commission Amount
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
      pscomref: {
        type: Sequelize.STRING(255),
        allowNull: true,
        // Commission Reference (Link to psconcom)
      },
    },
    {
      freezeTableName: true,  // Table name is not pluralized
      indexes: [
        {
          unique: false,
          fields: [ "psconuid"],  // Composite index on Agent UID and Contract UUID
        },
      ],
    }
  );

  return psmbrtrx;
};
