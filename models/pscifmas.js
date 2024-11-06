module.exports = (sequelize, Sequelize) => {
    const pscifmas = sequelize.define(
      "pscifmas",
      {
        pscifuid: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Customer UID (Unique identifier for the customer)
          unique: true,
        },
        pscifnme: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Customer Name
        },
        pscifidn: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Customer ID Number
        },
        pscifidt: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Customer ID Type
        },
        pscifphn: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Customer Phone Number
        },
        pscifeml: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Customer Email Address
        },
        pscifrmk: {
          type: Sequelize.STRING(255),
          // Extra Remarks (Optional)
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
        freezeTableName: true,  // Table name is not pluralized
        indexes: [
          {
            unique: true,
            fields: ["pscifuid"],  // Unique constraint on Customer UID
          },
        ],
      }
    );
  
    return pscifmas;
  };
  