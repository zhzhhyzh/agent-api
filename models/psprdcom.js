//Product Commision
module.exports = (sequelize, Sequelize) => {
    const psprdcom = sequelize.define("psprdcom", {
        psprdcde: {
            type: Sequelize.STRING(10),
            allowNull: false
            //Product Code
        },
        pscomdsg:{
            type: Sequelize.STRING(10),
            allowNull:false,
            //Agent Designation type
        },

        pscomstp: {
            type: Sequelize.STRING(10),
            defaultValue: "N",
            allowNull: false
            //Sales Type, GENCDE: SALETYPE
        },
        pscomfyr: {
            type: Sequelize.DECIMAL(10, 5),
            allowNull: false
            //First Year Commision %
        },
        pscomsyr: {
            type: Sequelize.DECIMAL(10, 5),
            defaultValue: 0
            //Second Year Commision %
        },
        pscomtyr: {
            type: Sequelize.DECIMAL(10, 5),
            defaultValue: 0
            //Third Year Commision %
        },
        pscomofy: {
            type: Sequelize.DECIMAL(10, 5),
            allowNull: false
            //First Year Commision %
        },
        pscomosy: {
            type: Sequelize.DECIMAL(10, 5),
            defaultValue: 0
            //Second Year Commision %
        },
        pscomoty: {
            type: Sequelize.DECIMAL(10, 5),
            defaultValue: 0
            //Third Year Commision %
        },
        // pscomocr: {
        //     type: Sequelize.DECIMAL(10, 5),
        //     defaultValue: 0
        //     //Overriding Commision %
        // },
        pscomefd: {
            type: Sequelize.DATE,
            defaultValue: new Date(),
            allowNull: false,
            //Effective Date
        },
        pscomsts: {
            type: Sequelize.STRING(10),
            defaultValue: "Y"
            //Commision Status
        },
        pscomstd: {
            type: Sequelize.DATE,
            defaultValue: new Date()
            //Status date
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
                    fields: ['psprdcde','pscomstp','pscomdsg']
                }
            ]
        });

    return psprdcom;
};