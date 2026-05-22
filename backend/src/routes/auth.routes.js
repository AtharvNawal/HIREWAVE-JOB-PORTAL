const express = require('express');
const authController = require('../controllers/auth.controller');
const uploadImage = require('../middleware/imageUpload.middleware');

const router = express.Router();

router.post('/register', uploadImage.single('companyLogo'), authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

module.exports = router;
