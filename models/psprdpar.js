//Product Parameter
module.exports = (sequelize, Sequelize) => {
    const psprdpar = sequelize.define("psprdpar", {
        psprdcde: {
            type: Sequelize.STRING(10),
            allowNull: false
            //Product Code
        },
        psprddsc: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Product Description
        },
        psprdccr: {
            type: Sequelize.STRING(10),
            allowNull: false
            //GENCDE: CURRCD
        },
        psprdiss: {
            type: Sequelize.STRING(255)
            , allowNull: false
            //Issuer
        },
        psprddmg: {
            type: Sequelize.STRING(255),
            // allowNull: false
            //Distribution Manager
        },
        psprdmin: {
            type: Sequelize.DECIMAL(15, 2),
            allowNull: false
            //Minimum Placement Amount
        },
        psprdmul: {
            type: Sequelize.DECIMAL(15, 2),
            defaultValue: 0
            //Multiple Of
        },
        psprdten: {
            type: Sequelize.INTEGER,
            defaultValue: 0
            //Trust Tenure (Year)
        },
        psprdpmd: {
            type: Sequelize.STRING(10),
            allowNull: false
            //Payment Deliveriable
        },
        psprdfsz: {
            type: Sequelize.DECIMAL(15, 2),
            defaultValue: 0
            //Fund Size
        },
        psprdoa1: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Office Address 1
        },
        psprdoa2: {
            type: Sequelize.STRING(255),
            //Office Address 2
        },
        psprdoa3: {
            type: Sequelize.STRING(255),
            //Office Address 3
        },
        psprdoa4: {
            type: Sequelize.STRING(255),
            //Office Address 4
        },
        psprdopc: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Office PostCode
        },
        psprdoct: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Office City
        },
        psprdost: {
            type: Sequelize.STRING(10),
            allowNull: false
            //Office State, GENCDE: STATE
        },
        psprdocn: {
            type: Sequelize.STRING(10),
            allowNull: false
            //Office Country, GENCDE:COUNTRY
        },
        psprdotl: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Office Phone Number
        },
        psprdoex: {
            type: Sequelize.STRING(255),
            // allowNull: false
            //Office Phone Extension
        },
        psprdoem: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Office Email
        },
        psprdows: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Office Website
        },
        psprddac: {
            type: Sequelize.STRING(10),
            allowNull: false
            //day closing 2
        },

        psprdda2: {
            type: Sequelize.STRING(10),
            // allowNull: false
            //day closing 2
        }
        , psprddtp: {
            type: Sequelize.STRING(10),
            allowNull: false,
            //CLOSING DAY TYPE    
        },
        psprdsdd: {
            type: Sequelize.STRING(10),
            allowNull: false,
            //Submission Due date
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
                    fields: ['psprdcde']
                }
            ]
        });

    return psprdpar;
};