//Designation Parameter
module.exports = (sequelize, Sequelize) => {
    const psdsgpar = sequelize.define("psdsgpar", {
        psdsgcde: {
            type: Sequelize.STRING(10),
            allowNull: false
            //Designation Code
        },
        psdsgsqn: {
            type: Sequelize.INTEGER,
            defaultValue: 1,
            allowNull: false
            //Designation Sequence
        },
        psdsgdsc: {
            type: Sequelize.STRING(255),
            allowNull: false
            //Desgination Description
        },
        psdsglds: {
            type: Sequelize.STRING(255),
            //Desgination Local Description
        },
        psdsgsts: {
            type: Sequelize.STRING(10),
            defaultValue: "Y"
            //Desgination Status
        },
        psdsgstd: {
            type: Sequelize.DATE,
            defaultValue: new Date()
            //Status date
        },
        psdsgvfq: {
            type: Sequelize.STRING(10),
            allowNull: false,
            //Validity Frequency
        },
        psdsgvfv: {
            type: Sequelize.STRING(10),
            allowNull: false,
            //Validity Term
        },
        psdsgagf: {
            type: Sequelize.DECIMAL(15, 2),
            defaultValue: 0
            //Agent Fee
        },
        psdsgaft: {
            type: Sequelize.STRING(10),
            //Agent Fee Type , FEETYPE
        },
        psdsgmts: {
            type: Sequelize.DECIMAL(15, 2),
            //maintain Sales
        },

        psdsgugs: {
            type: Sequelize.DECIMAL(15, 2),
            //Group Sales
        },
        psdsgups: {
            type: Sequelize.DECIMAL(15, 2),
            //Personal Sales
        },
        psdsgsst: {
            type: Sequelize.STRING(10),
            //Sales Type **
        },
        psdsgnst: {
            type: Sequelize.STRING(10),
            //Sales Type **
        },
        psdsgusd: {
            type: Sequelize.INTEGER,
            // Duration
        },

        psdsgunr: {
            type: Sequelize.INTEGER,
            //New recruits
        },
        psdsguss: {
            type: Sequelize.INTEGER,
            //Number of Sales
        },


        psdsgupn: {
            type: Sequelize.INTEGER,
            //No. Of Promotion
        },
        psdsgupr: {
            type: Sequelize.STRING(10),
            //Promotion Designation
        },




        psdsgmgs: {
            type: Sequelize.DECIMAL(15, 2),
            //Group Sales
        },
        psdsgmps: {
            type: Sequelize.DECIMAL(15, 2),
            //Personal Sales
        },
        psdsgmmt: {
            type: Sequelize.STRING(10),
            //Sales Type **
        },
        psdsgmnt: {
            type: Sequelize.STRING(10),
            //Sales Type **
        },
        psdsgmsd: {
            type: Sequelize.INTEGER,
            // Duration
        },


        psdsgmnr: {
            type: Sequelize.INTEGER,
            //New recruits
        },
        psdsgmss: {
            type: Sequelize.INTEGER,
            //Number of Sales
        },
        psdsgmdr: {
            type: Sequelize.INTEGER,
            // Duration
        },


        psdsgmpn: {
            type: Sequelize.INTEGER,
            //No. Of Promotion
        },
        psdsgmpr: {
            type: Sequelize.STRING(10),
            //Promotion Designation
        },
        psdsgmpd: {
            type: Sequelize.INTEGER,
            // Duration
        },

        psdsgtue: {
            type: Sequelize.STRING(10),
            allowNull: false,
            defaultValue: 'Y'
            //Agent Tier Up Eligibility
        },

        psdsgmid: {
            type: Sequelize.STRING(10),
            allowNull: false,
            default: 'Y'
            //Maintaining Level Eligibility Rules
        },
        psdsgpre: {
            type: Sequelize.STRING(10),
            defaultValue: ""
            // Designation Prefix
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
                    fields: ['psdsgcde']
                }
            ]
        });

    return psdsgpar;
};