const express = require('express');
const matchController = require('../controllers/jobMatch.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router();
router.use(authMiddleware.protect);

router.get('/', matchController.getMatches);

module.exports = router;
