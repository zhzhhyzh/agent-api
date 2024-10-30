module.exports = (sequelize, Sequelize) => {
  const psaplhis = sequelize.define(
    "psaplhis",
    {
      psaplref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Application Reference
      },
      psaplsto: {
        type: Sequelize.STRING(10),
        allowNull: false,

        // Application Status Old
      },
      psaplstn: {
        type: Sequelize.STRING(10),
        allowNull: false,

        // Application Status New
      },
      psaplstd: {
        type: Sequelize.DATE,
        // Application Status Date
      },
      psaplrmk: {
        type: Sequelize.TEXT,
        // Application Approver Remarks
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
          fields: ["psaplref","psaplstd"],
        },
      ],
    }
  );

  return psaplhis;
};
