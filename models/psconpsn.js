module.exports = (sequelize, Sequelize) => {
    const psconpsn = sequelize.define(
      "psconpsn",
      {
        psconuid: {
          type: Sequelize.STRING(255),
          allowNull: false,
          // Contract UUID (Links to psconmas table)
          unique: true,
        },
        pspsnuid: {
          type: Sequelize.STRING(255),
          allowNull: false,
          unique: true,

          // Person UID (Links to psmbrmas or pscifmas)
        },
        pspsntyp: {
          type: Sequelize.STRING(10),
          allowNull: false,
          // Person Type (Default value is CUS, Customer)
          defaultValue: "CUS",
        },
        pspsndsg: {
          type: Sequelize.STRING(10),
          // allowNull: false,
          // Current Designation   
        },
      },
      {
        freezeTableName: true,  // Table name is not pluralized
        indexes: [
          {
            unique: true,
            fields: ["psconuid","pspsnuid"],  // Composite unique constraint
          },
        ],
      }
    );
  
    return psconpsn;
  };
  