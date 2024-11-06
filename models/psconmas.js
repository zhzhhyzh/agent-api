module.exports = (sequelize, Sequelize) => {
    const psconmas = sequelize.define(
      "psconmas",
      {
        psconuid: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Contract UUID
          unique: true,
          defaultValue: Sequelize.UUIDV4,  // UUIDV4 as default for psconuid
        },
        psconsts: {
          type: Sequelize.STRING(10),
          allowNull: false,
          defaultValue: 'A',  // Default Contract Status A
          // Contract Status (e.g., A - Active, I - Inactive, etc.)
        },
        psconesd: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,  // Default to current date/time
          // Established Date (Contract Start Date)
        },
        psconexd: {
          type: Sequelize.DATE,
          allowNull: false,
          // Expiry Date (Contract End Date)
        },
        pscontmd: {
          type: Sequelize.DATE,
          // Terminate Date (Optional field)
        },
        psagtuid: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Agent UID (Who made the contract)
        },
        psconamt: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          // Contract Amount (Decimal format with two decimal places)
        },
        psprdcde: {
          type: Sequelize.STRING(10),
          allowNull: false,
          // Product Code (Linked to psprdpar)
        },
        psconsbd: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,  // Default to current date/time
          // Submission Date (Date of contract submission)
        }
      },
      {
        freezeTableName: true,  // Table name is not pluralized
        indexes: [
          {
            unique: true,
            fields: ["psconuid"],  // Unique constraint on the Contract UUID
          },
        ],
      }
    );
  
    return psconmas;
  };
  