// Currency Rate (Conversion)
module.exports = (sequelize, Sequelize) => {
  const pscurrat = sequelize.define(
    "pscurrat",
    {
      pscurcde: {
        type: Sequelize.STRING(10),
        allowNull: false,
        unique: true,
        // Currency Code -- General Code (CURRCY)
      },
      pscurrat: {
        type: Sequelize.DECIMAL(10, 5),
        allowNull: false,
        // Currency Conversion Rate
      },
      pscursts: {
        type: Sequelize.STRING(1),
        defaultValue: "Y"
        // Currency Conversion Status (YESORNO)
      },
      crtuser: {
        type: Sequelize.STRING(255)
        // Creation User
      },
      mntuser: {
        type: Sequelize.STRING(255)
        // Maintenance User
      }
    },
    {
      freezeTableName: true,  // Table name is not pluralized
      indexes: [
        {
          unique: true,
          fields: ["pscurcde"],  // Unique constraint on the Commission Reference
        },
      ],
    }
  );

  return pscurrat;
};
