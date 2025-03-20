module.exports = (sequelize, Sequelize) => {
  const psconmas = sequelize.define(
    "psconmas",
    {
      psconuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        defaultValue: Sequelize.UUIDV4,  // Contract UUID
      },
      psmbruid: {
        type: Sequelize.STRING(255),
        allowNull: false
        // Agent UID
      },
      psconsts: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'N',  // Default Contract Status N (CTXSTS)
      },
      pscontyp: {
        type: Sequelize.STRING(10),
        allowNull: true,
        defaultValue: 'N',  // Default Contract Type N (CONSTS)
      },
      psconesd: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,  // Established Date (Default to current date/time) AKA Closing Date / Deal Date
      },
      psconexd: {
        type: Sequelize.DATE,
        allowNull: false,
        // Expiry Date
      },
      pscontmd: {
        type: Sequelize.DATE,
        allowNull: true,
        // Terminate Date (Optional)
      },

      pscifuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Customer UID (Link to pscifmas)
      },
      psconamt: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        // Contract Amount
      },
      psconfam   : {
        type: Sequelize.DECIMAL(15, 2),
        // Foreign Contract Amount
      },
      psconcex  : {
        type: Sequelize.DECIMAL(10, 2),
        // Currency Exchange Rate
      },
      psprdcde: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Product Code (Link to psprdpar)
      },
      psconsbd: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,  // Submission Date
      },
      psconlcd: {
        type: Sequelize.DATE,
        // allowNull: false,
        // Last Commission Issue Date
      },
      pscomstp: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Sales Type
      },
      pscomtna: {
        type: Sequelize.STRING(255),
        defaultValue: ""
        // Trustdeed Agreement Number
      },
      pscomtrc: {
        type: Sequelize.DATE,
        // allowNull: false,
        // Trustdeed Receive Date
      },
      pscomtrn: {
        type: Sequelize.DATE,
        // allowNull: false,
        // Trustdeed Returned Date
      },
      psconfcd: {
        type: Sequelize.DATE,
        // allowNull: false,
        // First Commission Issue Date
      },
      psconncd: {
        type: Sequelize.DATE,
        // allowNull: false,
        // Next Commission Issue Date
      },
      psconcry: {
        type: Sequelize.INTEGER,
        defaultValue: 0
        // Contract Current Year
      },
      psconcmf: {
        type: Sequelize.STRING(1),
        defaultValue: "N"
        // Final Commission Issued? Y or N
      },
      // psconrmk: {
      //   type: Sequelize.TEXT,
      //   // Remarks
      // },
      psconrmk: {
        type: Sequelize.TEXT,
        // Remarks
      },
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
