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
        pscomsts: {
          type: Sequelize.STRING(10),
          allowNull: true,
          defaultValue: 'P',  // Default Commission Status to "P" - Pending
        },
        pscomamt: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          // Commission Amount
        },
        pscomlpy: {
          type: Sequelize.DATE,
          allowNull: false,
          // Commission Pay Out Date
        },
        pscomrlf: {
          type: Sequelize.STRING(255),
          allowNull: true,
          // Related Commission Reference (Self-referencing)
        },
        pstrnscd: {
          type: Sequelize.STRING(10),
          allowNull: true,
          // Transaction Code
        },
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
  