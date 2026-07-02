const express = require("express");
const router = express.Router();
const { postChat, getSuggestions, postSearch, postCompare } = require("../controllers/aiController");

router.post("/chat", postChat);
router.get("/suggestions", getSuggestions);
router.post("/search", postSearch);
router.post("/compare", postCompare);

module.exports = router;
