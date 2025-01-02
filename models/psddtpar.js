// Deal Date Parameter

module.exports = (sequelize, Sequelize) => {
  const psddtpar = sequelize.define("psddtpar", {
    psddtmnt: {
      type: Sequelize.INTEGER,
      allowNull: false,
      // Deal Date Month
    },
    psddtyer: {
      type: Sequelize.INTEGER,
      allowNull: false,
      // Deal Date Year
    },
    psddtvl1: {
      type: Sequelize.DATE,
      allowNull: false,
      // Deal Date 1
    },
    psddtvl2: {
      type: Sequelize.DATE,
      allowNull: false,
      // Deal Date 2
    },
    crtuser: {
      type: Sequelize.STRING(255)
      // Creation User
    },
    mntuser: {
      type: Sequelize.STRING(255)
      // Maintenance User
    }
  }, { freezeTableName: true },
    {
      indexes: [
        {
          unique: true,
          fields: [
            'psddtmnt', 'psddtyer'
          ]
        }
      ]
    });

  return psddtpar;
};
