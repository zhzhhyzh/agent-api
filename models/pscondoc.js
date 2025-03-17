module.exports = (sequelize, Sequelize) => {
  const pscondoc = sequelize.define(
    "pscondoc",
    {
      psconuid: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Application Reference
      },
      psdocnme: {
        type: Sequelize.STRING(255),
        allowNull: false,
        // Document Name
      },
      psdocdsc: {
        type: Sequelize.STRING(255),
        // Document Description
      },
      psdoctyp: {
        type: Sequelize.STRING(10),
        allowNull: false,
        // Document Type (General Code - DOCTYP)
      },
      psdocsqn: {
        type: Sequelize.INTEGER,
        // Document Sequence
      },
      psdocsts: {
        type: Sequelize.STRING(10),
        // Document Status (General Code - YESORNO)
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
          fields: ["psconuid", "psdocnme"],
        },
      ],
    }
  );

  return pscondoc;
};
