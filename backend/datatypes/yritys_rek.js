const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({

    website: {
        type: String,
        required: false,
        default: null,
        trim: true
    },

    status: {
        type: String,
        required: true,
        enum: ['1', '2', '3', '4'],
        validate: {
            validator: v => ['1', '2', '3', '4'].includes(v),
            message: 'Status must be one of: 1, 2, 3, or 4'
        }
    },

    registrationDate: {
        type: Date,
        required: true,
        validate: {
            validator: v => v instanceof Date && v !== null,
            message: 'registrationDate must be a valid Date'
        }
    },

    lastModified: {
        type: Date,
        required: true,
        default: () => new Date()
    },

    y_tunnus: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxlength: 20,
        validate: {
            validator: v => v && v.match(/^[0-9]{7}-[0-9]{1}$/),
            message: 'y_tunnus must be in format: XXXXXXX-X (e.g., 0186973-6)'
        }
    },

    nimi: {
        type: String,
        required: true,
        trim: true,
        maxlength: 255
    },

    toimiala: {
        type: String,
        required: true,
        trim: true,
        maxlength: 255
    },

    toimialakoodi: {
        type: String,
        required: true,
        maxlength: 10,
        validate: {
            validator: v => v && v.length === 5,
            message: 'toimialakoodi must be exactly 5 characters long (e.g., 71123)'
        }
    },

    rekisteroity: {
        type: Date,
        required: true,
        validate: {
            validator: v => v instanceof Date && v !== null,
            message: 'rekisteroity must be a valid Date'
        }
    },

    muokattu: {
        type: Date,
        required: true,
        default: () => new Date()
    },

    yhtiomuoto: {
        type: String,
        required: true,
        enum: [
            'Osakeyhtiö',
            'Ry',
            'Keskusyhtiö',
            'Sosiaaliyhtiö',
            'Yritys',
            'Muu'
        ],
        validate: {
            validator: v => ['Osakeyhtiö', 'Ry', 'Keskusyhtiö', 'Sosiaaliyhtiö', 'Yritys', 'Muu'].includes(v),
            message: 'yhtiomuoto must be one of: Osakeyhtiö, Ry, Keskusyhtiö, Sosiaaliyhtiö, Yritys, Muu'
        }
    },

    positions: [
        {
            // THis is mark location as failed in location query
            failed: {
                type: Boolean,
                required: false
            },
            kaupunki: {
                type: String,
                required: true,
                trim: true,
                maxlength: 50
            },
            osoite: {
                type: String,
                required: true,
                trim: true,
                maxlength: 255
            },
            postinumero: {
                type: String,
                required: true,
                trim: true,
                maxlength: 10,
                validate: {
                    validator: v => v && v.match(/^[0-9]{5}$/),
                    message: 'postinumero must be exactly 5 digits (e.g., 02750)'
                }
            },
            geometry: {

                type: {
                    required: false,
                    type: String,
                    enum: ['Point'],
                    default: 'Point'
                },
                coordinates: {
                    type: [Number],
                    required: false,
                    validate: {
                        validator: v => v && v.length === 2,
                        message: 'coordinates must be [longitude, latitude] array of two numbers'
                    }
                }
            },
            // Optional: Add geocoded address (if auto-filled from address)
            geocoding: {
                type: Object,
                required: false
            }
        }
    ]
}, {
    timestamps: { createdAt: "created", updatedAt: "edited" }
});

companySchema.index({
    "positions.coordinates": "2dsphere"
});

module.exports = { Company: mongoose.model('tekninen_v2', companySchema) }