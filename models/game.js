
const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Game name is required"],
        trim: true,
        minlength: [2, "Game name must be at least 2 characters"],
        maxlength: [50, "Game name cannot exceed 50 characters"]
    },

    link: {
        type: String,
        required: [true, "Game link is required"],
        trim: true,
        maxlength: [2048, "Game link is too long"]
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Game", gameSchema);
