
require("dotenv").config();

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const Game = require("./models/Game");

const app = express();
const PORT = process.env.PORT || 5000;

// EJS Configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({
    extended: false,
    limit: "10kb"
}));

// Health Check
app.get("/health", (req, res) => {
    res.status(200).send("LinkGalaxy is running!");
});

// Validate Game URL
function isValidGameURL(value) {
    try {
        const url = new URL(value);

        return (
            ["http:", "https:"].includes(url.protocol) &&
            Boolean(url.hostname) &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
}

// USER PAGE
app.get("/", async (req, res) => {
    try {
        const games = await Game.find().sort({ createdAt: -1 });
        res.render("index", { games });
    } catch (error) {
        console.error("Home Page Error:", error);
        res.status(500).send("Unable to load games");
    }
});

// ADMIN PAGE
app.get("/admin", async (req, res) => {
    try {
        const games = await Game.find().sort({ createdAt: -1 });

        res.render("admin", {
            games,
            error: null,
            success: null,
            formData: { name: "", link: "" }
        });
    } catch (error) {
        console.error("Admin Page Error:", error);
        res.status(500).send("Unable to load admin page");
    }
});

// ADD GAME
app.post("/admin/add-game", async (req, res) => {
    const { name, link } = req.body;

    const cleanName =
        typeof name === "string" ? name.trim() : "";

    const cleanLink =
        typeof link === "string" ? link.trim() : "";

    let error = null;

    if (cleanName.length < 2) {
        error = "Game name must contain at least 2 characters.";
    } else if (cleanName.length > 50) {
        error = "Game name cannot exceed 50 characters.";
    } else if (
        cleanLink.length > 2048 ||
        !isValidGameURL(cleanLink)
    ) {
        error = "Please enter a valid HTTP or HTTPS game URL.";
    }

    try {
        if (!error) {
            const existingGame = await Game.findOne({
                link: cleanLink
            });

            if (existingGame) {
                error = "This game link has already been added.";
            }
        }

        if (!error) {
            await Game.create({
                name: cleanName,
                link: cleanLink
            });

            return res.redirect("/admin?added=1");
        }

        const games = await Game.find().sort({ createdAt: -1 });

        return res.status(400).render("admin", {
            games,
            error,
            success: null,
            formData: {
                name: cleanName,
                link: cleanLink
            }
        });

    } catch (err) {
        console.error("Add Game Error:", err);

        try {
            const games = await Game.find().sort({ createdAt: -1 });

            return res.status(500).render("admin", {
                games,
                error: "Something went wrong. Please try again.",
                success: null,
                formData: {
                    name: cleanName,
                    link: cleanLink
                }
            });
        } catch (dbError) {
            console.error("Database Error:", dbError);
            return res.status(500).send("Database unavailable");
        }
    }
});

// DELETE GAME
app.post("/admin/delete-game/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).send("Invalid game ID");
        }

        const deletedGame = await Game.findByIdAndDelete(
            req.params.id
        );

        if (!deletedGame) {
            return res.status(404).send("Game not found");
        }

        return res.redirect("/admin?deleted=1");

    } catch (error) {
        console.error("Delete Game Error:", error);
        res.status(500).send("Unable to delete game");
    }
});

// START SERVER
async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing in environment variables");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`LinkGalaxy server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server Startup Error:", error.message);
        process.exit(1);
    }
}

startServer();
