module.exports = (sequelize, Sequelize) => {
  const pscompar = sequelize.define(
    "pscompar",
    {
      pscomuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Company UID
      },
      pscomcde: {
        type: Sequelize.STRING(25),
        allowNull: false,
        // Company Group
      },
      pscomnme: {
        type: Sequelize.STRING(255),
        allowNull: false,
        allowNull: false, 
        // Company Name
      },
      pscomsts: {
        type: Sequelize.STRING(1),
        defaultValue: "Y",
        // Company Status (YESORNO)
      },
      pscomspv: {
        type: Sequelize.STRING(255),
        allowNull: false
        // Company Supervisor (Boss - Link to psmbrprf)
      },
      pscompre: {
        type: Sequelize.STRING(10),
        allowNull: false
        // Company Prefix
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
          fields: ["pscomuid", 'pscomcde'],
        },
      ],
    }
  );

  return pscompar;
};