const { all } = require("axios");

//Agent Incentive Parameter
module.exports = (sequelize, Sequelize) => {
    const psagtinc = sequelize.define("psagtinc", {
        psmbruid: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Member Id
        },
        psincdsc: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Description
        },
        psincdat: {
            type: Sequelize.DATE,
            allowNull: false,
            //Incentive Date and Time
        },
        psincref: {
            type: Sequelize.STRING(255),
            allowNull: false,
            //Incentive Reference
        }
        ,
        psinctyp: {
            type: Sequelize.STRING(10),
            allowNull: false,
            //Incentive Type - (INCTYP)
        },
        psincamt: {
            type: Sequelize.DECIMAL(15, 2),
            allowNull: false,
            //Incentive Amount
        },
        psincrmk: {
            type: Sequelize.TEXT,
            //Incentive Remarks
        },
        psincsts: {
            type: Sequelize.STRING(10),
            allowNull: false,
            default: 'N'
            //Incentive Status - (YESORNO)
        },
        crtuser: {
            type: Sequelize.STRING(25),
            allowNull: false
            // Creation User
        },
        mntuser: {
            type: Sequelize.STRING(25),
            allowNull: false
            // Last Maintained User
        }
    }, { freezeTableName: true },
        {
            indexes: [
                {
                    fields: ['psmbruid','psinctyp','psincdat']
                }
            ]
        });

    return psagtinc;
};