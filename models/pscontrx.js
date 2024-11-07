module.exports = (sequelize, Sequelize) => {
    const pscontrx = sequelize.define(
      "pscontrx",
      {
        psconuid: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Contract UUID (Links to Contract)
        },
        psconamt: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          // Contract Amount (Decimal with 2 precision)
        },
        pscontrc: {
          type: Sequelize.STRING(10),
          allowNull: false,
          // Transaction Code (Links to pstrnscd)
        },
        pscontrd: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
          // Transaction Date (Default to Now)
        },
        psconsts: {
          type: Sequelize.STRING(10),
          allowNull: false,
          defaultValue: 'N',
          // Transaction Status (Default to 'N' - CTXSTS)
        },
      },
      {
        freezeTableName: true,  // Table name is not pluralized
        indexes: [
          {
            unique: true,
            fields: ["psconuid"],  // Ensure uniqueness for each Contract and Transaction Code pair
          },
        ],
      }
    );
  
    return pscontrx;
  };
  