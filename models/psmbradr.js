module.exports = (sequelize, Sequelize) => {
  const psmbradr = sequelize.define(
    "psmbradr",
    {
      psaplref: {
        type: Sequelize.STRING(255),
        // Application Reference (Link to psagtapl)
      },
      psmbruid: {
        type: Sequelize.STRING(255),
        // Agent ID (Link to psmbrprf)
      },
      pscifuid: {
        type: Sequelize.STRING(255),
        // Customer ID (Link to pscifmas)
      },
      psadrtyp: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Address Type (General Code - ADRTYPE)
      },
      psadrad1: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Address Line 1
      },
      psadrad2: {
        type: Sequelize.STRING(255),
        // Address Line 2
      },
      psadrad3: {
        type: Sequelize.STRING(255),
        // Address Line 3
      },
      psadrad4: {
        type: Sequelize.STRING(255),
        // Address Line 4
      },
      psadradp: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Address Postal Code
      },
      psadradc: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Address City
      },
      psadrads: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Address State (General Code - STATE)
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
          fields: ["psaplref", "psadrtyp"],
        },
      ],
    }
  );

  return psmbradr;
};
