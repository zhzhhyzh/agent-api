import { v4 as uuidv4 } from 'uuid'; // For generating UUIDV4 for psbnkref

export default (sequelize, Sequelize) => {
  const psmbrbnk = sequelize.define(
    "psmbrbnk",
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
      psbnkref: {
        type: Sequelize.STRING(255),
        allowNull: false,
        defaultValue: () => uuidv4(),
        // Bank Reference (UUIDV4)
      },
      psbnknme: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Bank Name (General Code - BANK)
      },
      psbnkacn: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Bank Account Number
      },
      psbnkhol: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Bank Account Holder Name
      },
      psbnkrgn: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Bank Account NRIC / Reg No
      },
      psbnkdft: {
        type: Sequelize.STRING(10),
        defaultValue: "Y",
        // Default Bank Account Indicator (General Code - YESORNO)
      },
      psspophn: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Spouse Phone Number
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
    }
  );

  return psmbrbnk;
};
